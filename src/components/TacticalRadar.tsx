import { useEffect, useRef } from 'react';
import { PILLAR_ORDER, SGX_PILLARS } from '../data/sgxCatalog';
import type { HuntRelic } from '../types/sgx';

interface TacticalRadarProps {
  relics: HuntRelic[];
  unlockedIds: Set<string>;
  selectedId: string | null;
  onSelectRelic: (relic: HuntRelic) => void;
  liteMode: boolean;
}

export function TacticalRadar({
  relics,
  unlockedIds,
  selectedId,
  onSelectRelic,
  liteMode
}: TacticalRadarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = !liteMode && !prefersReduced;

    let rafId = 0;
    let sweepAngle = 0;

    const draw = () => {
      const size = canvas.clientWidth || 320;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(size * dpr)) {
        canvas.width = Math.floor(size * dpr);
        canvas.height = Math.floor(size * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = size / 2;
      const cy = size / 2;
      const radius = size * 0.43;

      ctx.clearRect(0, 0, size, size);

      // Subtle dark radar well
      ctx.fillStyle = 'rgba(5, 8, 15, 0.85)';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Concentric range rings
      [0.33, 0.66, 1].forEach((ratio) => {
        ctx.strokeStyle = ratio === 1 ? 'rgba(50, 82, 123, 0.85)' : 'rgba(50, 82, 123, 0.4)';
        ctx.lineWidth = ratio === 1 ? 1.5 : 1;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * ratio, 0, Math.PI * 2);
        ctx.stroke();
      });

      // 6 Pillar sector lines
      PILLAR_ORDER.forEach((pillarKey, i) => {
        const angle = (i * Math.PI) / 3 - Math.PI / 2;
        const x2 = cx + Math.cos(angle) * radius;
        const y2 = cy + Math.sin(angle) * radius;
        ctx.strokeStyle = 'rgba(50, 82, 123, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Pillar sector label on rim
        const labelAngle = angle + Math.PI / 6;
        const lx = cx + Math.cos(labelAngle) * (radius + 16);
        const ly = cy + Math.sin(labelAngle) * (radius + 16);
        const meta = SGX_PILLARS[pillarKey];
        ctx.fillStyle = meta.color;
        ctx.font = '600 9px "Chakra Petch", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.index, lx, ly);
      });

      // Sweep beam
      if (animate) {
        sweepAngle = (sweepAngle + 0.018) % (Math.PI * 2);
        const grad = ctx.createConicGradient(sweepAngle, cx, cy);
        grad.addColorStop(0, 'rgba(0, 221, 255, 0.24)');
        grad.addColorStop(0.12, 'rgba(0, 221, 255, 0.04)');
        grad.addColorStop(0.14, 'rgba(0, 221, 255, 0)');
        grad.addColorStop(1, 'rgba(0, 221, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Relic pings
      relics.forEach((relic) => {
        const rad = ((relic.radarAngle - 90) * Math.PI) / 180;
        const dist = Math.min(Math.max(relic.radarDistance, 0.16), 0.9) * radius;
        const rx = cx + Math.cos(rad) * dist;
        const ry = cy + Math.sin(rad) * dist;
        const isUnlocked = unlockedIds.has(relic.id);
        const isSelected = selectedId === relic.id;
        const pillarColor = SGX_PILLARS[relic.pillar].color;

        if (isSelected) {
          ctx.strokeStyle = '#FDCC0D';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(rx - 9, ry - 9, 18, 18);
        }

        ctx.fillStyle = isUnlocked ? '#00DDFF' : pillarColor;
        ctx.beginPath();
        ctx.arc(rx, ry, isSelected ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fill();

        if (!isUnlocked) {
          ctx.strokeStyle = '#FDCC0D';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(rx, ry, 7.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      // Center core marker
      ctx.fillStyle = '#FDCC0D';
      ctx.fillRect(cx - 3, cy - 3, 6, 6);

      if (animate && !document.hidden) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [relics, unlockedIds, selectedId, liteMode]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const radius = rect.width * 0.43;

    let closest: HuntRelic | null = null;
    let bestDist = 26;

    for (const relic of relics) {
      const rad = ((relic.radarAngle - 90) * Math.PI) / 180;
      const dist = Math.min(Math.max(relic.radarDistance, 0.16), 0.9) * radius;
      const rx = cx + Math.cos(rad) * dist;
      const ry = cy + Math.sin(rad) * dist;
      const d = Math.hypot(clickX - rx, clickY - ry);
      if (d < bestDist) {
        bestDist = d;
        closest = relic;
      }
    }

    if (closest) {
      onSelectRelic(closest);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center min-h-0">
      <div className="relative w-full max-w-[210px] sm:max-w-[245px] aspect-square">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full h-full cursor-pointer block"
          aria-label="Radar táctico de reliquias SGX"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#00DDFF] inline-block" />
          Desbloqueada
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full border border-[#FDCC0D] inline-block" />
          Señal Activa
        </span>
      </div>
    </div>
  );
}
