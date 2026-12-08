import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  QrCode,
  Radio,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { PILLAR_ORDER, SGX_PILLARS } from '../data/sgxCatalog';
import type { HuntRelic, PillarKey } from '../types/sgx';

interface SgxOrbitalCore3DProps {
  relics: HuntRelic[];
  unlockedIds: Set<string>;
  activePillar: PillarKey;
  onSelectPillar: (pillar: PillarKey) => void;
  onOpenRelicAr: (relic: HuntRelic) => void;
  onOpenScanner: () => void;
  onClaimStarter: () => void;
  hasStarterUnlocked: boolean;
  guildEggFound: boolean;
  onTriggerGuildEgg: (x: number, y: number) => void;
  overdriveActive?: boolean;
  onPulse?: () => void;
  liteMode: boolean;
}

// Reusable module-scope math objects (Zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _colorTarget = new THREE.Color();

// Shared Draco/Meshopt GLTFLoader helper
function createOfficialGltfLoader(): { loader: GLTFLoader; draco: DRACOLoader } {
  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);
  return { loader, draco };
}

// Official Spatialgineers "Guild Hall" pillar sculpture finish (sgx-pilares MCP spec)
function applyGuildHallFinish(root: THREE.Object3D, hexColor: string): void {
  const pillarColor = new THREE.Color(hexColor);
  const darkMetal = new THREE.Color('#141c28').lerp(pillarColor, 0.12);
  const edgeColor = pillarColor.clone().multiplyScalar(1.6);

  const hallMat = new THREE.MeshStandardMaterial({
    color: darkMetal,
    metalness: 0.92,
    roughness: 0.28,
    emissive: pillarColor,
    emissiveIntensity: 0.32
  });

  const edgeMat = new THREE.LineBasicMaterial({
    color: edgeColor,
    transparent: true,
    opacity: 0.85
  });

  const meshes: THREE.Mesh[] = [];
  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      meshes.push(child as THREE.Mesh);
    }
  });

  for (const mesh of meshes) {
    mesh.material = hallMat;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (mesh.geometry) {
      const edges = new THREE.EdgesGeometry(mesh.geometry, 30);
      const line = new THREE.LineSegments(edges, edgeMat);
      line.renderOrder = 2;
      mesh.add(line);
    }
  }
}

// Custom GLSL Shader Floor with engineering grid, radial pulse & up to 4 dynamic ripples (sgx-shaders MCP)
const FLOOR_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FLOOR_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOverdrive;
  uniform vec4 uRipples[4];
  varying vec3 vWorldPos;

  void main() {
    vec2 p = vWorldPos.xz;
    float dist = length(p);
    float fade = 1.0 - smoothstep(4.5, 11.4, dist);

    // Fine engineering grid (1m cells)
    vec2 grid = abs(fract(p - 0.5) - 0.5) / max(fwidth(p), vec2(0.001));
    float line = 1.0 - min(min(grid.x, grid.y), 1.0);

    // Concentric orbital rings
    float ring1 = smoothstep(0.055, 0.0, abs(dist - 2.2));
    float ring2 = smoothstep(0.065, 0.0, abs(dist - 4.8));
    float ring3 = smoothstep(0.05, 0.0, abs(dist - 7.4));
    float ring4 = smoothstep(0.055, 0.0, abs(dist - 9.6));

    // Slow ambient radial wave
    float wave = smoothstep(0.45, 0.0, abs(fract(dist * 0.14 - uTime * 0.18) - 0.5)) * 0.35;

    // 4 interactive ripples (docking / XP / pulse)
    float rippleGlow = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 rp = uRipples[i];
      float age = uTime - rp.z;
      if (rp.w > 0.0 && age >= 0.0 && age < 2.2) {
        float rd = length(p - rp.xy);
        float radius = age * 5.2;
        float ring = smoothstep(0.55, 0.0, abs(rd - radius));
        float env = (1.0 - age / 2.2);
        rippleGlow += ring * env * env * rp.w;
      }
    }

    vec3 baseCol = vec3(0.025, 0.042, 0.075);
    vec3 gridCol = mix(vec3(0.196, 0.322, 0.482), uColorA, 0.42 + uOverdrive * 0.35);
    vec3 col = baseCol;
    col += gridCol * line * (0.28 + wave * 0.45);
    col += mix(uColorA, uColorB, 0.35) * (ring1 * 0.4 + ring3 * 0.35 + ring4 * 0.45);
    col += uColorB * ring2 * (0.72 + uOverdrive * 0.35);
    col += mix(uColorA, uColorB, 0.5) * rippleGlow * 1.15;

    float alpha = clamp(fade * (0.68 + line * 0.25 + ring2 * 0.3 + rippleGlow * 0.6), 0.0, 0.96);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Fresnel Plasma Shell around Central SGX Icon
