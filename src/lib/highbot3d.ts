import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PilotConfig, PilotPlateId } from '../types/sgx';
import {
  getEtchTextureUrl,
  getPilotInkColor,
  getPlateIconSrc,
  HEADGEAR_SOCKETS,
  normalizePilotConfig,
  PILOT_EYELID_OPTIONS,
  PILOT_PATTERN_OPTIONS,
  PILOT_TILE_OPTIONS
} from './pilotAvatar';

// ==========================================
// STUDIO LIGHTING & ENVIRONMENT (`highbotStudio`)
// ==========================================

export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const addPanel = (
    geo: THREE.BufferGeometry,
    colorHex: number,
    intensity: number,
    pos: [number, number, number],
    side: THREE.Side = THREE.FrontSide
  ) => {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, side });
    mat.color.multiplyScalar(intensity);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    if (pos.some((v) => v !== 0)) mesh.lookAt(0, 0, 0);
    geos.push(geo);
    mats.push(mat);
    scene.add(mesh);
  };

  addPanel(new THREE.BoxGeometry(40, 40, 40), 0x0c0e13, 1, [0, 0, 0], THREE.BackSide);
  addPanel(new THREE.PlaneGeometry(9, 6), 0xffffff, 5.5, [-5, 8, 7]);
  addPanel(new THREE.PlaneGeometry(12, 12), 0xffffff, 1.6, [0, 14, 0]);
  addPanel(new THREE.PlaneGeometry(1.4, 16), 0xf2f6ff, 7, [-10, 3, -7]);
  addPanel(new THREE.PlaneGeometry(1.4, 16), 0xf2f6ff, 7, [10, 3, -7]);
  addPanel(new THREE.PlaneGeometry(8, 3), 0xffffff, 1.1, [4, 1, 11]);
  addPanel(new THREE.PlaneGeometry(26, 26), 0x2a2612, 1, [0, -9, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(scene, 0.035).texture;
  pmrem.dispose();
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  return envTex;
}

export function studioRenderer(renderer: THREE.WebGLRenderer, enableShadows: boolean): void {
  renderer.debug.checkShaderErrors = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = enableShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

export function studioLights(enableShadows: boolean): THREE.Group {
  const group = new THREE.Group();
  group.add(new THREE.HemisphereLight(0xffffff, 0x101318, 0.35));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(-2.2, 7, 3.6);
  keyLight.target.position.set(0, 0.5, 0);
  if (enableShadows) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    const cam = keyLight.shadow.camera;
    cam.left = -2.4;
    cam.right = 2.4;
    cam.top = 2.8;
    cam.bottom = -2.2;
    cam.near = 0.5;
    cam.far = 20;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    keyLight.shadow.radius = 3;
  }

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.45);
  fillLight.position.set(4, 1.5, 4);

  const rimLight = new THREE.DirectionalLight(0xe6f0ff, 1.5);
  rimLight.position.set(0.5, 3, -5);

  group.add(keyLight, keyLight.target, fillLight, rimLight);
  return group;
}

// ==========================================
// 117 BPM EMOTES (`emotes`)
// ==========================================

export type HighbotEmoteId = 'hop' | 'bounce' | 'spin' | 'dance';

export const EMOTE_BEAT = 60 / 117;

export const EMOTE_LABELS: Record<HighbotEmoteId, { es: string; en: string }> = {
  hop: { es: 'Salto', en: 'Hop' },
  bounce: { es: 'Rebote', en: 'Bounce' },
  spin: { es: 'Giro', en: 'Spin' },
  dance: { es: 'Baile', en: 'Dance' }
};

export const EMOTE_LENGTH: Record<HighbotEmoteId, number> = {
  hop: 0.62,
  bounce: EMOTE_BEAT * 4,
  spin: EMOTE_BEAT * 2,
  dance: EMOTE_BEAT * 8
};

const smoothstep = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const parabola = (x: number, h: number) => (x > 0 && x < 1 ? 4 * h * x * (1 - x) : 0);

export function emotePose(
  emote: HighbotEmoteId,
  elapsed: number
): { y: number; ry: number; sy: number } {
  const len = EMOTE_LENGTH[emote];
  if (elapsed < 0 || elapsed >= len) return { y: 0, ry: 0, sy: 1 };
  const beat = EMOTE_BEAT;

  switch (emote) {
    case 'hop': {
      const n = elapsed / len;
      const sy = n < 0.12 ? 1 - n * 0.9 : n > 0.9 ? 1 - (1 - n) * 0.9 : 1 + parabola(n, 0.06);
      return { y: parabola((n - 0.08) / 0.84, 0.55), ry: 0, sy };
    }
    case 'bounce': {
      const n = (elapsed % beat) / beat;
      return { y: parabola(n / 0.8, 0.12), ry: 0, sy: n > 0.85 ? 0.95 : 1 };
    }
    case 'spin': {
      const n = elapsed / len;
      return { y: parabola(n, 0.18), ry: smoothstep(n) * Math.PI * 2, sy: 1 };
    }
    case 'dance': {
      const step = Math.floor(elapsed / beat);
      const n = (elapsed % beat) / beat;
      const spin =
        step >= 4 && step < 6
          ? smoothstep((elapsed - 4 * beat) / (2 * beat)) * Math.PI * 2
          : step >= 6
          ? Math.PI * 2
          : 0;
      const sway =
        step >= 6 ? Math.sin(n * Math.PI) * 0.35 * (step % 2 ? -1 : 1) : 0;
      return {
        y: parabola(n / 0.8, step >= 4 && step < 6 ? 0.2 : 0.12),
        ry: spin + sway,
        sy: n > 0.85 ? 0.95 : 1
      };
    }
  }
}

// ==========================================
// SGX ICON 3D & PROCEDURAL EXTRUSIONS (`sgxIcon3d`)
// ==========================================

const BOLT_POLYGON: [number, number][] = [
  [0.78, 0],
  [0.3, 0.56],
  [0.52, 0.56],
  [0.22, 1],
  [0.8, 0.4],
  [0.56, 0.4]
];

export function createProceduralGearGeometry(
  outerR: number,
  innerR: number,
  teeth: number,
  holeR: number,
  depth: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  let first = true;
  for (let i = 0; i < teeth; i++) {
    const baseAngle = i * step + Math.PI / 2;
    const pts: [number, number][] = [
      [-0.3, innerR],
      [-0.17, outerR],
      [0.17, outerR],
      [0.3, innerR]
    ];
    for (const [da, rad] of pts) {
      const x = Math.cos(baseAngle + da * step) * rad;
      const y = Math.sin(baseAngle + da * step) * rad;
      if (first) {
        shape.moveTo(x, y);
        first = false;
      } else {
        shape.lineTo(x, y);
      }
    }
  }
  shape.closePath();
  if (holeR > 0) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.25,
    bevelSize: Math.min(0.015, (outerR - innerR) * 0.25),
    bevelSegments: 1,
    curveSegments: 24
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

export function createProceduralBoltGeometry(
  height: number,
  depth: number
): THREE.ExtrudeGeometry {
  const width = height * 0.62;
  const pts = BOLT_POLYGON.map(
    ([px, py]) => new THREE.Vector2((px - 0.5) * width, (0.5 - py) * height)
  );
  const shape = new THREE.Shape(pts);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.3,
    bevelSize: height * 0.02,
    bevelSegments: 1
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

let sgxIconPromise: Promise<{
  bolt: THREE.BufferGeometry;
  gear: THREE.BufferGeometry;
  boltAlone: THREE.BufferGeometry;
} | null> | null = null;

function cloneWorldGeometry(mesh: THREE.Mesh): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', mesh.geometry.getAttribute('position').clone());
  const norm = mesh.geometry.getAttribute('normal');
  if (norm) geo.setAttribute('normal', norm.clone());
  if (mesh.geometry.index) geo.setIndex(mesh.geometry.index.clone());
  geo.applyMatrix4(mesh.matrixWorld);
  if (!norm) geo.computeVertexNormals();
  return geo;
}

function normalizeGeometries(geos: THREE.BufferGeometry[], mode: 'width' | 'height'): void {
  const box = new THREE.Box3();
  geos.forEach((g) => {
    g.computeBoundingBox();
    if (g.boundingBox) box.union(g.boundingBox);
  });
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = 1 / Math.max(mode === 'width' ? Math.max(size.x, size.y) : size.y, 1e-4);
  geos.forEach((g) => {
    g.translate(-center.x, -center.y, -center.z);
    g.scale(scale, scale, scale);
    g.computeBoundingSphere();
  });
}

export function loadSgxIconGeometries(): Promise<{
  bolt: THREE.BufferGeometry;
  gear: THREE.BufferGeometry;
  boltAlone: THREE.BufferGeometry;
} | null> {
  if (!sgxIconPromise) {
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    sgxIconPromise = loader
      .loadAsync('/sgx/models/sgx-icon.glb')
      .finally(() => draco.dispose())
      .then((gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const meshes: THREE.Mesh[] = [];
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) meshes.push(obj as THREE.Mesh);
        });
        if (meshes.length < 2) return null;
        meshes.sort(
          (a, b) =>
            a.geometry.getAttribute('position').count -
            b.geometry.getAttribute('position').count
        );
        const bolt = cloneWorldGeometry(meshes[0]);
        const gear = cloneWorldGeometry(meshes[meshes.length - 1]);
        const boltAlone = bolt.clone();
        normalizeGeometries([bolt, gear], 'width');
        normalizeGeometries([boltAlone], 'height');
        return { bolt, gear, boltAlone };
      })
      .catch(() => {
        sgxIconPromise = null;
        return null;
      });
  }
  return sgxIconPromise;
}

