import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  attachHighWrenchToBot,
  buildHighbot3D,
  EMOTE_LABELS,
  emotePose,
  studioEnvironment,
  studioLights,
  studioRenderer,
  type Highbot3DInstance,
  type HighbotEmoteId
} from '../lib/highbot3d';
import { normalizePilotConfig } from '../lib/pilotAvatar';
import type { PilotConfig } from '../types/sgx';
import { SgxPilotGlyph } from './SgxPilotGlyph';

interface SgxPilot3DProps {
  config: PilotConfig;
  height?: number;
  className?: string;
  label?: string;
  mood?: 'idle' | 'thinking' | 'talking' | 'pointing';
  liteMode?: boolean;
  showEmotes?: boolean;
  showWrenchToggle?: boolean;
}

export function SgxPilot3D({
  config,
  height = 290,
  className = '',
  label,
  mood = 'idle',
  liteMode = false,
  showEmotes = true,
  showWrenchToggle = true
}: SgxPilot3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const moodRef = useRef(mood);
  moodRef.current = mood;

  const [webglFailed, setWebglFailed] = useState(false);
  const [activeEmote, setActiveEmote] = useState<{
    id: HighbotEmoteId;
    startedAt: number;
  } | null>(null);
  const emoteRef = useRef<{ id: HighbotEmoteId; startedAt: number } | null>(null);
  emoteRef.current = activeEmote;

  const [wrenchEquipped, setWrenchEquipped] = useState(false);
  const botInstanceRef = useRef<Highbot3DInstance | null>(null);
  const detachWrenchRef = useRef<(() => void) | null>(null);

  const configKey = JSON.stringify(config);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || liteMode) return;

    let mounted = true;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power'
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const getWidth = () => container.clientWidth || 280;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.5 : 2));
    renderer.setSize(getWidth(), height);
    studioRenderer(renderer, true);
    container.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'pan-y';

    const scene = new THREE.Scene();
    const envTex = studioEnvironment(renderer);
    scene.environment = envTex;
    scene.add(studioLights(true));

    const camera = new THREE.PerspectiveCamera(30, getWidth() / height, 0.1, 100);
    camera.position.set(0, 1.15, 7.9);
    camera.lookAt(0, 0.8, 0);

    const normalized = normalizePilotConfig(config);

    // Hexagonal Pedestal Stage
    const pedestalGroup = new THREE.Group();
    const hexBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.3, 0.22, 6),
      new THREE.MeshStandardMaterial({
        color: 0x121418,
        metalness: 0.15,
        roughness: 0.75,
        flatShading: true
      })
    );
    hexBase.receiveShadow = true;

    const rimMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(normalized.colors.trim)
    });
    const hexRim = new THREE.Mesh(
      new THREE.CylinderGeometry(1.165, 1.165, 0.035, 6, 1, true),
      rimMat
    );
    hexRim.position.y = 0.09;

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    sGrad.addColorStop(0, 'rgba(0,0,0,0.45)');
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 1.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.125;

    pedestalGroup.add(hexBase, hexRim, shadowPlane);
    pedestalGroup.rotation.y = Math.PI / 6;
    pedestalGroup.position.y = -0.88;
    scene.add(pedestalGroup);

    const reducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const botRig = new THREE.Group();
    scene.add(botRig);

    let bot: Highbot3DInstance | null = null;
    buildHighbot3D(config, { envMap: envTex })
      .then((instance) => {
        if (!mounted) {
          instance.dispose();
          return;
        }
        botRig.add(instance.group);
        bot = instance;
        botInstanceRef.current = instance;
        if (!reducedMotion) {
          instance.wave();
        }
        if (wrenchEquipped) {
          void attachHighWrenchToBot(instance.group).then((detach) => {
            if (mounted && detach) detachWrenchRef.current = detach;
          });
        }
      })
      .catch(() => setWebglFailed(true));

    let dragState: { x: number; a: number } | null = null;
    let currentYaw = 0;
    let targetYaw = 0;
    let lastInteractionTs = -1e9;

    const onPointerDown = (ev: PointerEvent) => {
      dragState = { x: ev.clientX, a: targetYaw };
      lastInteractionTs = performance.now();
      renderer.domElement.setPointerCapture(ev.pointerId);
    };
    const onPointerMove = (ev: PointerEvent) => {
      if (dragState) {
        targetYaw = dragState.a + (ev.clientX - dragState.x) * 0.012;
        lastInteractionTs = performance.now();
      }
    };
    const onPointerUp = () => {
      dragState = null;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    const onResize = () => {
      const w = getWidth();
      renderer.setSize(w, height);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    let rafId = 0;
    const startTs = performance.now();
    let isVisible = true;
    const interObs = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    interObs.observe(container);

    let lastRenderTs = 0;
    const animateLoop = () => {
      rafId = requestAnimationFrame(animateLoop);
      if (!isVisible || document.hidden) return;
      const now = performance.now();
      if (isCoarse && now - lastRenderTs < 31) return;
      lastRenderTs = now;

      const elapsed = (now - startTs) / 1000;
      if (!reducedMotion && !dragState && now - lastInteractionTs > 2500) {
        targetYaw += (Math.sin(elapsed * 0.45) * 0.55 - targetYaw) * 0.02;
      }
      currentYaw += (targetYaw - currentYaw) * 0.12;

      let emoteY = 0;
      let emoteRy = 0;
      let emoteSy = 1;
      if (emoteRef.current) {
        const emElapsed = (now - emoteRef.current.startedAt) / 1000;
        const pose = emotePose(emoteRef.current.id, emElapsed);
        emoteY = pose.y;
        emoteRy = pose.ry;
        emoteSy = pose.sy;
      }

      botRig.position.y = emoteY;
      botRig.rotation.y = currentYaw + emoteRy;
      botRig.scale.set(1, emoteSy, 1);

      if (!reducedMotion && bot) {
        bot.setMood(moodRef.current);
        bot.update(elapsed);
      }

      renderer.render(scene, camera);
    };

    animateLoop();

    return () => {
      mounted = false;
      botInstanceRef.current = null;
      if (detachWrenchRef.current) {
        detachWrenchRef.current();
        detachWrenchRef.current = null;
      }
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      interObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      bot?.dispose();
      envTex.dispose();
      [hexBase, hexRim, shadowPlane].forEach((m) => {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      });
      shadowTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configKey, height, liteMode]);

  // Toggle High Wrench dynamically
  useEffect(() => {
    const bot = botInstanceRef.current;
    if (!bot) return;
    if (wrenchEquipped && !detachWrenchRef.current) {
      void attachHighWrenchToBot(bot.group).then((detach) => {
        if (detach) detachWrenchRef.current = detach;
      });
    } else if (!wrenchEquipped && detachWrenchRef.current) {
      detachWrenchRef.current();
      detachWrenchRef.current = null;
    }
  }, [wrenchEquipped]);

  if (liteMode || webglFailed) {
    return (
      <div
        className={`sgx-pilot3d sgx-pilot3d--lite ${className}`}
        style={{ height, width: '100%', display: 'grid', placeItems: 'center' }}
        role="img"
        aria-label={label || 'Highbot'}
      >
        <SgxPilotGlyph
          config={config}
          size={Math.round(height / 1.25)}
          liteMode={liteMode}
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full ${className}`}>
      <div
        ref={containerRef}
        className="sgx-pilot3d"
        style={{ height, width: '100%', cursor: 'grab' }}
        role="img"
        aria-label={label || 'Tu Highbot en 3D. Arrastra para girarlo.'}
      />

      {(showEmotes || showWrenchToggle) && (
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
          {showEmotes &&
            (['hop', 'bounce', 'spin', 'dance'] as HighbotEmoteId[]).map((emoteKey, idx) => (
              <button
                key={emoteKey}
                type="button"
                onClick={() =>
                  setActiveEmote({ id: emoteKey, startedAt: performance.now() })
                }
                className="px-2 py-1 text-[11px] font-mono uppercase tracking-wider bg-[#0d0f13] border border-white/20 text-white/80 hover:border-[#FDCC0D] hover:text-[#FDCC0D] cursor-pointer transition-colors"
                title={`Emote ${idx + 1}: ${EMOTE_LABELS[emoteKey].es} (117 BPM)`}
              >
                {idx + 1}·{EMOTE_LABELS[emoteKey].es}
              </button>
            ))}

          {showWrenchToggle && (
            <button
              type="button"
              onClick={() => setWrenchEquipped((v) => !v)}
              aria-pressed={wrenchEquipped}
              className={`px-2 py-1 text-[11px] font-mono uppercase tracking-wider border cursor-pointer transition-colors ${
                wrenchEquipped
                  ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                  : 'bg-[#0d0f13] border-white/20 text-[#00DDFF] hover:border-[#00DDFF]'
              }`}
              title="Equipar High Wrench 3D en la mano"
            >
              🔧 Wrench
            </button>
          )}
        </div>
      )}
    </div>
  );
}