const CORE_SHELL_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CORE_SHELL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOverdrive;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    float fresnel = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0), 2.4);
    float bands = 0.5 + 0.5 * sin(vLocalPos.y * 12.0 - uTime * (2.6 + uOverdrive * 3.0) + vLocalPos.x * 4.0);
    float alpha = fresnel * (0.38 + bands * 0.36 + uOverdrive * 0.2);
    vec3 col = mix(uColorA, uColorB, fresnel * 0.65 + bands * 0.35);
    gl_FragColor = vec4(col * (1.1 + uOverdrive * 0.45), clamp(alpha, 0.0, 0.85));
  }
`;

// Flowing Dashed Energy Beam from Core to Pillar
const BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uActive;
  varying vec2 vUv;

  void main() {
    float dash = smoothstep(0.25, 0.75, fract(vUv.y * 5.0 - uTime * (1.2 + uActive * 1.4)));
    float edgeFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
    float core = 1.0 - abs(vUv.x - 0.5) * 2.0;
    float alpha = (0.18 + dash * 0.65) * edgeFade * pow(max(core, 0.0), 1.3) * (0.45 + uActive * 0.55);
    gl_FragColor = vec4(uColor * (1.0 + uActive * 0.6), alpha);
  }
`;

// Volumetric Pillar Light Shaft
const SHAFT_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SHAFT_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uActive;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float vertical = pow(1.0 - vUv.y, 1.8) * smoothstep(0.0, 0.1, vUv.y);
    float rim = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.8);
    float shimmer = 0.78 + 0.22 * sin(vUv.x * 18.8495 + uTime * 1.6);
    float alpha = vertical * rim * shimmer * (0.11 + uActive * 0.22);
    gl_FragColor = vec4(uColor * (1.05 + uActive * 0.45), alpha);
  }