// ==========================================
// HIGHBOT 3D SOCKETS & ACCESSORIES (`gb`)
// ==========================================

const HIGHBOT_ANCHORS = {
  head: {
    center: new THREE.Vector3(0, 1.303, -0.04),
    x: 0.518,
    yMax: 1.724,
    zBack: -0.47,
    zFront: 0.391
  },
  socket: { y: 1.383, z: -0.137, r: 0.185, outer: 0.58 },
  topButton: new THREE.Vector3(-0.276, 1.745, -0.04),
  eyes: { x: 0.21, y: 1.33, r: 0.19, front: 0.537 },
  forehead: { y: 1.605 },
  ears: { zBack: -0.583 },
  chest: {
    gear: new THREE.Vector3(-0.14, 0.71, 0.205),
    front: 0.208,
    center: new THREE.Vector3(0, 0.66, 0.208)
  },
  back: { gear: new THREE.Vector3(0, 0.64, -0.285), r: 0.142 }
};

interface AccessoryMaterials {
  trim: THREE.Material;
  joints: THREE.Material;
  dark: THREE.Material;
  glow: THREE.Material;
  lens: THREE.Material;
  glassTint: THREE.Material;
}

function buildAccessories3D(
  headgear: number,
  visor: number,
  mats: AccessoryMaterials,
  opts: { ears: boolean; antennaForRelic: boolean }
) {
  const headGroup = new THREE.Group();
  const freeGroup = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];

  const mkMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0
  ): THREE.Mesh => {
    geometries.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    return m;
  };

  const mkSegment = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    radius: number,
    mat: THREE.Material
  ): THREE.Mesh => {
    const len = a.distanceTo(b);
    const m = mkMesh(new THREE.CylinderGeometry(radius, radius, len, 10), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      b.clone().sub(a).normalize()
    );
    return m;
  };

  const A = HIGHBOT_ANCHORS;
  const sock = A.socket;
  const usesSideSocket = HEADGEAR_SOCKETS.includes(headgear);
  let rotatingHalo: THREE.Mesh | null = null;
  let blinkingTip: THREE.Mesh | null = null;
  let floatingIcon: THREE.Group | null = null;
  let antennaTipPos: THREE.Vector3 | null = null;

  const addEarCup = (side: -1 | 1, full = true) => {
    const r = full ? sock.r + 0.025 : sock.r - 0.02;
    const cup = mkMesh(
      new THREE.CylinderGeometry(r, r * 0.94, 0.1, 32),
      mats.trim,
      side * (sock.outer + 0.05),
      sock.y,
      sock.z
    );
    cup.rotation.z = Math.PI / 2;
    const ring = mkMesh(
      new THREE.TorusGeometry(r * 0.66, 0.018, 8, 32),
      mats.glow,
      side * (sock.outer + 0.102),
      sock.y,
      sock.z
    );
    ring.rotation.y = Math.PI / 2;
    headGroup.add(cup, ring);
  };

  const addHeadphones = (withMic: boolean) => {
    addEarCup(-1);
    addEarCup(1);
    const rx = sock.outer + 0.05;
    const ry = A.head.yMax + 0.07 - sock.y;
    const band = mkMesh(
      new THREE.TorusGeometry(1, 0.032, 10, 48, Math.PI),
      mats.joints,
      0,
      sock.y,
      sock.z + 0.01
    );
    band.scale.set(rx, ry, 1);
    headGroup.add(band);

    if (withMic) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.66, sock.y - 0.1, sock.z + 0.07),
        new THREE.Vector3(-0.69, 1.2, 0.1),
        new THREE.Vector3(-0.62, 1.12, 0.34),
        new THREE.Vector3(-0.43, 1.08, 0.49),
        new THREE.Vector3(-0.17, 1.06, 0.51)
      ]);
      headGroup.add(
        mkMesh(new THREE.TubeGeometry(curve, 40, 0.016, 8), mats.joints),
        mkMesh(new THREE.SphereGeometry(0.042, 16, 12), mats.glow, -0.13, 1.06, 0.515)
      );
    }
  };

  const btn = A.topButton;
  const addTopBase = () =>
    headGroup.add(
      mkMesh(new THREE.CylinderGeometry(0.05, 0.062, 0.05, 20), mats.trim, btn.x, btn.y + 0.015, btn.z)
    );

  const addAntenna = (withGlowBall: boolean) => {
    addTopBase();
    const topPt = new THREE.Vector3(btn.x - 0.05, btn.y + (withGlowBall ? 0.32 : 0.24), btn.z);
    headGroup.add(
      mkSegment(new THREE.Vector3(btn.x, btn.y + 0.03, btn.z), topPt, 0.014, mats.joints)
    );
    if (withGlowBall) {
      blinkingTip = mkMesh(
        new THREE.SphereGeometry(0.045, 16, 12),
        mats.glow,
        topPt.x,
        topPt.y + 0.02,
        topPt.z
      );
      headGroup.add(blinkingTip);
    }
    antennaTipPos = new THREE.Vector3(topPt.x, topPt.y + 0.11, topPt.z);
  };

  switch (headgear) {
    case 1:
      addHeadphones(false);
      break;
    case 2:
      addHeadphones(true);
      break;
    case 3:
      addAntenna(!opts.antennaForRelic);
      break;
    case 4: {
      addTopBase();
      headGroup.add(
        mkSegment(
          new THREE.Vector3(btn.x, btn.y + 0.03, btn.z),
          new THREE.Vector3(btn.x, btn.y + 0.12, btn.z),
          0.016,
          mats.joints
        )
      );
      const boltMesh = mkMesh(
        createProceduralBoltGeometry(0.3, 0.05),
        mats.glow,
        btn.x,
        btn.y + 0.28,
        btn.z - 0.025
      );
      boltMesh.rotation.z = 0.12;
      headGroup.add(boltMesh);
      break;
    }
    case 5: {
      rotatingHalo = mkMesh(
        new THREE.TorusGeometry(0.3, 0.022, 12, 48),
        mats.glow,
        0,
        A.head.yMax + 0.22,
        A.head.center.z
      );
      rotatingHalo.rotation.x = Math.PI / 2;
      headGroup.add(rotatingHalo);
      break;
    }
    case 6: {
      const zBack = (opts.ears ? A.ears.zBack : A.head.zBack) - 0.07;
      rotatingHalo = mkMesh(
        createProceduralGearGeometry(0.66, 0.59, 16, 0.53, 0.045),
        mats.trim,
        0,
        sock.y,
        zBack
      );
      headGroup.add(
        rotatingHalo,
        mkMesh(new THREE.TorusGeometry(0.51, 0.011, 6, 64), mats.glow, 0, sock.y, zBack + 0.01)
      );
      break;
    }
    case 7: {
      for (const side of [-1, 1] as const) {
        headGroup.add(
          mkMesh(
            new RoundedBoxGeometry(0.1, 0.045, 0.26, 2, 0.015),
            mats.joints,
            0.16 * side,
            1.701 + 0.022,
            -0.12
          )
        );
        const fin = mkMesh(
          new RoundedBoxGeometry(0.045, 0.34, 0.2, 2, 0.018),
          mats.trim,
          0.16 * side,
          1.701 + 0.19,
          -0.12
        );
        fin.rotation.set(-0.55, 0, -0.22 * side);
        const led = mkMesh(
          new THREE.BoxGeometry(0.018, 0.3, 0.018),
          mats.glow,
          0.165 * side,
          1.701 + 0.2,
          -0.03
        );
        led.rotation.copy(fin.rotation);
        headGroup.add(fin, led);
      }
      break;
    }
    case 8: {
      const fy = A.forehead.y + 0.05;
      const pts = [
        new THREE.Vector3(-0.58, fy, sock.z),
        new THREE.Vector3(-0.528, fy, 0.18),
        new THREE.Vector3(-0.36, fy, A.head.zFront + 0.02),
        new THREE.Vector3(0, fy + 0.02, A.head.zFront + 0.035),
        new THREE.Vector3(0.36, fy, A.head.zFront + 0.02),
        new THREE.Vector3(A.head.x + 0.01, fy, 0.18),
        new THREE.Vector3(sock.outer, fy, sock.z)
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      headGroup.add(mkMesh(new THREE.TubeGeometry(curve, 48, 0.022, 8), mats.joints));
      for (let idx = 1; idx < 8; idx++) {
        const p = curve.getPoint(idx / 8);
        headGroup.add(
          mkMesh(new THREE.SphereGeometry(0.022, 10, 8), mats.glow, p.x, p.y + 0.012, p.z + 0.012)
        );
      }
      break;
    }
    case 9: {
      addEarCup(1, false);
      const earBolt = mkMesh(
        createProceduralBoltGeometry(0.28, 0.04),
        mats.glow,
        sock.outer + 0.07,
        sock.y + 0.25,
        sock.z - 0.04
      );
      earBolt.rotation.set(0, Math.PI / 2, 0.25);
      headGroup.add(earBolt);
      break;
    }
    case 10: {
      floatingIcon = new THREE.Group();
      floatingIcon.position.set(0.86, 1.72, -0.08);
      const inner = new THREE.Group();
      floatingIcon.add(inner);
      const baseRing = mkMesh(
        new THREE.TorusGeometry(0.1, 0.007, 6, 40),
        mats.glow,
        0,
        -0.17,
        0
      );
      baseRing.rotation.x = Math.PI / 2;
      floatingIcon.add(baseRing);
      freeGroup.add(floatingIcon);
      void loadSgxIconGeometries().then((res) => {
        if (!res) return;
        const sc = 0.24;
        const gMesh = new THREE.Mesh(res.gear, mats.dark);
        gMesh.scale.setScalar(sc);
        const bMesh = new THREE.Mesh(res.bolt, mats.glow);
        bMesh.scale.setScalar(sc);
        bMesh.position.z = 0.01;
        inner.add(gMesh, bMesh);
      });
      break;
    }
  }

  if (opts.antennaForRelic && !antennaTipPos) {
    addAntenna(false);
  }

  // Visor construction
  const eyes = A.eyes;
  const frontZ = eyes.front + 0.015;

  const addSideStraps = (yPos: number, zPos: number, xSpan: number) => {
    for (const side of [-1, 1] as const) {
      const sockPt = new THREE.Vector3(side * (sock.outer + 0.01), sock.y, sock.z + 0.09);
      headGroup.add(
        mkSegment(new THREE.Vector3(side * xSpan, yPos, zPos), sockPt, 0.022, mats.trim)
      );
      if (!usesSideSocket) {
        const cap = mkMesh(
          new THREE.CylinderGeometry(0.075, 0.075, 0.05, 24),
          mats.trim,
          side * (sock.outer + 0.02),
          sock.y,
          sock.z
        );
        cap.rotation.z = Math.PI / 2;
        headGroup.add(cap);
      }
    }
  };

  const addCurvedBand = (
    bandH: number,
    radX: number,
    radZ: number,
    centerY: number,
    halfAngle: number,
    mat: THREE.Material
  ) => {
    const cz = A.head.center.z;
    const segs = 56;
    const positions: number[] = [];
    const indices: number[] = [];
    const sqSigned = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
    for (let i = 0; i <= segs; i++) {
      const a = -halfAngle + (2 * halfAngle * i) / segs;
      const vx = radX * sqSigned(Math.sin(a));
      const vz = cz + radZ * sqSigned(Math.cos(a));
      positions.push(vx, centerY - bandH / 2, vz, vx, centerY + bandH / 2, vz);
    }
    for (let i = 0; i < segs; i++) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    headGroup.add(mkMesh(geo, mat));
  };

  const addLensPlane = (
    w: number,
    h: number,
    z: number,
    x = 0,
    y = eyes.y,
    mat: THREE.Material = mats.lens
  ) => {
    headGroup.add(mkMesh(new THREE.PlaneGeometry(w, h), mat, x, y, z));
  };

  const addVisorBox = (w: number, h: number, depth: number, y = eyes.y): number => {
    headGroup.add(
      mkMesh(
        new RoundedBoxGeometry(w, h, depth, 4, Math.min(0.09, h * 0.3)),
        mats.trim,
        0,
        y,
        frontZ + depth / 2
      ),
      mkMesh(
        new RoundedBoxGeometry(w - 0.05, h - 0.04, depth + 0.02, 4, Math.min(0.08, h * 0.28)),
        mats.dark,
        0,
        y,
        frontZ + depth / 2 + 0.012
      )
    );
    return frontZ + depth + 0.024;
  };

  let coversEyes = false;
  switch (visor) {
    case 1: {
      const fz = addVisorBox(1, 0.46, 0.16);
      addLensPlane(0.84, 0.3, fz);
      addSideStraps(eyes.y, frontZ + 0.05, 0.49);
      coversEyes = true;
      break;
    }
    case 2: {
      const fz = addVisorBox(0.96, 0.3, 0.11);
      addLensPlane(0.82, 0.17, fz);
      addSideStraps(eyes.y, frontZ + 0.04, 0.47);
      coversEyes = true;
      break;
    }
    case 3: {
      for (const side of [-1, 1] as const) {
        const rim = mkMesh(
          new THREE.TorusGeometry(eyes.r + 0.03, 0.022, 10, 40),
          mats.trim,
          side * eyes.x,
          eyes.y,
          frontZ + 0.01
        );
        headGroup.add(
          rim,
          mkMesh(
            new THREE.CircleGeometry(eyes.r + 0.02, 40),
            mats.glassTint,
            side * eyes.x,
            eyes.y,
            frontZ + 0.008
          )
        );
      }
      headGroup.add(
        mkSegment(
          new THREE.Vector3(-0.03, eyes.y + 0.06, frontZ + 0.012),
          new THREE.Vector3(0.03, eyes.y + 0.06, frontZ + 0.012),
          0.018,
          mats.trim
        )
      );
      addSideStraps(eyes.y + 0.06, frontZ, eyes.x + eyes.r + 0.03);
      break;
    }
    case 4: {
      const fz = addVisorBox(1.04, 0.5, 0.18);
      addLensPlane(0.86, 0.32, fz);
      for (const side of [-1, 1] as const) {
        const cam = mkMesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.04, 16),
          mats.dark,
          side * 0.33,
          eyes.y - 0.19,
          fz + 0.01
        );
        cam.rotation.x = Math.PI / 2;
        headGroup.add(
          cam,
          mkMesh(
            new THREE.CircleGeometry(0.024, 16),
            mats.glow,
            side * 0.33,
            eyes.y - 0.19,
            fz + 0.032
          )
        );
      }
      addSideStraps(eyes.y, frontZ + 0.06, 0.51);
      coversEyes = true;
      break;
    }
    case 5: {
      const radZ = eyes.front + 0.05 - A.head.center.z;
      const radX = sock.outer + 0.02;
      addCurvedBand(0.3, radX, radZ, eyes.y, 1.2, mats.lens);
      for (const dy of [-0.16, 0.16]) {
        addCurvedBand(0.035, radX + 0.008, radZ + 0.008, eyes.y + dy, 1.22, mats.trim);
      }
      coversEyes = true;
      break;
    }
    case 6: {
      for (const side of [-1, 1] as const) {
        const tube = mkMesh(
          new THREE.CylinderGeometry(eyes.r + 0.035, eyes.r + 0.05, 0.12, 28, 1, true),
          mats.dark,
          side * eyes.x,
          eyes.y,
          frontZ + 0.06
        );
        tube.rotation.x = Math.PI / 2;
        headGroup.add(
          tube,
          mkMesh(
            new THREE.TorusGeometry(eyes.r + 0.035, 0.026, 10, 36),
            mats.trim,
            side * eyes.x,
            eyes.y,
            frontZ + 0.12
          ),
          mkMesh(
            new THREE.CircleGeometry(eyes.r + 0.02, 36),
            mats.lens,
            side * eyes.x,
            eyes.y,
            frontZ + 0.118
          )
        );
      }
      addSideStraps(eyes.y, frontZ + 0.06, eyes.x + eyes.r + 0.05);
      coversEyes = true;
      break;
    }
    case 7: {
      const radZ = eyes.front + 0.04 - A.head.center.z;
      const radX = sock.outer + 0.01;
      addCurvedBand(0.36, radX, radZ, eyes.y, 1.15, mats.dark);
      addCurvedBand(0.035, radX + 0.008, radZ + 0.008, eyes.y, 1, mats.glow);
      coversEyes = true;
      break;
    }
    case 8: {
      const fz = addVisorBox(1.02, 0.5, 0.16, eyes.y - 0.04);
      addLensPlane(0.78, 0.08, fz, 0, eyes.y + 0.06, mats.glow);
      addLensPlane(0.09, 0.24, fz + 0.001, 0, eyes.y - 0.12, mats.glow);
      addSideStraps(eyes.y - 0.04, frontZ + 0.05, 0.5);
      coversEyes = true;
      break;
    }
  }

  return {
    head: headGroup,
    free: freeGroup,
    coversEyes,
    antennaTip: antennaTipPos,
    update: (t: number) => {
      if (rotatingHalo) {
        rotatingHalo.rotation.z = t * (headgear === 6 ? 0.35 : 0.8);
      }
      if (blinkingTip) {
        blinkingTip.scale.setScalar(Math.sin(t * 6) > 0 ? 1 : 0.55);
      }
      if (floatingIcon) {
        floatingIcon.position.y = 1.72 + Math.sin(t * 1.6) * 0.03;
        if (floatingIcon.children[0]) {
          floatingIcon.children[0].rotation.y = t * 0.9;
        }
      }
    },
    geometries
  };
}

