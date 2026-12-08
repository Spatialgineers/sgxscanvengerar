import * as THREE from 'three';
import type { PilotConfig } from '../types/sgx';
import { buildHighbot3D, emotePose, studioEnvironment } from './highbot3d';

const VIDEO_DURATION_SEC = 6;
const VIDEO_FPS = 30;

export function getSupportedVideoMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || null;
}

export function canRecordHoloStoryVideo(): boolean {
  return (
    Boolean(getSupportedVideoMime()) &&
    typeof HTMLCanvasElement !== 'undefined' &&
    'captureStream' in HTMLCanvasElement.prototype
  );
}

interface HighbotDancerStage {
  canvas: HTMLCanvasElement;
  draw: (elapsed: number) => void;
  dispose: () => void;
}

async function createDancingHighbotStage(config: PilotConfig): Promise<HighbotDancerStage> {
  const size = { w: 540, h: 720 };
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(1);
  renderer.setSize(size.w, size.h, false);
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const env = studioEnvironment(renderer);
  scene.environment = env;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 2.2));
  const dir = new THREE.DirectionalLight(0xffffff, 1.8);
  dir.position.set(2, 4, 5);
  scene.add(dir);

  const camera = new THREE.PerspectiveCamera(32, size.w / size.h, 0.1, 50);
  camera.position.set(0, 1.1, 5.2);
  camera.lookAt(0, 0.95, 0);

  const rig = new THREE.Group();
  scene.add(rig);

  const bot = await buildHighbot3D(config, { envMap: env });
  await bot.ready.catch(() => {});

  const box = new THREE.Box3().setFromObject(bot.group);
  const scale = 1.9 / Math.max(box.max.y - box.min.y, 0.01);
  bot.group.scale.setScalar(scale);
  bot.group.position.y = -box.min.y * scale;
  rig.add(bot.group);

  return {
    canvas: renderer.domElement,
    draw: (elapsed: number) => {
      const pose = emotePose('dance', elapsed % 4.1);
      rig.position.y = pose.y;
      rig.rotation.y = pose.ry;
      rig.scale.set(1, pose.sy, 1);
      bot.update(elapsed);
      renderer.render(scene, camera);
    },
    dispose: () => {
      bot.dispose();
      env.dispose();
      renderer.dispose();
    }
  };
}

export async function recordHoloCardStoryVideo(
  storyCanvas: HTMLCanvasElement,
  accentColor: string,
  pilotConfig?: PilotConfig
): Promise<{ blob: Blob; ext: 'mp4' | 'webm' }> {
  let dancer: HighbotDancerStage | null = null;
  if (pilotConfig) {
    try {
      dancer = await createDancingHighbotStage(pilotConfig);
    } catch {
      dancer = null;
    }
  }

  try {
    return await captureStoryStream(storyCanvas, accentColor, dancer);
  } finally {
    dancer?.dispose();
  }
}

function captureStoryStream(
  sourceCanvas: HTMLCanvasElement,
  accentColor: string,
  dancer: HighbotDancerStage | null
): Promise<{ blob: Blob; ext: 'mp4' | 'webm' }> {
  return new Promise((resolve, reject) => {
    const mime = getSupportedVideoMime();
    if (!mime) {
      reject(new Error('unsupported'));
      return;
    }

    const W = sourceCanvas.width;
    const H = sourceCanvas.height;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = W;
    outCanvas.height = H;
    const ctx = outCanvas.getContext('2d')!;

    const stream = outCanvas.captureStream(VIDEO_FPS);
    const recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 8_000_000
    });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data.size) chunks.push(ev.data);
    };
    recorder.onerror = () => reject(new Error('record'));
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      resolve({
        blob: new Blob(chunks, { type: mime.split(';')[0] }),
        ext: mime.startsWith('video/mp4') ? 'mp4' : 'webm'
      });
    };

    const drawFrame = (elapsed: number) => {
      const progress = Math.min(1, elapsed / VIDEO_DURATION_SEC);
      const zoom = 1.08 - 0.08 * (1 - Math.pow(1 - progress, 3));

      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(zoom, zoom);
      ctx.drawImage(sourceCanvas, -W / 2, -H / 2);
      ctx.restore();

      // Two diagonal light sweeps
      [0.18, 0.62].forEach((startP) => {
        const sweep = (progress - startP) / 0.26;
        if (sweep <= 0 || sweep >= 1) return;
        const cx = -W * 0.6 + sweep * W * 2.2;
        const grad = ctx.createLinearGradient(cx - 220, 0, cx + 220, 0);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.transform(1, 0, -0.35, 1, H * 0.175, 0);
        ctx.fillStyle = grad;
        ctx.fillRect(cx - 220, 0, 440, H);
        ctx.restore();
      });

      // Dancing 3D Highbot in bottom-right corner
      if (dancer && progress > 0.06) {
        dancer.draw(elapsed);
        const dw = W * 0.5;
        const dh = dw * (dancer.canvas.height / dancer.canvas.width);
        const enterAlpha = Math.min(1, (progress - 0.06) / 0.08);
        ctx.globalAlpha = enterAlpha;
        ctx.drawImage(
          dancer.canvas,
          W - dw - W * 0.02,
          H - dh - H * 0.02 + (1 - enterAlpha) * 120,
          dw,
          dh
        );
        ctx.globalAlpha = 1;
      }

      // Pulsing pillar border frame
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(progress * Math.PI * 4);
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, W - 48, H - 48);
      ctx.globalAlpha = 1;

      const fade =
        progress < 0.08
          ? 1 - progress / 0.08
          : progress > 0.94
          ? (progress - 0.94) / 0.06
          : 0;
      if (fade > 0) {
        ctx.fillStyle = `rgba(5,5,5,${fade})`;
        ctx.fillRect(0, 0, W, H);
      }
    };

    drawFrame(0);
    recorder.start();
    const startTs = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = (performance.now() - startTs) / 1000;
      drawFrame(elapsed);
      if (elapsed >= VIDEO_DURATION_SEC) {
        window.clearInterval(timer);
        window.setTimeout(() => recorder.stop(), 120);
      }
    }, 1000 / VIDEO_FPS);
  });
}