`;

export function SgxOrbitalCore3D({
  relics,
  unlockedIds,
  activePillar,
  onSelectPillar,
  onOpenRelicAr,
  onOpenScanner,
  onClaimStarter,
  hasStarterUnlocked,
  guildEggFound,
  onTriggerGuildEgg,
  overdriveActive = false,
  onPulse,
  liteMode
}: SgxOrbitalCore3DProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [dockedPillar, setDockedPillar] = useState<PillarKey | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const callbacksRef = useRef({
    onSelectPillar,
    onTriggerGuildEgg,
    setDockedPillar,
    setDockCollapsed
  });
  callbacksRef.current = {
    onSelectPillar,
    onTriggerGuildEgg,
    setDockedPillar,
    setDockCollapsed
  };

  const dockedPillarRef = useRef<PillarKey | null>(dockedPillar);
  dockedPillarRef.current = dockedPillar;

  const activePillarRef = useRef<PillarKey>(activePillar);
  activePillarRef.current = activePillar;

  const overdriveRef = useRef<boolean>(overdriveActive);
  overdriveRef.current = overdriveActive;

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#05080F');
    scene.fog = new THREE.FogExp2('#05080F', 0.032);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 140);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shouldFlythrough = !liteMode && !prefersReduced && !isSoftwareGl;

    if (shouldFlythrough) {
      camera.position.set(0, 14.5, 27);
    } else {
      camera.position.set(0, 6.2, 13.5);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance'
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Mandatory RoomEnvironment reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Balanced Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x88ccff, 0x0b101d, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff2cc, 2.3);
    keyLight.position.set(7, 12, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x00ddff, 1.5);
    rimLight.position.set(-8, 6, -9);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 4.2;
    controls.maxDistance = 26;
    controls.target.set(0, 0.9, 0);

    let userInteracting = false;
    let flythroughElapsed = shouldFlythrough ? 0 : 99;
    const FLYTHROUGH_DUR = 2.4;

    controls.addEventListener('start', () => {
      userInteracting = true;
      flythroughElapsed = 99;
    });

    // Ripple ring buffer (4 slots) for Floor Shader
    const ripples: THREE.Vector4[] = [
      new THREE.Vector4(0, 0, -10, 0),
      new THREE.Vector4(0, 0, -10, 0),
      new THREE.Vector4(0, 0, -10, 0),
      new THREE.Vector4(0, 0, -10, 0)
    ];
    let rippleIdx = 0;
    let shaderClockTime = 0;

    const pushRipple = (x: number, z: number, strength = 1.0) => {
      ripples[rippleIdx % 4].set(x, z, shaderClockTime, strength);
      rippleIdx++;
    };

    // Engineering Floor with GLSL Shader (sgx-shaders)
    const floorUniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color('#00DDFF') },
      uColorB: { value: new THREE.Color('#FDCC0D') },
      uOverdrive: { value: 0 },
      uRipples: { value: ripples }
    };

    const floorGeo = new THREE.PlaneGeometry(24, 24);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.ShaderMaterial({
      uniforms: floorUniforms,
      vertexShader: FLOOR_VERT,
      fragmentShader: FLOOR_FRAG,
      transparent: true,
      depthWrite: false
    });
    const shaderFloor = new THREE.Mesh(floorGeo, floorMat);
    shaderFloor.position.y = 0.02;
    scene.add(shaderFloor);

    // Subtle dark metallic slab under the shader floor so shadows ground cleanly
    const baseSlab = new THREE.Mesh(
      new THREE.CylinderGeometry(11.2, 11.6, 0.2, 48),
      new THREE.MeshStandardMaterial({ color: 0x070b14, metalness: 0.8, roughness: 0.4 })
    );
    baseSlab.position.y = -0.11;
    baseSlab.receiveShadow = true;
    scene.add(baseSlab);

    // Central SGX Core Pedestal + Official sgx-icon.glb + Fresnel Plasma Shell
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const corePedestal = new THREE.Group();
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.78, 0.46, 6),
      new THREE.MeshStandardMaterial({ color: 0x162030, metalness: 0.88, roughness: 0.26 })
    );
    pedBase.position.y = 0.23;
    pedBase.receiveShadow = true;
    corePedestal.add(pedBase);

    const pedCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.36, 0.2, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfdcc0d,
        emissive: 0xfdcc0d,
        emissiveIntensity: 0.35,
        metalness: 0.92,
        roughness: 0.18
      })
    );
    pedCrown.position.y = 0.54;
    corePedestal.add(pedCrown);

    const coreFallback = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfdcc0d,
        emissive: 0xfdcc0d,
        emissiveIntensity: 0.25,
        metalness: 0.9,
        roughness: 0.15,
        wireframe: true
      })
    );
    coreFallback.position.y = 1.7;
    corePedestal.add(coreFallback);
    coreGroup.add(corePedestal);

    // Fresnel Plasma Energy Shell around SGX Core (sgx-shaders)
    const coreShellUniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color('#00DDFF') },
      uColorB: { value: new THREE.Color('#FDCC0D') },
      uOverdrive: { value: 0 }
    };
    const coreShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.18, 2),
      new THREE.ShaderMaterial({
        uniforms: coreShellUniforms,
        vertexShader: CORE_SHELL_VERT,
        fragmentShader: CORE_SHELL_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    coreShell.position.y = 1.7;
    coreShell.visible = !liteMode;
    coreGroup.add(coreShell);

    const { loader: gltfLoader, draco } = createOfficialGltfLoader();

    gltfLoader.load(
      '/sgx/models/sgx-icon.glb',
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        model.position.sub(center);
        model.scale.setScalar(1.75 / maxDim);
        applyGuildHallFinish(model, '#FDCC0D');
        const wrapper = new THREE.Group();
        wrapper.position.y = 1.7;
        wrapper.add(model);
        coreFallback.visible = false;
        coreGroup.add(wrapper);
      },
      undefined,
      () => {
        // Fallback stays active
      }
    );

    // 6 Orbiting Pillar Stations with Guild Hall Finish + Energy Beams + Volumetric Shafts
    const orbitalRig = new THREE.Group();
    scene.add(orbitalRig);

    const clickableProxies: THREE.Object3D[] = [];
    const pillarNodes = new Map<PillarKey, THREE.Group>();
    const beamUniformsMap = new Map<PillarKey, { uTime: { value: number }; uColor: { value: THREE.Color }; uActive: { value: number } }>();
    const shaftUniformsMap = new Map<PillarKey, { uTime: { value: number }; uColor: { value: THREE.Color }; uActive: { value: number } }>();
    const orbitRadius = 4.8;

    PILLAR_ORDER.forEach((key, idx) => {
      const meta = SGX_PILLARS[key];
      const angle = (idx * Math.PI * 2) / 6;
      const px = Math.cos(angle) * orbitRadius;
      const pz = Math.sin(angle) * orbitRadius;

      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(px, 0, pz);
      orbitalRig.add(nodeGroup);
      pillarNodes.set(key, nodeGroup);

      const accentColor = new THREE.Color(meta.color);

      // Part 1: Hexagonal Base Plinth
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.86, 1.04, 0.34, 6),
        new THREE.MeshStandardMaterial({ color: 0x141c2b, metalness: 0.88, roughness: 0.28 })
      );
      plinth.position.y = 0.17;
      plinth.receiveShadow = true;
      nodeGroup.add(plinth);

      // Part 2: Glowing Pillar Collar Ring
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.78, 0.14, 6),
        new THREE.MeshStandardMaterial({
          color: accentColor,
          emissive: accentColor,
          emissiveIntensity: 0.52,
          metalness: 0.72,
          roughness: 0.2
        })
      );
      collar.position.y = 0.4;
      nodeGroup.add(collar);

      // Part 3: Volumetric Light Shaft Shader (sgx-shaders)
      const shaftUniforms = {
        uTime: { value: 0 },
        uColor: { value: accentColor.clone() },
        uActive: { value: 0 }
      };
      shaftUniformsMap.set(key, shaftUniforms);
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.74, 3.2, 16, 1, true),
        new THREE.ShaderMaterial({
          uniforms: shaftUniforms,
          vertexShader: SHAFT_VERT,
          fragmentShader: SHAFT_FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending
        })
      );
      shaft.position.y = 2.02;
      shaft.visible = !liteMode;
      nodeGroup.add(shaft);

      // Part 4: Flowing Dashed Energy Beam connecting Core to Pillar
      const beamLength = orbitRadius - 1.5;
      const beamUniforms = {
        uTime: { value: 0 },
        uColor: { value: accentColor.clone() },
        uActive: { value: 0 }
      };
      beamUniformsMap.set(key, beamUniforms);
      const beamGeo = new THREE.PlaneGeometry(0.24, beamLength);
      beamGeo.rotateX(-Math.PI / 2);
      const beam = new THREE.Mesh(
        beamGeo,
        new THREE.ShaderMaterial({
          uniforms: beamUniforms,
          vertexShader: BEAM_VERT,
          fragmentShader: BEAM_FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending
        })
      );
      beam.position.set(-px * 0.48, 0.1, -pz * 0.48);
      beam.lookAt(0, 0.1, 0);
      nodeGroup.add(beam);

      // Fallback crystal while GLB streams in
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.5, 0),
        new THREE.MeshStandardMaterial({
          color: accentColor,
          emissive: accentColor,
          emissiveIntensity: 0.3,
          metalness: 0.9,
          roughness: 0.2
        })
      );
      crystal.position.y = 1.35;
      nodeGroup.add(crystal);

      // Load official Draco-compressed Pillar GLB with Guild Hall Finish
      gltfLoader.load(
        meta.modelUrl,
        (gltf) => {
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          model.position.sub(center);
          model.scale.setScalar(1.38 / maxDim);
          applyGuildHallFinish(model, meta.color);
          const holder = new THREE.Group();
          holder.name = 'emblemHolder';
          holder.position.y = 1.35;
          holder.add(model);
          crystal.visible = false;
          nodeGroup.add(holder);
        },
        undefined,
        () => {
          // Crystal fallback stays active
        }
      );

      // Invisible Raycast Proxy on Layer 1
      const proxy = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.15, 2.6, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      proxy.position.y = 1.3;
      proxy.layers.set(1);
      proxy.userData = { type: 'pillar', pillarKey: key };
      nodeGroup.add(proxy);
      clickableProxies.push(proxy);
    });

    // High-Orbit SGX Guild Satellite Easter Egg (Sgxgs 1.glb)
    const guildSatellite = new THREE.Group();
    guildSatellite.position.set(6.8, 3.6, 0);
    scene.add(guildSatellite);

    const satCore = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.1, 12, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfdcc0d,
        emissive: 0xfdcc0d,
        emissiveIntensity: 0.6,
        metalness: 0.95,
        roughness: 0.15
      })
    );
    guildSatellite.add(satCore);

    gltfLoader.load(
      '/sgx/models/sgxgs-guild.glb',
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        model.position.sub(center);
        model.scale.setScalar(1.2 / maxDim);
        applyGuildHallFinish(model, '#FDCC0D');
        satCore.visible = false;
        guildSatellite.add(model);
      },
      undefined,
      () => {
        // Torus fallback
      }
    );

    const guildProxy = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    guildProxy.layers.set(1);
    guildProxy.userData = { type: 'guild_egg' };
    guildSatellite.add(guildProxy);
    clickableProxies.push(guildProxy);

    // InstancedMesh Perimeter Telemetry Beacons (36 beacons)
    const beaconCount = 36;
    const beaconGeo = new THREE.BoxGeometry(0.12, 0.36, 0.12);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x00ddff,
      emissive: 0x00ddff,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2
    });
    const beaconInstanced = new THREE.InstancedMesh(beaconGeo, beaconMat, beaconCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < beaconCount; i++) {
      const a = (i * Math.PI * 2) / beaconCount;
      dummy.position.set(Math.cos(a) * 9.6, 0.18, Math.sin(a) * 9.6);
      dummy.rotation.y = -a;
      dummy.updateMatrix();
      beaconInstanced.setMatrixAt(i, dummy.matrix);
    }
    beaconInstanced.instanceMatrix.needsUpdate = true;
    beaconInstanced.computeBoundingSphere();
    scene.add(beaconInstanced);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Listen to global SGX XP & Pulse events to fire floor ripples!
    const onExternalRipple = () => {
      pushRipple(0, 0, 1.35);
    };
    window.addEventListener('sgx:xp_sparks', onExternalRipple);
    window.addEventListener('sgx:pulse', onExternalRipple);

    // Layer 1 Raycasting
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      flythroughElapsed = 99;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableProxies, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData as { type?: string; pillarKey?: PillarKey };
        if (data.type === 'pillar' && data.pillarKey) {
          userInteracting = false;
          const node = pillarNodes.get(data.pillarKey);
          if (node) {
            node.getWorldPosition(_vec3);
            pushRipple(_vec3.x, _vec3.z, 1.2);
          }
          callbacksRef.current.setDockedPillar(data.pillarKey);
          callbacksRef.current.onSelectPillar(data.pillarKey);
          callbacksRef.current.setDockCollapsed(false);
        } else if (data.type === 'guild_egg') {
          pushRipple(0, 0, 1.5);
          callbacksRef.current.onTriggerGuildEgg(e.clientX, e.clientY);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Animation loop with software-WebGL pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let guildAngle = 0;
    let lastDocked: PillarKey | null = null;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const dt = Math.min(clock.getDelta(), 0.1);
      shaderClockTime += dt;
      const animateMotion = !liteMode && !prefersReduced;
      const docked = dockedPillarRef.current;
      const focusedKey = docked || activePillarRef.current;
      const isOverdrive = overdriveRef.current;

      if (docked !== lastDocked) {
        lastDocked = docked;
        if (docked) {
          const node = pillarNodes.get(docked);
          if (node) {
            node.getWorldPosition(_vec3);
            pushRipple(_vec3.x, _vec3.z, 1.15);
          }
        }
      }

      // Smooth shader color sync with active/docked pillar
      _colorTarget.set(SGX_PILLARS[focusedKey].color);
      floorUniforms.uTime.value = shaderClockTime;
      floorUniforms.uColorA.value.lerp(_colorTarget, Math.min(1, dt * 4));
      floorUniforms.uOverdrive.value = THREE.MathUtils.damp(
        floorUniforms.uOverdrive.value,
        isOverdrive ? 1 : 0,
        5,
        dt
      );

      coreShellUniforms.uTime.value = shaderClockTime;
      coreShellUniforms.uColorA.value.copy(floorUniforms.uColorA.value);
      coreShellUniforms.uOverdrive.value = floorUniforms.uOverdrive.value;

      beamUniformsMap.forEach((u, key) => {
        u.uTime.value = shaderClockTime;
        const target = key === focusedKey ? 1 : 0;
        u.uActive.value = THREE.MathUtils.damp(u.uActive.value, target, 6, dt);
      });

      shaftUniformsMap.forEach((u, key) => {
        u.uTime.value = shaderClockTime;
        const target = key === focusedKey ? 1 : 0;
        u.uActive.value = THREE.MathUtils.damp(u.uActive.value, target, 6, dt);
      });

      if (animateMotion) {
        const speedMult = isOverdrive ? 1.85 : 1;
        coreGroup.rotation.y += dt * 0.45 * speedMult;
        if (!docked) {
          orbitalRig.rotation.y += dt * 0.14 * speedMult;
        }
        guildAngle += dt * 0.38 * speedMult;
        guildSatellite.position.set(
          Math.cos(guildAngle) * 7.4,
          3.4 + Math.sin(guildAngle * 2) * 0.35,
          Math.sin(guildAngle) * 7.4
        );
        guildSatellite.rotation.y += dt * 1.1;

        pillarNodes.forEach((node) => {
          const holder = node.getObjectByName('emblemHolder');
          if (holder) {
            holder.rotation.y += dt * 0.85;
            holder.position.y = 1.35 + Math.sin(shaderClockTime * 2.2) * 0.08;
          }
        });
      }

      // Intro Flythrough or Smooth Damped Camera Focus
      if (flythroughElapsed < FLYTHROUGH_DUR) {
        flythroughElapsed += dt;
        const t = Math.min(1, flythroughElapsed / FLYTHROUGH_DUR);
        const ease = 1 - Math.pow(1 - t, 3);
        camera.position.set(
          THREE.MathUtils.lerp(0, 0, ease),
          THREE.MathUtils.lerp(14.5, 6.2, ease),
          THREE.MathUtils.lerp(27, 13.5, ease)
        );
        controls.target.set(0, 0.9, 0);
      } else if (!userInteracting) {
        if (docked) {
          const node = pillarNodes.get(docked);
          if (node) {
            node.getWorldPosition(_vec3);
            _targetLookAt.set(_vec3.x, 1.2, _vec3.z);
            const len = Math.hypot(_vec3.x, _vec3.z) || 1;
            _targetCamPos.set(
              _vec3.x + (_vec3.x / len) * 3.85,
              2.85,
              _vec3.z + (_vec3.z / len) * 3.85
            );
          }
        } else {
          _targetLookAt.set(0, 0.9, 0);
          _targetCamPos.set(0, 6.2, 13.5);
        }

        const alpha = 1 - Math.exp(-4.5 * dt);
        camera.position.lerp(_targetCamPos, alpha);
        controls.target.lerp(_targetLookAt, alpha);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      if (w < 10 || h < 10) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (resizeObserver) resizeObserver.observe(container);
    handleResize();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      window.removeEventListener('sgx:xp_sparks', onExternalRipple);
      window.removeEventListener('sgx:pulse', onExternalRipple);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      draco.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, [liteMode]);

  const selectedMeta = SGX_PILLARS[dockedPillar || activePillar];
  const pillarRelics = relics.filter((r) => r.pillar === (dockedPillar || activePillar));

  return (
    <section className="relative w-full h-full flex-1 min-h-0 border border-[var(--panel-line)] bg-[#05080F] overflow-hidden sgx-visor">
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full z-0" />

        {contextLost && (
          <div className="absolute inset-0 z-20 bg-[#05080F]/95 flex flex-col items-center justify-center p-6 text-center gap-3">
            <p className="sgx-type-hud text-[#FDCC0D]">Contexto WebGL pausado</p>
            <p className="text-sm text-[var(--ink-muted)] max-w-md">
              Tu dispositivo liberó memoria gráfica. Los controles del dock inferior siguen activos
              para explorar las reliquias AR.
            </p>
          </div>
        )}

        {/* Minimal Top HUD Badge (Compact full-width bar on mobile, top-left badge on desktop) */}
        <div className="absolute top-2.5 left-2.5 right-2.5 sm:right-auto sm:top-4 sm:left-4 z-10 pointer-events-auto bg-[#0A0F1A]/95 border border-[var(--panel-line)] px-3 py-2 sm:px-3.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-2.5 h-2.5 inline-block shrink-0"
              style={{ backgroundColor: selectedMeta.color }}
            />
            <div className="min-w-0">
              <p className="sgx-type-hud text-[11px] sm:text-xs text-white truncate">
                {selectedMeta.index} · {selectedMeta.label}
                <span className="hidden sm:inline"> · {selectedMeta.guildRole}</span>
              </p>
              <p className="sgx-type-telemetry text-[10px] sm:text-[11px] truncate">
                {overdriveActive
                  ? 'OVERDRIVE ACTIVO · 2× XP'
                  : dockedPillar
                  ? 'ESTACIÓN ACOPLADA'
                  : 'ÓRBITA ACTIVA · TOCA UN PILAR'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {dockedPillar && (
              <button
                type="button"
                onClick={() => setDockedPillar(null)}
                className="min-h-[34px] px-2 py-1 border border-[#FDCC0D] text-[#FDCC0D] font-mono text-[11px] hover:bg-[#FDCC0D] hover:text-[#050505] transition-colors cursor-pointer inline-flex items-center gap-1"
                title="Volver a órbita general"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Órbita</span>
              </button>
            )}
            {onPulse && (
              <button
                type="button"
                onClick={onPulse}
                className="sm:hidden min-h-[34px] px-2 py-1 border border-[#00DDFF]/60 text-[#00DDFF] font-mono text-[11px] active:bg-[#00DDFF] active:text-[#050505] transition-colors cursor-pointer inline-flex items-center gap-1"
                title="Emitir Pulso SGX"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Pulso</span>
              </button>
            )}
          </div>
        </div>

        {/* Top-Right Compact Telemetry & Pulse Trigger (Desktop/Tablet) */}
        <div className="hidden sm:flex absolute top-4 right-4 z-10 pointer-events-auto bg-[#0A0F1A] border border-[var(--panel-line)] px-3 py-1.5 items-center gap-3">
          <span className="sgx-type-telemetry text-xs">
            SATÉLITE GUILD: {guildEggFound ? 'DESCUBIERTO (+50 XP)' : 'EN ÓRBITA ALTA'}
          </span>
          {onPulse && (
            <button
              type="button"
              onClick={onPulse}
              className="px-2 py-1 border border-[#00DDFF]/60 text-[#00DDFF] font-mono text-[11px] hover:bg-[#00DDFF] hover:text-[#050505] transition-colors cursor-pointer flex items-center gap-1"
              title="Emitir Pulso SGX (Tecla P)"
            >
              <Radio className="w-3 h-3" />
              <span>Pulso (P)</span>
            </button>
          )}
        </div>

        {/* Bottom Control Dock: Mobile SgxCoreDrawer + Always-Reachable Pillar Rail / Desktop Collapsible Dock */}
        <div className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-10 sm:w-[min(940px,94%)] pointer-events-auto flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="bg-[#0A0F1A] border border-b-0 border-[var(--panel-line)] px-3.5 py-1 text-[11px] sm:text-xs font-['Chakra_Petch'] uppercase tracking-wider text-[var(--ink-muted)] hover:text-[#FDCC0D] flex items-center gap-1.5 cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-[#FDCC0D]" />
                <span className="sm:hidden">Ver {selectedMeta.label} ({pillarRelics.length} AR)</span>
                <span className="hidden sm:inline">Mostrar Controles del Núcleo</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span className="sm:hidden">Ocultar Ficha</span>
                <span className="hidden sm:inline">Modo Zen 3D</span>
              </>
            )}
          </button>

          <div className="w-full bg-[#0A0F1A]/95 border border-[var(--panel-line)] p-2 sm:p-3.5 flex flex-col gap-2 sm:gap-3">
            {/* Mobile SgxCoreDrawer Sheet (shows above pillar rail when expanded) */}
            {!dockCollapsed && (
              <div className="sm:hidden flex flex-col gap-2.5 pb-2 border-b border-[#263248]">
                <p className="text-xs text-[#d0d8e8] leading-snug line-clamp-2">
                  {selectedMeta.description}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {!hasStarterUnlocked && (
                    <button
                      type="button"
                      onClick={onClaimStarter}
                      className="sgx-btn sgx-btn--primary sgx-btn--sm flex-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Reclamar SGX001</span>
                    </button>
                  )}
                  {pillarRelics.map((relic) => {
                    const isUnlocked = unlockedIds.has(relic.id);
                    return isUnlocked ? (
                      <button
                        key={relic.id}
                        type="button"
                        onClick={() => onOpenRelicAr(relic)}
                        className="sgx-btn sgx-btn--primary sgx-btn--sm flex-1"
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{relic.title} (AR)</span>
                      </button>
                    ) : (
                      <button
                        key={relic.id}
                        type="button"
                        onClick={onOpenScanner}
                        className="sgx-btn sgx-btn--subtle sgx-btn--sm flex-1"
                      >
                        <QrCode className="w-3.5 h-3.5 shrink-0" />
                        <span>Desbloquear {relic.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mobile Always-Reachable Single-Row Swipeable 6-Pillar Thumb Rail */}
            <div className="sm:hidden flex items-stretch gap-1.5 overflow-x-auto no-scrollbar">
              {PILLAR_ORDER.map((key) => {
                const meta = SGX_PILLARS[key];
                const isSelected = (dockedPillar || activePillar) === key;
                const unlockedInPillar = relics.filter(
                  (r) => r.pillar === key && unlockedIds.has(r.id)
                ).length;
                const totalInPillar = relics.filter((r) => r.pillar === key).length;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setDockedPillar(key);
                      onSelectPillar(key);
                      setDockCollapsed(false);
                    }}
                    className={`shrink-0 min-h-[42px] min-w-[92px] px-2.5 py-1.5 border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                        : 'bg-[#121826] text-white border-[var(--panel-line)]'
                    }`}
                  >
                    <span className="font-['Chakra_Petch'] text-[11px] uppercase tracking-wider whitespace-nowrap">
                      {meta.index}. {meta.label.replace('SGX.', '')}
                    </span>
                    <span
                      className={`font-mono text-[10px] ${
                        isSelected ? 'text-[#050505]' : 'text-[#00DDFF]'
                      }`}
                    >
                      {unlockedInPillar}/{totalInPillar} AR
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Desktop Full Collapsible 6-Pillar + Quick Relics Dock */}
            {!dockCollapsed && (
              <div className="hidden sm:flex flex-col gap-3">
                <div className="grid grid-cols-6 gap-1.5">
                  {PILLAR_ORDER.map((key) => {
                    const meta = SGX_PILLARS[key];
                    const isSelected = (dockedPillar || activePillar) === key;
                    const unlockedInPillar = relics.filter(
                      (r) => r.pillar === key && unlockedIds.has(r.id)
                    ).length;
                    const totalInPillar = relics.filter((r) => r.pillar === key).length;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setDockedPillar(key);
                          onSelectPillar(key);
                        }}
                        className={`min-h-[42px] px-2.5 py-1.5 border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                            : 'bg-[#121826] text-white border-[var(--panel-line)] hover:border-[#FDCC0D]'
                        }`}
                      >
                        <span className="font-['Chakra_Petch'] text-[11px] uppercase tracking-wider truncate">
                          {meta.index}. {meta.label.replace('SGX.', '')}
                        </span>
                        <span
                          className={`font-mono text-[10px] ${
                            isSelected ? 'text-[#050505]' : 'text-[#00DDFF]'
                          }`}
                        >
                          {unlockedInPillar}/{totalInPillar} AR
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#263248]">
                  <p className="text-xs text-[#d0d8e8] truncate max-w-md">
                    {selectedMeta.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {!hasStarterUnlocked && (
                      <button
                        type="button"
                        onClick={onClaimStarter}
                        className="sgx-btn sgx-btn--primary sgx-btn--sm"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Reclamar SGX001</span>
                      </button>
                    )}

                    {pillarRelics.map((relic) => {
                      const isUnlocked = unlockedIds.has(relic.id);
                      return isUnlocked ? (
                        <button
                          key={relic.id}
                          type="button"
                          onClick={() => onOpenRelicAr(relic)}
                          className="sgx-btn sgx-btn--primary sgx-btn--sm"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{relic.title} (AR)</span>
                        </button>
                      ) : (
                        <button
                          key={relic.id}
                          type="button"
                          onClick={onOpenScanner}
                          className="sgx-btn sgx-btn--subtle sgx-btn--sm"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Desbloquear {relic.id}</span>
                        </button>
                      );
                    })}

                    {dockedPillar && (
                      <button
                        type="button"
                        onClick={() => setDockedPillar(null)}
                        className="sgx-btn sgx-btn--subtle sgx-btn--sm"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>Vista General</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
  );
}