// ==========================================
// TRIPLANAR BRUSHED METAL & ETCH SHADER (`jb`)
// ==========================================

const BRUSH_TILE = 0.3;
const ETCH_CENTER = new THREE.Vector3(0, 0.635, -0.04);

const TRIPLANAR_GLSL = `
vec4 sgxTri(sampler2D t, vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(10.0));
  w /= (w.x + w.y + w.z + 1e-5);
  vec4 a = texture2D(t, vec2(-p.z * (n.x >= 0.0 ? 1.0 : -1.0), p.y));
  vec4 b = texture2D(t, vec2(p.x, -p.z * (n.y >= 0.0 ? 1.0 : -1.0)));
  vec4 c = texture2D(t, vec2(p.x * (n.z >= 0.0 ? 1.0 : -1.0), p.y));
  return a * w.x + b * w.y + c * w.z;
}
`;

interface EtchShaderParams {
  clear: [THREE.Vector3, THREE.Vector3, THREE.Vector3];
  map: THREE.Texture;
  size: number;
  ink: THREE.Color;
  glow: number;
  satin: number;
}

function attachHighbotSurfaceShader(
  material: THREE.MeshPhysicalMaterial,
  brushTex: THREE.Texture | null,
  etch: EtchShaderParams | null = null
): void {
  if (!brushTex && !etch) return;
  material.customProgramCacheKey = () => `sgx-hb-${etch ? 'e' : ''}${brushTex ? 'b' : ''}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBrush = { value: brushTex };
    shader.uniforms.uBrushTile = { value: BRUSH_TILE };
    shader.uniforms.uEtch = { value: etch?.map ?? null };
    shader.uniforms.uEtchSize = { value: etch?.size ?? 1 };
    shader.uniforms.uEtchCenter = { value: ETCH_CENTER };
    shader.uniforms.uInk = { value: etch?.ink ?? new THREE.Color() };
    shader.uniforms.uGlow = { value: etch?.glow ?? 0 };
    shader.uniforms.uSatin = { value: etch?.satin ?? 0 };
    shader.uniforms.uClearA = { value: etch?.clear[0] ?? new THREE.Vector3() };
    shader.uniforms.uClearB = { value: etch?.clear[1] ?? new THREE.Vector3() };
    shader.uniforms.uClearC = { value: etch?.clear[2] ?? new THREE.Vector3() };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec3 triPos;\nattribute vec3 triNrm;\nvarying vec3 vTriPos;\nvarying vec3 vTriNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvTriPos = triPos;\nvTriNrm = triNrm;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uBrushTile;\n${
          brushTex ? 'uniform sampler2D uBrush;\n' : ''
        }${
          etch
            ? 'uniform sampler2D uEtch; uniform float uEtchSize; uniform vec3 uEtchCenter; uniform vec3 uInk; uniform float uGlow; uniform float uSatin; uniform vec3 uClearA; uniform vec3 uClearB; uniform vec3 uClearC;\n'
            : ''
        }varying vec3 vTriPos; varying vec3 vTriNrm;\n${TRIPLANAR_GLSL}`
      )
      .replace(
        '#include <map_fragment>',
        etch
          ? `#include <map_fragment>
  float sgxEtch;
  {
    float a = sgxTri(uEtch, (vTriPos - uEtchCenter) / uEtchSize + 0.5, normalize(vTriNrm)).a;
    float w = max(fwidth(a), 1e-4) * 0.75;
    sgxEtch = smoothstep(0.5 - w, 0.5 + w, a);
    float cA = uClearA.z > 0.0 ? smoothstep(uClearA.z, uClearA.z + 0.01, distance(vTriPos.xy, uClearA.xy)) : 1.0;
    float cB = uClearB.z > 0.0 ? smoothstep(uClearB.z, uClearB.z + 0.01, distance(vTriPos.xy, uClearB.xy)) : 1.0;
    float cC = smoothstep(uClearC.z, uClearC.z + 0.01, distance(vTriPos.xy, uClearC.xy));
    sgxEtch *= mix(1.0, cA * cB, step(0.12, vTriPos.z)) * mix(1.0, cC, step(0.2, -vTriPos.z));
    diffuseColor.rgb = mix(diffuseColor.rgb, uInk, sgxEtch);
  }`
          : '#include <map_fragment>'
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness;\n${
          brushTex
            ? 'roughnessFactor *= mix(0.6, 1.45, sgxTri(uBrush, vTriPos / uBrushTile, normalize(vTriNrm)).g);\n'
            : ''
        }${etch ? 'roughnessFactor = mix(roughnessFactor, 0.55, sgxEtch * uSatin);\n' : ''}`
      )
      .replace(
        '#include <emissivemap_fragment>',
        etch
          ? `#include <emissivemap_fragment>\n  totalEmissiveRadiance += uInk * sgxEtch * uGlow;`
          : '#include <emissivemap_fragment>'
      );
  };
}

