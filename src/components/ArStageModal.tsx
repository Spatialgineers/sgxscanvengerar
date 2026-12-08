import { useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, Download, RotateCw, Sun } from 'lucide-react';
import { SGX_PILLARS } from '../data/sgxCatalog';
import type { HuntRelic } from '../types/sgx';

interface ArStageModalProps {
  relic: HuntRelic;
  unlockedAt?: number;
  onClose: () => void;
}

type StudioLightPreset = 'estandar' | 'alto' | 'suave';

export function ArStageModal({ relic, unlockedAt, onClose }: ArStageModalProps) {
  const viewerRef = useRef<HTMLElement | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [lightPreset, setLightPreset] = useState<StudioLightPreset>('estandar');
  const [statusNote, setStatusNote] = useState<string>('Listo para proyección WebXR');

  const pillar = SGX_PILLARS[relic.pillar];
  const exposure = lightPreset === 'alto' ? '1.55' : lightPreset === 'suave' ? '0.9' : '1.2';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleActivateAR = () => {
    const el = viewerRef.current as (HTMLElement & { activateAR?: () => void; canActivateAR?: boolean }) | null;
    if (el && typeof el.activateAR === 'function') {
      try {
        el.activateAR();
        setStatusNote('Iniciando sesión de cámara AR...');
      } catch {
        setStatusNote('AR nativo requiere dispositivo móvil compatible (iOS Quick Look / Android WebXR).');
      }
    }
  };

  const handleSnapshot = async () => {
    const el = viewerRef.current as (HTMLElement & { toBlob?: (opts?: { idealAspect?: boolean }) => Promise<Blob> }) | null;
    if (!el || typeof el.toBlob !== 'function') return;
    try {
      const blob = await el.toBlob({ idealAspect: true });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SGX-${relic.id}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusNote(`Captura guardada: SGX-${relic.id}.png`);
    } catch {
      setStatusNote('No se pudo exportar la captura en este navegador.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05080F] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ar-stage-title"
    >
      {/* Top HUD Bar */}
      <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3 border-b border-[var(--panel-line)] bg-[#05080F]/90 backdrop-blur-md z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-[var(--panel-line)] text-white hover:border-[#FDCC0D] hover:text-[#FDCC0D] transition-colors shrink-0"
            aria-label="Volver a la colección"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 id="ar-stage-title" className="sgx-type-title-sm text-white truncate">
              {relic.title}
            </h2>
            <p className="sgx-type-telemetry text-xs truncate">
              {pillar.label} · +{relic.xp} XP · ID {relic.id}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSnapshot}
            className="sgx-btn sgx-btn--subtle sgx-btn--sm"
          >
            <Download className="w-4 h-4" />
            <span>Captura</span>
          </button>
          <span className="sgx-glow">
            <button type="button" onClick={handleActivateAR} className="sgx-btn sgx-btn--primary sgx-btn--sm">
              <Camera className="w-4 h-4" />
              <span>Ver en Cámara AR</span>
            </button>
          </span>
        </div>
      </header>

      {/* Main 3D + Info Split */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-y-auto lg:overflow-hidden">
        {/* 3D Viewport */}
        <div className="lg:col-span-8 relative h-[46dvh] min-h-[260px] lg:h-full lg:min-h-0 bg-gradient-to-b from-[#0b1220] to-[#050505] border-b lg:border-b-0 lg:border-r border-[var(--panel-line)] sgx-visor">
          <model-viewer
            ref={viewerRef}
            src={relic.modelUrl}
            alt={`Modelo 3D de ${relic.title}`}
            ar
            ar-modes="webxr scene-viewer quick-look"
            camera-controls
            auto-rotate={autoRotate ? '' : undefined}
            shadow-intensity="1"
            exposure={exposure}
            environment-image="neutral"
            interaction-prompt="auto"
            style={{ width: '100%', height: '100%', minHeight: '260px', outline: 'none' }}
          />

          {/* Floating Viewport Controls (Bottom Left) */}
          <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setAutoRotate((prev) => !prev)}
                aria-pressed={autoRotate}
                className={`sgx-btn sgx-btn--sm ${autoRotate ? 'is-active' : 'sgx-btn--subtle'}`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Rotar</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setLightPreset((prev) =>
                    prev === 'estandar' ? 'alto' : prev === 'alto' ? 'suave' : 'estandar'
                  )
                }
                className="sgx-btn sgx-btn--subtle sgx-btn--sm"
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Luz: {lightPreset.toUpperCase()}</span>
              </button>
            </div>

            <span className="hidden md:inline-block bg-[#05080F]/80 border border-[var(--panel-line)] px-3 py-1.5 sgx-type-telemetry text-xs">
              Arrastra para orbitar · Pellizca para zoom
            </span>
          </div>
        </div>

        {/* Relic Telemetry & Controls Drawer */}
        <aside className="lg:col-span-4 p-4 sm:p-6 flex flex-col justify-between gap-4 sm:gap-6 bg-[#0a0f18] overflow-y-auto pb-safe">
          <div className="space-y-3.5 sm:space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5 sm:pb-3">
              <span className="sgx-type-hud text-xs sm:text-sm" style={{ color: pillar.color }}>
                {pillar.index} · {pillar.label}
              </span>
              <span className="sgx-type-telemetry text-xs">+{relic.xp} XP</span>
            </div>

            <p className="sgx-type-body text-xs sm:text-sm text-[#d4dce8] leading-relaxed">
              {relic.description}
            </p>

            <div className="sgx-panel space-y-2.5 sm:space-y-3" style={{ '--pillar': pillar.color } as React.CSSProperties}>
              <div className="flex justify-between text-xs gap-2">
                <span className="sgx-type-caption text-[var(--ink-muted)]">Zona de Caza</span>
                <span className="font-mono text-white text-right">{relic.zone}</span>
              </div>
              <div className="flex justify-between text-xs gap-2">
                <span className="sgx-type-caption text-[var(--ink-muted)]">Rol del Guild</span>
                <span className="font-mono text-white">{pillar.guildRole}</span>
              </div>
              <div className="flex justify-between text-xs gap-2">
                <span className="sgx-type-caption text-[var(--ink-muted)]">Registro</span>
                <span className="font-mono text-[#00DDFF]">
                  {unlockedAt
                    ? new Date(unlockedAt).toLocaleDateString('es-PR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                    : 'Sesión Activa'}
                </span>
              </div>
            </div>

            <div className="border border-[var(--panel-line)] bg-[#05080F] px-3 py-2">
              <p className="sgx-type-telemetry text-[11px] sm:text-xs">{statusNote}</p>
            </div>
          </div>

          <div className="sticky bottom-0 bg-[#0a0f18] flex flex-col gap-2 pt-2.5 border-t border-[var(--line)]">
            <span className="sgx-glow w-full">
              <button type="button" onClick={handleActivateAR} className="sgx-btn sgx-btn--primary w-full">
                <Camera className="w-4 h-4" />
                <span>Ponlo en Tu Mesa (AR)</span>
              </button>
            </span>
            <button type="button" onClick={handleSnapshot} className="sgx-btn sgx-btn--subtle sgx-btn--sm w-full sm:hidden">
              <Download className="w-4 h-4" />
              <span>Guardar Captura 3D</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
