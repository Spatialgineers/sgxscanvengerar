import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import type { PilotConfig } from '../types/sgx';
import {
  buildHighbot3D,
  studioEnvironment,
  studioLights,
  studioRenderer
} from './highbot3d';
import { cachePilotPortrait, getCachedPilotPortrait, normalizePilotConfig } from './pilotAvatar';

// ==========================================
// 3D TOON PORTRAIT RENDERER (`highbotPortrait.ts`)
// ==========================================

const PORTRAIT_W = 300;
const PORTRAIT_H = 360;

let portraitRenderer: THREE.WebGLRenderer | null = null;
let portraitScene: THREE.Scene | null = null;
let portraitCamera: THREE.PerspectiveCamera | null = null;
let portraitQueue: Promise<unknown> = Promise.resolve();
let toonGradientMap: THREE.DataTexture | null = null;

function initPortraitRenderer(): boolean {
  if (portraitRenderer) return true;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = PORTRAIT_W;
    canvas.height = PORTRAIT_H;
    portraitRenderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power'
    });
  } catch {
    portraitRenderer = null;
    return false;
  }
  portraitRenderer.setPixelRatio(1);
  portraitRenderer.setSize(PORTRAIT_W, PORTRAIT_H, false);
  portraitRenderer.setClearColor(0, 0);
  studioRenderer(portraitRenderer, true);
  portraitScene = new THREE.Scene();
  portraitScene.environment = studioEnvironment(portraitRenderer);
  portraitScene.add(studioLights(true));
  portraitCamera = new THREE.PerspectiveCamera(26, PORTRAIT_W / PORTRAIT_H, 0.1, 50);
  portraitCamera.position.set(0, 1.45, 8.1);
  portraitCamera.lookAt(0, 0.92, 0);
  return true;
}