// ==========================================
// BASE HIGHBOT GLB LOADER & CLASSIFIER (`Ca`)
// ==========================================

export const HIGHBOT_URL = '/characters/highbot/highbot.glb';
const HIGHBOT_SCALE = 1.6;
const HIGHBOT_Y_OFFSET = -0.77;
const WALK_LEG = 0.62;
const WALK_ARM = 0.5;
const IRIS_EMISSIVE = 0.9;

const cleanNodeName = (name: string) =>
  name
    .toLowerCase()
    .replace(/_\d+$/, '')
    .replace(/[_\s]+/g, ' ')
    .trim()
    .replace(/ \d+$/, '');

const NODE_COLOR_GROUP: Record<string, keyof PilotConfig['colors'] | 'pupil'> = {
  body: 'shell',
  'body up': 'shell',
  head: 'shell',
  'head decor': 'shell',
  'ears and whiskers': 'shell',
  arm: 'shell',
  leg: 'shell',
  'head decor accent': 'trim',
  'body decor': 'trim',
  'shoe decor': 'trim',
  'gear front': 'trim',
  'gear back': 'trim',
  neck: 'joints',
  'shoulder left': 'joints',
  'shoulder right': 'joints',
  'hip joint left': 'joints',
  'hip joint right': 'joints',
  pelvis: 'joints',
  hand: 'joints',
  mask: 'mask',
  nose: 'mask',
  iris: 'iris',
  pupil: 'pupil',
  shoe: 'shoes'
};

function getAncestryNames(obj: THREE.Object3D): string[] {
  const list: string[] = [];
  for (let cur: THREE.Object3D | null = obj; cur; cur = cur.parent) {
    list.push(cleanNodeName(cur.name || ''));
  }
  return list;
}

type NodeClassification =
  | { k: 'eyelid'; v: string }
  | { k: 'mouth'; v: string }
  | { k: 'plate'; side: 'front' | 'back' }
  | { k: 'group'; g: keyof PilotConfig['colors'] | 'pupil' }
  | { k: 'other' };

function classifyNode(obj: THREE.Object3D): NodeClassification {
  const chain = getAncestryNames(obj);
  const eyelidIdx = chain.indexOf('eyelid variants');
  if (eyelidIdx > 0) return { k: 'eyelid', v: chain[eyelidIdx - 1] };
  const mouthIdx = chain.indexOf('mouth variants');
  if (mouthIdx > 0) return { k: 'mouth', v: chain[mouthIdx - 1] };
  if (chain.includes('plane for logo or pillars')) {
    return { k: 'plate', side: chain.includes('gear back') ? 'back' : 'front' };
  }
  for (const name of chain.slice(0, 2)) {
    if (NODE_COLOR_GROUP[name]) {
      return { k: 'group', g: NODE_COLOR_GROUP[name] };
    }
  }
  return { k: 'other' };
}

function smoothGeometryNormals(geo: THREE.BufferGeometry, iterations = 3): void {
  const index = geo.index;
  const normal = geo.getAttribute('normal');
  if (!index || !normal) return;
  let arr = Float32Array.from(normal.array as ArrayLike<number>);
  for (let it = 0; it < iterations; it++) {
    const next = new Float32Array(arr.length);
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i) * 3;
      const b = index.getX(i + 1) * 3;
      const c = index.getX(i + 2) * 3;
      for (let k = 0; k < 3; k++) {
        const sum = arr[a + k] + arr[b + k] + arr[c + k];
        next[a + k] += sum;
        next[b + k] += sum;
        next[c + k] += sum;
      }
    }
    for (let i = 0; i < next.length; i += 3) {
      const len = Math.hypot(next[i], next[i + 1], next[i + 2]) || 1;
      next[i] /= len;
      next[i + 1] /= len;
      next[i + 2] /= len;
    }
    arr = next;
  }
  (normal.array as Float32Array).set(arr);
  normal.needsUpdate = true;
}

let cachedHighbotTemplate: Promise<THREE.Group> | null = null;

function loadHighbotTemplate(): Promise<THREE.Group> {
  if (!cachedHighbotTemplate) {
    cachedHighbotTemplate = new Promise<THREE.Group>((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const draco = new DRACOLoader();
      draco.setDecoderPath('/draco/');
      loader.setDRACOLoader(draco);

      loader.load(
        HIGHBOT_URL,
        (gltf) => {
          draco.dispose();
          const root = gltf.scene;
          root.updateMatrixWorld(true);
          const rootInv = root.matrixWorld.clone().invert();
          const relMat = new THREE.Matrix4();
          const normMat = new THREE.Matrix3();
          const tmpVec = new THREE.Vector3();
          const masksToSplit: { m: THREE.Mesh; tp: Float32Array }[] = [];

          root.traverse((node) => {
            const mesh = node as THREE.Mesh;
            if (!mesh.isMesh) return;
            if (!mesh.geometry.getAttribute('normal')) {
              mesh.geometry.computeVertexNormals();
            }
            smoothGeometryNormals(mesh.geometry);
            mesh.userData.kind = classifyNode(mesh);
            relMat.multiplyMatrices(rootInv, mesh.matrixWorld);
            normMat.getNormalMatrix(relMat);

            const posAttr = mesh.geometry.getAttribute('position');
            const nrmAttr = mesh.geometry.getAttribute('normal');
            const triPos = new Float32Array(posAttr.count * 3);
            const triNrm = new Float32Array(posAttr.count * 3);

            for (let i = 0; i < posAttr.count; i++) {
              tmpVec.fromBufferAttribute(posAttr, i).applyMatrix4(relMat);
              triPos.set([tmpVec.x, tmpVec.y, tmpVec.z], i * 3);
              tmpVec.fromBufferAttribute(nrmAttr, i).applyMatrix3(normMat).normalize();
              triNrm.set([tmpVec.x, tmpVec.y, tmpVec.z], i * 3);
            }
            mesh.geometry.setAttribute('triPos', new THREE.BufferAttribute(triPos, 3));
            mesh.geometry.setAttribute('triNrm', new THREE.BufferAttribute(triNrm, 3));
            if (cleanNodeName(mesh.name || '') === 'mask' && mesh.geometry.index) {
              masksToSplit.push({ m: mesh, tp: triPos });
            }
          });

          for (const { m: maskMesh, tp } of masksToSplit) {
            const idx = maskMesh.geometry.index!;
            const keepMask: number[] = [];
            const earInner: number[] = [];
            for (let i = 0; i < idx.count; i += 3) {
              const a = idx.getX(i);
              const b = idx.getX(i + 1);
              const c = idx.getX(i + 2);
              const cy = (tp[a * 3 + 1] + tp[b * 3 + 1] + tp[c * 3 + 1]) / 3;
              const cz = (tp[a * 3 + 2] + tp[b * 3 + 2] + tp[c * 3 + 2]) / 3;
              if (cy > 1.65 && cz < 0) {
                earInner.push(a, b, c);
              } else {
                keepMask.push(a, b, c);
              }
            }
            if (!earInner.length) continue;
            const earGeo = new THREE.BufferGeometry();
            for (const [k, attr] of Object.entries(maskMesh.geometry.attributes)) {
              earGeo.setAttribute(k, attr);
            }
            earGeo.setIndex(earInner);
            maskMesh.geometry.setIndex(keepMask);
            const earMesh = new THREE.Mesh(earGeo, maskMesh.material);
            earMesh.name = 'Mask ear inner';
            earMesh.position.copy(maskMesh.position);
            earMesh.quaternion.copy(maskMesh.quaternion);
            earMesh.scale.copy(maskMesh.scale);
            earMesh.userData.kind = maskMesh.userData.kind;
            earMesh.userData.earInner = true;
            maskMesh.parent?.add(earMesh);
          }

          resolve(root);
        },
        undefined,
        (err) => {
          draco.dispose();
          cachedHighbotTemplate = null;
          reject(err);
        }
      );
    });
  }
  return cachedHighbotTemplate;
}

export function preloadHighbot(): Promise<void> {
  return loadHighbotTemplate()
    .then(() => {})
    .catch(() => {});
}

// ==========================================
// TEXTURES & 3D PILLAR EMBLEMS (`zb`)
// ==========================================

function loadRepeatingTexture(url: string, srgb: boolean): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 4;
        resolve(tex);
      },
      undefined,
      () => resolve(null)
    );
  });
}

let brushedMetalPromise: Promise<THREE.Texture | null> | null = null;
function getBrushedMetalTexture(): Promise<THREE.Texture | null> {
  if (!brushedMetalPromise) {
    brushedMetalPromise = loadRepeatingTexture('/pilot/tex/metal-cepillado.png', true);
  }
  return brushedMetalPromise;
}