function getToonGradient(): THREE.DataTexture {
  if (toonGradientMap) return toonGradientMap;
  const data = new Uint8Array([115, 115, 115, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
  toonGradientMap = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  toonGradientMap.minFilter = THREE.NearestFilter;
  toonGradientMap.magFilter = THREE.NearestFilter;
  toonGradientMap.generateMipmaps = false;
  toonGradientMap.needsUpdate = true;
  return toonGradientMap;
}

const OUTLINE_COLOR = new THREE.Color('#0B0C0F');

function createBackfaceOutlineMaterial(): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR, side: THREE.BackSide });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec3 sgxN = normalize(normalMatrix * normal);
      mvPosition.xyz += sgxN * 0.024;
      gl_Position = projectionMatrix * mvPosition;`
    );
  };
  return mat;
}

function isMaskOrEarInner(obj: THREE.Object3D): boolean {
  if (obj.userData.earInner) return true;
  for (let cur: THREE.Object3D | null = obj; cur; cur = cur.parent) {
    if (/mask|nose/i.test(cur.name || '')) return true;
  }
  return false;
}

function applyToonMaterialsAndOutlines(
  root: THREE.Object3D,
  config: PilotConfig
): THREE.Material[] {
  const colorSet = new Set(
    [config.colors.shell, config.colors.joints, config.colors.shoes, config.colors.trim].map(
      (c) => new THREE.Color(c).getHexString()
    )
  );
  const createdMats: THREE.Material[] = [];
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshes.push(obj as THREE.Mesh);
  });

  const outlineMat = createBackfaceOutlineMaterial();
  createdMats.push(outlineMat);

  meshes.forEach((m) => {
    const orig = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
    if (!orig || !orig.isMeshStandardMaterial) return;
    if (!(orig.transparent || orig.blending === THREE.AdditiveBlending)) {
      const col = orig.color.clone();
      const hsl = { h: 0, s: 0, l: 0 };
      col.getHSL(hsl);
      if (hsl.l < 0.08 && colorSet.has(orig.color.getHexString()) && !isMaskOrEarInner(m)) {
        col.setHSL(hsl.h, hsl.s, 0.08 + hsl.l * 0.5);
      }
      const toon = new THREE.MeshToonMaterial({
        color: col,
        map: orig.map,
        gradientMap: getToonGradient(),
        emissive: orig.emissive,
        emissiveMap: orig.emissiveMap,
        emissiveIntensity: orig.emissiveIntensity,
        alphaTest: orig.alphaTest,
        side: orig.side
      });
      if (orig.map && orig.emissive.getHex() === 0) {
        toon.emissive.set('#1a1d24');
      }
      m.material = toon;
      createdMats.push(toon);

      const outlineMesh = new THREE.Mesh(m.geometry, outlineMat);
      outlineMesh.castShadow = false;
      outlineMesh.receiveShadow = false;
      m.add(outlineMesh);
    }
  });

  return createdMats;
}

async function renderPortraitNow(rawConfig: PilotConfig): Promise<string | null> {
  const config = normalizePilotConfig(rawConfig);
  const cached = getCachedPilotPortrait(config);
  if (cached) return cached;
  if (!initPortraitRenderer() || !portraitRenderer || !portraitScene || !portraitCamera) {
    return null;
  }

  const bot = await buildHighbot3D(config);
  await bot.ready;
  bot.group.rotation.y = -0.22;
  bot.update(0.6);
  const mats = applyToonMaterialsAndOutlines(bot.group, config);
  portraitScene.add(bot.group);
  portraitRenderer.render(portraitScene, portraitCamera);

  const webp = portraitRenderer.domElement.toDataURL('image/webp', 0.9);
  const dataUrl = webp.startsWith('data:image/webp')
    ? webp
    : portraitRenderer.domElement.toDataURL('image/png');

  portraitScene.remove(bot.group);
  bot.dispose();
  mats.forEach((m) => m.dispose());

  if (dataUrl) {
    cachePilotPortrait(config, dataUrl);
  }
  return dataUrl;
}

export function renderHighbotPortrait(config: PilotConfig): Promise<string | null> {
  const job = portraitQueue.then(() => renderPortraitNow(config));
  portraitQueue = job.catch(() => {});
  return job;
}

// ==========================================
// HIGHBOT AR EXPORT ("Ponlo en tu mesa (AR)") (`highbotAR.ts`)
// ==========================================

const TARGET_AR_HEIGHT_METERS = 0.3;

export function bakeForAR(root: THREE.Object3D): THREE.Group {
  root.updateMatrixWorld(true);
  const bakedGroup = new THREE.Group();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible || !mesh.geometry) return;
    let hiddenAncestor = false;
    for (let cur: THREE.Object3D | null = mesh; cur; cur = cur.parent) {
      if (!cur.visible) {
        hiddenAncestor = true;
        break;
      }
    }
    if (hiddenAncestor) return;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (mats.every((m) => m.side === THREE.BackSide)) return;

    const geo = mesh.geometry.clone();
    for (const attr of Object.keys(geo.attributes)) {
      if (!['position', 'normal', 'uv', 'color'].includes(attr)) {
        geo.deleteAttribute(attr);
      }
    }
    geo.morphAttributes = {};
    geo.applyMatrix4(mesh.matrixWorld);

    if (mesh.matrixWorld.determinant() < 0) {
      if (!geo.index) {
        const count = geo.attributes.position.count;
        geo.setIndex(Array.from({ length: count }, (_, idx) => idx));
      }
      const idx = geo.index!;
      for (let i = 0; i < idx.count; i += 3) {
        const tmp = idx.getX(i + 1);
        idx.setX(i + 1, idx.getX(i + 2));
        idx.setX(i + 2, tmp);
      }
      idx.needsUpdate = true;
      geo.computeVertexNormals();
    } else if (!geo.attributes.normal) {
      geo.computeVertexNormals();
    }

    const convertMat = (m: THREE.Material) => {
      const std = m as THREE.MeshStandardMaterial;
      const out = new THREE.MeshStandardMaterial({
        color: std.color ? std.color.clone() : new THREE.Color('#ffffff'),
        map: std.map || null,
        metalness: typeof std.metalness === 'number' ? Math.min(std.metalness, 0.6) : 0.2,
        roughness: typeof std.roughness === 'number' ? Math.max(std.roughness, 0.3) : 0.6,
        emissive: std.emissive ? std.emissive.clone() : new THREE.Color('#000000'),
        emissiveMap: std.emissiveMap || null,
        transparent: Boolean(std.transparent) && (std.opacity ?? 1) < 0.95,
        opacity: std.opacity ?? 1,
        side: THREE.FrontSide
      });
      out.name = m.name;
      return out;
    };

    const bakedMesh = new THREE.Mesh(
      geo,
      Array.isArray(mesh.material) ? mats.map(convertMat) : convertMat(mats[0])
    );
    bakedMesh.name = mesh.name;
    bakedGroup.add(bakedMesh);
  });

  return bakedGroup;
}

export interface ExportedHighbotArBundle {
  glb: Blob;
  usdz: Blob | null;
}

export async function exportHighbotAR(config: PilotConfig): Promise<ExportedHighbotArBundle> {
  const bot = await buildHighbot3D(config);
  await bot.ready.catch(() => {});
  bot.update(0);

  const stage = new THREE.Group();
  stage.add(bot.group);
  const box = new THREE.Box3().setFromObject(bot.group);
  const scale = TARGET_AR_HEIGHT_METERS / Math.max(box.max.y - box.min.y, 0.001);
  bot.group.scale.multiplyScalar(scale);
  bot.group.position.y -= box.min.y * scale;

  const baked = bakeForAR(stage);
  const glbBlob = await new Promise<Blob>((resolve, reject) => {
    new GLTFExporter().parse(
      baked,
      (res) => resolve(new Blob([res as ArrayBuffer], { type: 'model/gltf-binary' })),
      (err) => reject(err),
      { binary: true, onlyVisible: true }
    );
  });

  let usdzBlob: Blob | null = null;
  try {
    const usdzBuf = await new USDZExporter().parseAsync(baked);
    usdzBlob = new Blob([usdzBuf], { type: 'model/vnd.usdz+zip' });
  } catch {
    // USDZ optional fallback
  }

  bot.dispose();
  return { glb: glbBlob, usdz: usdzBlob };
}

export async function openHighbotAR(
  bundle: ExportedHighbotArBundle,
  title = 'Tu Highbot'
): Promise<'ar' | 'unsupported'> {
  const glbUrl = URL.createObjectURL(bundle.glb);
  const usdzUrl = bundle.usdz ? URL.createObjectURL(bundle.usdz) : '';
  const mv = document.createElement('model-viewer') as HTMLElement & {
    canActivateAR?: boolean;
    activateAR?: () => Promise<void>;
  };

  mv.setAttribute('src', glbUrl);
  if (usdzUrl) mv.setAttribute('ios-src', usdzUrl);
  mv.setAttribute('ar', '');
  mv.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
  mv.setAttribute('ar-scale', 'fixed');
  mv.setAttribute('alt', title);
  mv.style.cssText =
    'position:fixed;width:1px;height:1px;left:-10px;top:-10px;opacity:0;pointer-events:none';
  document.body.appendChild(mv);

  const cleanupLater = () => {
    window.setTimeout(() => {
      mv.remove();
      URL.revokeObjectURL(glbUrl);
      if (usdzUrl) URL.revokeObjectURL(usdzUrl);
    }, 60000);
  };

  await new Promise<void>((resolve) => {
    mv.addEventListener('load', () => resolve(), { once: true });
    window.setTimeout(resolve, 6000);
  });

  if (mv.canActivateAR && mv.activateAR) {
    await mv.activateAR();
    cleanupLater();
    return 'ar';
  }

  mv.remove();
  URL.revokeObjectURL(glbUrl);
  if (usdzUrl) URL.revokeObjectURL(usdzUrl);
  return 'unsupported';
}

export function downloadHighbotGlb(bundle: ExportedHighbotArBundle, name = 'sgx'): void {
  const url = URL.createObjectURL(bundle.glb);
  const a = document.createElement('a');
  a.href = url;
  a.download = `highbot-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'sgx'}.glb`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