function createPlateCanvasTexture(url: string): Promise<THREE.CanvasTexture> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const sc = Math.min(196 / img.width, 196 / img.height);
      ctx.drawImage(
        img,
        128 - (img.width * sc) / 2,
        128 - (img.height * sc) / 2,
        img.width * sc,
        img.height * sc
      );
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = () => resolve(tex);
    img.src = url;
  });
}

const PILLAR_GLB_PATHS: Record<PilotPlateId, string> = {
  STORY: '/sgx/models/story-opt.glb',
  SHOWCASE: '/sgx/models/showcase-opt.glb',
  SPARK: '/sgx/models/spark-opt.glb',
  STAGE: '/sgx/models/stage-opt.glb',
  SYSTEM: '/sgx/models/system-opt.glb',
  SYNTHESIZE: '/sgx/models/synthesize-opt.glb',
  SGX: '/sgx/models/sgx-icon.glb'
};

interface SplitEmblemGeo {
  blue: THREE.BufferGeometry[];
  yellow: THREE.BufferGeometry[];
}

const emblemCache = new Map<PilotPlateId, Promise<SplitEmblemGeo | null>>();

function normalizeSplitEmblem(split: SplitEmblemGeo): SplitEmblemGeo {
  const box = new THREE.Box3();
  [...split.blue, ...split.yellow].forEach((g) => {
    g.computeBoundingBox();
    if (g.boundingBox) box.union(g.boundingBox);
  });
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const scale = 1 / Math.max(size.x, size.y, 1e-6);
  [...split.blue, ...split.yellow].forEach((g) => {
    g.translate(-center.x, -center.y, -center.z);
    g.scale(scale, scale, scale);
    g.computeVertexNormals();
    g.computeBoundingSphere();
  });
  return split;
}

function load3DEmblem(plateId: PilotPlateId): Promise<SplitEmblemGeo | null> {
  const existing = emblemCache.get(plateId);
  if (existing) return existing;

  let promise: Promise<SplitEmblemGeo | null>;
  if (plateId === 'SGX') {
    promise = loadSgxIconGeometries().then((res) =>
      res ? normalizeSplitEmblem({ blue: [res.gear.clone()], yellow: [res.bolt.clone()] }) : null
    );
  } else {
    promise = new Promise<SplitEmblemGeo | null>((resolve) => {
      const draco = new DRACOLoader();
      draco.setDecoderPath('/draco/');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      loader.load(
        PILLAR_GLB_PATHS[plateId],
        (gltf) => {
          draco.dispose();
          gltf.scene.updateMatrixWorld(true);
          const split: SplitEmblemGeo = { blue: [], yellow: [] };
          gltf.scene.traverse((obj) => {
            const m = obj as THREE.Mesh;
            if (!m.isMesh) return;
            const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
            const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
            const col = mat?.color;
            if (col && col.r > 0.5) {
              split.yellow.push(g);
            } else {
              split.blue.push(g);
            }
          });
          resolve(
            split.blue.length + split.yellow.length ? normalizeSplitEmblem(split) : null
          );
        },
        undefined,
        () => {
          draco.dispose();
          resolve(null);
        }
      );
    }).catch(() => null);
  }
  emblemCache.set(plateId, promise);
  return promise;
}

// ==========================================
// BUILD HIGHBOT 3D INSTANCE (`buildHighbot3D`)
// ==========================================

export interface Highbot3DInstance {
  group: THREE.Group;
  update: (elapsedSeconds: number) => void;
  ready: Promise<void>;
  wave: () => void;
  setMood: (mood: 'idle' | 'thinking' | 'talking' | 'pointing') => void;
  setWalk: (amount: number, phase: number) => void;
  dispose: () => void;
}

function attachInRootSpace(targetNode: THREE.Object3D, root: THREE.Object3D): THREE.Group {
  root.updateMatrixWorld(true);
  const holder = new THREE.Group();
  root.matrixWorld
    .clone()
    .invert()
    .multiply(targetNode.matrixWorld)
    .invert()
    .decompose(holder.position, holder.quaternion, holder.scale);
  targetNode.add(holder);
  return holder;
}

const BASE_MAT_PROPS = {
  metalness: 0.4,
  roughness: 0.2,
  clearcoat: 0.5,
  clearcoatRoughness: 0.2
};

export async function buildHighbot3D(
  rawConfig: PilotConfig,
  opts: { envMap?: THREE.Texture | null } = {}
): Promise<Highbot3DInstance> {
  const config = normalizePilotConfig(rawConfig);
  const clone = (await loadHighbotTemplate()).clone(true);
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const patternMeta = PILOT_PATTERN_OPTIONS.find((p) => p.id === config.pattern && p.id);
  const [brushTex, etchTex] = await Promise.all([
    getBrushedMetalTexture(),
    patternMeta ? loadRepeatingTexture(getEtchTextureUrl(patternMeta.id), false) : Promise.resolve(null)
  ]);
  if (etchTex) track(etchTex);

  const mkMetalMat = (colorHex: string, etch: EtchShaderParams | null = null) => {
    const mat = track(new THREE.MeshPhysicalMaterial({ color: colorHex, ...BASE_MAT_PROPS }));
    attachHighbotSurfaceShader(mat, brushTex, etch);
    return mat;
  };

  const isBigChest = config.chestStyle === 'big';
  const chestAnchors = HIGHBOT_ANCHORS.chest;
  const backClear = new THREE.Vector3(
    HIGHBOT_ANCHORS.back.gear.x,
    HIGHBOT_ANCHORS.back.gear.y,
    HIGHBOT_ANCHORS.back.r + 0.025
  );
  const clearZones: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = isBigChest
    ? [
        new THREE.Vector3(chestAnchors.center.x, chestAnchors.center.y, 0.215),
        new THREE.Vector3(),
        backClear
      ]
    : [
        new THREE.Vector3(chestAnchors.gear.x, chestAnchors.gear.y, 0.1),
        new THREE.Vector3(0.15, 0.72, config.parts.chestDecor ? 0.08 : 0),
        backClear
      ];

  const etchedTorsoMat =
    etchTex && patternMeta
      ? mkMetalMat(config.colors.shell, {
          clear: clearZones,
          map: etchTex,
          size: PILOT_TILE_OPTIONS[config.tile].size * (patternMeta.per ?? 4),
          ink: new THREE.Color(getPilotInkColor(config)),
          glow: config.ink === 'glow' ? 1.2 : 0,
          satin: config.ink === 'tone' ? 1 : config.ink === 'trim' ? 0.6 : 0.35
        })
      : null;

  const eyelidMat = mkMetalMat(config.colors.shell);
  const irisMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.colors.iris).multiplyScalar(0.15),
      emissive: new THREE.Color(config.colors.iris),
      emissiveIntensity: IRIS_EMISSIVE,
      roughness: 0.12,
      metalness: 0,
      toneMapped: false
    })
  );

  const groupMats = {
    shell: mkMetalMat(config.colors.shell),
    trim: mkMetalMat(config.colors.trim),
    joints: mkMetalMat(config.colors.joints),
    mask: mkMetalMat(config.colors.mask),
    iris: irisMat,
    shoes: mkMetalMat(config.colors.shoes),
    pupil: track(new THREE.MeshBasicMaterial({ color: '#050505' }))
  };

  const [frontPlateTex, backPlateTex] = await Promise.all([
    createPlateCanvasTexture(getPlateIconSrc(config.chest)),
    createPlateCanvasTexture(getPlateIconSrc(config.back))
  ]);
  track(frontPlateTex);
  track(backPlateTex);

  const plateMats = {
    front: track(new THREE.MeshBasicMaterial({ map: frontPlateTex, toneMapped: false })),
    back: track(new THREE.MeshBasicMaterial({ map: backPlateTex, toneMapped: false }))
  };

  const activeEyelidId =
    PILOT_EYELID_OPTIONS.find((e) => e.id === config.eyelid)?.id || 'high';

  const jointsMap: Record<string, THREE.Object3D> = {};
  const PART_KEY_BY_NODE: Record<string, keyof PilotConfig['parts']> = {
    'ears and whiskers': 'ears',
    mask: 'mask',
    nose: 'nose',
    'head decor': 'headDecor',
    'head decor accent': 'sideDiscs',
    'body decor': 'chestDecor'
  };

  const mkAccMat = (color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
    track(new THREE.MeshPhysicalMaterial({ color, ...BASE_MAT_PROPS, ...extra }));

  const accMats: AccessoryMaterials = {
    trim: mkAccMat(config.colors.trim),
    joints: mkAccMat(config.colors.joints),
    dark: mkAccMat('#121417'),
    glow: track(new THREE.MeshBasicMaterial({ color: config.colors.iris, toneMapped: false })),
    lens: track(
      new THREE.MeshStandardMaterial({
        color: '#07090c',
        metalness: 0.9,
        roughness: 0.04,
        transparent: true,
        opacity: 0.97,
        side: THREE.DoubleSide
      })
    ),
    glassTint: track(
      new THREE.MeshBasicMaterial({
        color: config.colors.iris,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    )
  };

  const accessories = buildAccessories3D(config.headgear, config.visor, accMats, {
    ears: config.parts.ears,
    antennaForRelic: config.relic === 'antenna'
  });
  accessories.geometries.forEach(track);
  const coversEyes = accessories.coversEyes;

  clone.traverse((node) => {
    const clean = cleanNodeName(node.name || '');
    if (
      [
        'shoulder left',
        'shoulder right',
        'hip joint left',
        'hip joint right',
        'neck',
        'body'
      ].includes(clean) &&
      !(node as THREE.Mesh).isMesh &&
      !jointsMap[clean]
    ) {
      jointsMap[clean] = node;
    }

    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const kind = mesh.userData.kind as NodeClassification | undefined;
    const chain = getAncestryNames(mesh).slice(0, 2);
    const partToggleKey = chain.map((c) => PART_KEY_BY_NODE[c]).find(Boolean);

    if (partToggleKey && !config.parts[partToggleKey]) {
      mesh.visible = false;
    }
    if (mesh.userData.earInner && !config.parts.ears) {
      mesh.visible = false;
    }
    if (
      isBigChest &&
      (chain.includes('gear front') ||
        partToggleKey === 'chestDecor' ||
        (kind?.k === 'plate' && kind.side === 'front'))
    ) {
      mesh.visible = false;
    }
    if (config.relic === 'back' && kind?.k === 'plate' && kind.side === 'back') {
      mesh.visible = false;
    }

    switch (kind?.k) {
      case 'group':
        mesh.material =
          etchedTorsoMat && chain[0] === 'body' && chain[1] === 'body'
            ? etchedTorsoMat
            : groupMats[kind.g];
        break;
      case 'eyelid':
        mesh.material = eyelidMat;
        mesh.visible = !coversEyes && kind.v === activeEyelidId;
        break;
      case 'mouth':
        mesh.visible = false;
        break;
      case 'plate':
        mesh.material = plateMats[kind.side];
        break;
      default:
        mesh.material = groupMats.joints;
    }

    if (coversEyes && kind?.k === 'group' && (kind.g === 'iris' || kind.g === 'pupil')) {
      mesh.visible = false;
    }
  });

  const findGroupNode = (targetCleanName: string): THREE.Object3D | null => {
    let found: THREE.Object3D | null = null;
    clone.traverse((n) => {
      if (!found && !(n as THREE.Mesh).isMesh && cleanNodeName(n.name || '') === targetCleanName) {
        found = n;
      }
    });
    return found;
  };

  const headNode = findGroupNode('head');
  const headSocket = headNode ? attachInRootSpace(headNode, clone) : clone;
  headSocket.add(accessories.head);
  clone.add(accessories.free);

  let backRelicGroup: THREE.Group | null = null;
  let orbitRelicGroup: THREE.Group | null = null;
  let antennaRelicGroup: THREE.Group | null = null;

  if (config.relic !== 'none' || isBigChest) {
    const emblemGeo = await load3DEmblem(config.chest);
    if (emblemGeo) {
      const blueMat = mkAccMat('#32527B');
      const yellowMat = mkAccMat('#FDCC0D', {
        emissive: new THREE.Color('#FDCC0D'),
        emissiveIntensity: 0.95
      });

      const instantiateEmblem = (scale: number): THREE.Group => {
        const g = new THREE.Group();
        emblemGeo.blue.forEach((geo) => g.add(new THREE.Mesh(geo, blueMat)));
        emblemGeo.yellow.forEach((geo) => g.add(new THREE.Mesh(geo, yellowMat)));
        g.scale.setScalar(scale);
        return g;
      };

      const bodyNode = jointsMap.body || findGroupNode('body');
      if (isBigChest && bodyNode) {
        const bodySpace = attachInRootSpace(bodyNode, clone);
        const disc = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.175, 0.175, 0.022, 40)),
          accMats.dark
        );
        disc.rotation.x = Math.PI / 2;
        disc.position.set(
          chestAnchors.center.x,
          chestAnchors.center.y,
          chestAnchors.front + 0.006
        );
        const bezel = new THREE.Mesh(
          track(new THREE.TorusGeometry(0.175, 0.012, 8, 48)),
          accMats.trim
        );
        bezel.position.copy(disc.position).setZ(chestAnchors.front + 0.016);
        const emblem = instantiateEmblem(0.27);
        emblem.position.set(
          chestAnchors.center.x,
          chestAnchors.center.y,
          chestAnchors.front + 0.035
        );
        bodySpace.add(disc, bezel, emblem);
      }

      if (config.relic === 'back' && bodyNode) {
        const holder = new THREE.Group();
        holder.position.set(
          HIGHBOT_ANCHORS.back.gear.x,
          HIGHBOT_ANCHORS.back.gear.y,
          HIGHBOT_ANCHORS.back.gear.z - 0.035
        );
        holder.rotation.y = Math.PI;
        const emblem = instantiateEmblem(0.25);
        holder.add(emblem);
        backRelicGroup = emblem;
        attachInRootSpace(bodyNode, clone).add(holder);
      } else if (config.relic === 'orbit') {
        const holder = new THREE.Group();
        holder.position.set(0, 1.55, -0.04);
        const emblem = instantiateEmblem(0.22);
        holder.add(emblem);
        orbitRelicGroup = holder;
        clone.add(holder);
      } else if (config.relic === 'antenna' && accessories.antennaTip) {
        const emblem = instantiateEmblem(0.22);
        emblem.position.copy(accessories.antennaTip);
        antennaRelicGroup = emblem;
        headSocket.add(emblem);
      }
    }
  }

  const restTransforms = new Map<
    THREE.Object3D,
    { q: THREE.Quaternion; p: THREE.Vector3 }
  >();
  Object.values(jointsMap).forEach((j) =>
    restTransforms.set(j, { q: j.quaternion.clone(), p: j.position.clone() })
  );

  const tmpEuler = new THREE.Euler();
  const tmpQuat = new THREE.Quaternion();
  const applyJointRot = (
    joint: THREE.Object3D | undefined,
    rx: number,
    ry: number,
    rz: number
  ) => {
    if (!joint) return;
    const rest = restTransforms.get(joint);
    if (!rest) return;
    tmpQuat.setFromEuler(tmpEuler.set(rx, ry, rz, 'XYZ'));
    joint.quaternion.copy(tmpQuat).multiply(rest.q);
  };

  clone.traverse((node) => {
    const m = node as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
      if (opts.envMap) {
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((mat) => {
          if ((mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            (mat as THREE.MeshStandardMaterial).envMap = opts.envMap!;
          }
        });
      }
    }
  });

  const outerGroup = new THREE.Group();
  clone.scale.setScalar(HIGHBOT_SCALE);
  clone.position.y = HIGHBOT_Y_OFFSET;
  outerGroup.add(clone);
  outerGroup.userData = { type: 'HIGHBOT' };

  let waveStart = -1;
  let lastTime = 0;
  let prevTime = -1;
  let mood: 'idle' | 'thinking' | 'talking' | 'pointing' = 'idle';
  let walkAmt = 0;
  let walkPhase = 0;
  const moodWeights = { thinking: 0, talking: 0, pointing: 0 };

  return {
    group: outerGroup,
    update: (t: number) => {
      const dt = prevTime < 0 ? 0 : Math.min(0.1, Math.max(0, t - prevTime));
      prevTime = t;
      lastTime = t;
      const lerpF = Math.min(1, dt * 5);
      moodWeights.thinking += ((mood === 'thinking' ? 1 : 0) - moodWeights.thinking) * lerpF;
      moodWeights.talking += ((mood === 'talking' ? 1 : 0) - moodWeights.talking) * lerpF;
      moodWeights.pointing += ((mood === 'pointing' ? 1 : 0) - moodWeights.pointing) * lerpF;

      const { thinking: th, talking: tk, pointing: pt } = moodWeights;
      const bodyJoint = jointsMap.body;
      const sinWalk = Math.sin(walkPhase);
      if (bodyJoint) {
        const rest = restTransforms.get(bodyJoint)!;
        bodyJoint.position.y =
          rest.p.y +
          (Math.sin(t * 2.1) * 0.012 + tk * Math.sin(t * 5.2) * 0.008) * (1 - walkAmt) +
          walkAmt * (Math.abs(Math.cos(walkPhase)) - 0.6) * 0.035;
      }

      const idleArm = Math.sin(t * 1.5) * 0.1;
      applyJointRot(
        jointsMap['shoulder left'],
        (idleArm * (1 - tk) + tk * (-0.55 - Math.sin(t * 3.4) * 0.28)) * (1 - walkAmt) -
          walkAmt * sinWalk * WALK_ARM,
        0,
        0.05 + Math.sin(t * 1.1) * 0.03 + tk * 0.18
      );

      const waveElapsed = waveStart < 0 ? -1 : t - waveStart;
      if (waveElapsed >= 0 && waveElapsed < 2.2) {
        const env =
          Math.min(1, waveElapsed / 0.35) * Math.min(1, (2.2 - waveElapsed) / 0.4);
        applyJointRot(
          jointsMap['shoulder right'],
          -0.75 * env,
          0,
          -0.05 - env * (1.55 + Math.sin(waveElapsed * 13) * 0.32)
        );
      } else {
        if (waveElapsed >= 2.2) waveStart = -1;
        const freeWeight = Math.max(0, 1 - pt - th);
        applyJointRot(
          jointsMap['shoulder right'],
          -idleArm * freeWeight * (1 - walkAmt) +
            walkAmt * sinWalk * WALK_ARM * freeWeight +
            pt * -1.4 +
            th * -1.05,
          0,
          (-0.05 - Math.sin(t * 1.1) * 0.03) * freeWeight +
            pt * (-0.42 + Math.sin(t * 2) * 0.03) +
            th * 0.32
        );
      }

      applyJointRot(
        jointsMap['hip joint left'],
        Math.sin(t * 1.5 + Math.PI) * 0.04 * (1 - walkAmt) + walkAmt * sinWalk * WALK_LEG,
        0,
        0
      );
      applyJointRot(
        jointsMap['hip joint right'],
        Math.sin(t * 1.5) * 0.04 * (1 - walkAmt) - walkAmt * sinWalk * WALK_LEG,
        0,
        0
      );

      const neckFree = Math.max(0, 1 - pt - th * 0.6);
      applyJointRot(
        jointsMap.neck,
        Math.sin(t * 0.9) * 0.06 * (1 - th) - th * 0.16 + tk * Math.sin(t * 7) * 0.05,
        Math.sin(t * 0.6) * 0.32 * neckFree * (1 - walkAmt) - pt * 0.38 + walkAmt * sinWalk * 0.06,
        Math.sin(t * 0.75) * 0.06 + th * 0.2
      );

      accessories.update(t);
      groupMats.iris.emissiveIntensity =
        IRIS_EMISSIVE +
        Math.sin(t * 1.6) * 0.08 +
        th * Math.sin(t * 3) * 0.14 +
        tk * Math.sin(t * 11) * 0.06;

      if (backRelicGroup) {
        backRelicGroup.rotation.z = t * 0.6;
      }
      if (antennaRelicGroup) {
        antennaRelicGroup.rotation.z = Math.sin(t * 1.3) * 0.12;
      }
      if (orbitRelicGroup && orbitRelicGroup.children[0]) {
        const orbiter = orbitRelicGroup.children[0];
        const angle = t * 0.8 + 0.24;
        orbiter.position.set(
          Math.cos(angle) * 0.98,
          Math.sin(t * 1.7) * 0.05,
          Math.sin(angle) * 0.98
        );
        orbiter.rotation.y = -angle + Math.PI / 2;
      }
    },
    ready: Promise.resolve(),
    wave: () => {
      waveStart = lastTime;
    },
    setMood: (m) => {
      mood = m;
    },
    setWalk: (amt, phase) => {
      walkAmt = Math.min(1, Math.max(0, amt));
      walkPhase = phase;
    },
    dispose: () => {
      outerGroup.remove(clone);
      disposables.forEach((d) => d.dispose());
    }
  };
}

// ==========================================
// ATTACH HIGH WRENCH IN HAND (`highWrench.ts`)
// ==========================================

let cachedWrenchScene: Promise<THREE.Group | null> | null = null;

function loadHighWrenchScene(): Promise<THREE.Group | null> {
  if (!cachedWrenchScene) {
    cachedWrenchScene = new Promise<THREE.Group | null>((resolve) => {
      const draco = new DRACOLoader();
      draco.setDecoderPath('/draco/');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      loader.load(
        '/sgx/models/high-wrench.glb',
        (gltf) => {
          draco.dispose();
          resolve(gltf.scene);
        },
        undefined,
        () => {
          draco.dispose();
          resolve(null);
        }
      );
    }).catch(() => null);
  }
  return cachedWrenchScene;
}

function findHandNode(root: THREE.Object3D, side: 'left' | 'right'): THREE.Object3D | null {
  let found: THREE.Object3D | null = null;
  root.traverse((node) => {
    if (found || !/^hand/i.test(node.name)) return;
    let cur = node.parent;
    while (cur) {
      if (new RegExp(`shoulder[ _]${side}`, 'i').test(cur.name)) {
        found = node;
        return;
      }
      cur = cur.parent;
    }
  });
  return found;
}

export async function attachHighWrenchToBot(
  botGroup: THREE.Object3D,
  targetLength = 0.8,
  side: 'left' | 'right' = 'left'
): Promise<(() => void) | null> {
  const hand = findHandNode(botGroup, side);
  const wrenchTemplate = await loadHighWrenchScene();
  if (!hand || !wrenchTemplate) return null;

  const clone = wrenchTemplate.clone(true);
  const mats: THREE.Material[] = [];
  clone.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && m.material) {
      m.material = (m.material as THREE.Material).clone();
      mats.push(m.material);
      m.castShadow = true;
    }
  });

  const rawSize = new THREE.Box3().setFromObject(clone).getSize(new THREE.Vector3());
  const longAxis =
    rawSize.x >= rawSize.y && rawSize.x >= rawSize.z
      ? new THREE.Vector3(1, 0, 0)
      : rawSize.y >= rawSize.z
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(0, 0, 1);

  const aligned = new THREE.Group();
  aligned.quaternion.setFromUnitVectors(longAxis, new THREE.Vector3(0, -1, 0));
  aligned.add(clone);

  const box = new THREE.Box3().setFromObject(aligned);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  botGroup.updateMatrixWorld(true);
  const scale = targetLength / Math.max(size.y, 0.001);
  const grip = new THREE.Group();
  grip.add(aligned);
  grip.position.set(-center.x, -(box.min.y + size.y * 0.22), -center.z);

  const holder = new THREE.Group();
  holder.add(grip);

  const worldMat = new THREE.Matrix4().compose(
    hand.getWorldPosition(new THREE.Vector3()),
    botGroup
      .getWorldQuaternion(new THREE.Quaternion())
      .multiply(
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler(Math.PI / 2 - 0.15, side === 'left' ? -0.12 : 0.12, 0)
        )
      ),
    new THREE.Vector3(scale, scale, scale)
  );

  holder.matrixAutoUpdate = false;
  holder.matrix.copy(hand.matrixWorld).invert().multiply(worldMat);
  hand.add(holder);

  return () => {
    hand.remove(holder);
    mats.forEach((m) => m.dispose());
  };
}
