import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, KeyRound, ScanLine, Sparkles, X } from 'lucide-react';

interface QrScannerModalProps {
  initialCode?: string;
  onClose: () => void;
  onUnlockCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  hasStarterUnlocked: boolean;
}

export function extractSgxCode(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const codeParam = url.searchParams.get('code');
      if (codeParam) return codeParam.toUpperCase().trim();
    }
  } catch {
    // Fall back to regex/raw parsing
  }
  const match = trimmed.match(/[?&]code=([A-Za-z0-9_-]{3,16})/i);
  if (match && match[1]) {
    return match[1].toUpperCase().trim();
  }
  return trimmed.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12);
}

export function QrScannerModal({
  initialCode = '',
  onClose,
  onUnlockCode,
  hasStarterUnlocked
}: QrScannerModalProps) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<string>('Cámara en espera');
  const [mobileMode, setMobileMode] = useState<'camera' | 'manual'>(
    initialCode ? 'manual' : 'camera'
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleSubmit = useCallback(
    async (candidateCode: string) => {
      const normalized = extractSgxCode(candidateCode);
      if (!normalized) {
        setError('Ingresa un código SGX válido.');
        return;
      }
      setSubmitting(true);
      setError(null);
      const res = await onUnlockCode(normalized);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Código no reconocido en la red Spatialgineers.');
      }
    },
    [onUnlockCode]
  );

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('Tu navegador no permite acceso directo a cámara. Usa el código manual.');
      return;
    }

    try {
      setCameraStatus('Iniciando sensor óptico...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      streamRef.current = stream;
      setCameraActive(true);
      setCameraStatus('Escaneando código QR SGX...');

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert'
            });
            if (decoded && decoded.data) {
              const foundCode = extractSgxCode(decoded.data);
              if (foundCode) {
                setCode(foundCode);
                setCameraStatus(`QR detectado: ${foundCode}`);
                stopCamera();
                void handleSubmit(foundCode);
                return;
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraActive(false);
      setCameraStatus('Permiso de cámara denegado o sin cámara disponible. Usa el ingreso manual.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05080F]/95 backdrop-blur-md flex flex-col overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-modal-title"
    >
      <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-3 border-b border-[var(--panel-line)] bg-[var(--panel-solid)]">
        <div className="flex items-center gap-3">
          <span className="sgx-led sgx-led--action" aria-hidden="true" />
          <span className="sgx-type-hud text-[#FDCC0D]">Desbloqueo SGX · Escáner</span>
        </div>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-[var(--panel-line)] text-[var(--ink)] hover:border-[#FDCC0D] hover:text-[#FDCC0D] transition-colors"
          aria-label="Cerrar escáner"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Mode Switcher (Camera vs Manual Code) */}
      <div className="lg:hidden px-3 pt-3 shrink-0">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setMobileMode('camera')}
            className={`min-h-[40px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer flex items-center justify-center gap-1.5 ${
              mobileMode === 'camera'
                ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                : 'bg-[#0b1220] text-[var(--ink-muted)] border-[var(--panel-line)]'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>01. Cámara QR</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMobileMode('manual');
            }}
            className={`min-h-[40px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer flex items-center justify-center gap-1.5 ${
              mobileMode === 'manual'
                ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                : 'bg-[#0b1220] text-[var(--ink-muted)] border-[var(--panel-line)]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>02. Código Manual</span>
          </button>
        </div>
      </div>

      <div className="flex-1 w-full max-w-4xl mx-auto p-3 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-start pb-safe">
        {/* Left: Live QR Camera Viewfinder */}
        <section
          className={`sgx-panel sgx-visor flex-col gap-3 sm:gap-4 ${
            mobileMode === 'camera' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="sgx-type-title-sm text-[var(--ink)]">01. Lector QR en Vivo</h2>
            <span className="sgx-type-telemetry text-xs">
              {cameraActive ? 'ACTIVO' : 'STANDBY'}
            </span>
          </div>

          <div className="relative aspect-[4/3] w-full bg-[#050505] border border-[#32527B]/60 overflow-hidden flex items-center justify-center">
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-6 top-0 h-0.5 bg-[#00DDFF]/80 shadow-[0_0_12px_#00DDFF] sgx-scanline-bar" />
              </>
            ) : (
              <div className="p-6 text-center flex flex-col items-center gap-3">
                <ScanLine className="w-12 h-12 text-[#00DDFF]" />
                <p className="sgx-type-body text-sm text-[var(--ink-muted)] max-w-xs">
                  Apunta la cámara hacia cualquier QR físico de Spatialgineers para desbloquear la reliquia al instante.
                </p>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <p className="sgx-type-telemetry text-xs">{cameraStatus}</p>

          <div className="flex flex-wrap gap-3">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="sgx-btn sgx-btn--primary w-full"
              >
                <Camera className="w-4 h-4" />
                <span>Activar Cámara QR</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="sgx-btn sgx-btn--ground w-full"
              >
                <CameraOff className="w-4 h-4" />
                <span>Detener Cámara</span>
              </button>
            )}
          </div>
        </section>

        {/* Right: Manual 6-char code entry */}
        <section
          className={`sgx-panel flex-col gap-4 sm:gap-5 ${
            mobileMode === 'manual' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div>
            <h2 id="unlock-modal-title" className="sgx-type-title-sm text-[var(--ink)] mb-1">
              02. Ingreso Manual de Código
            </h2>
            <p className="sgx-type-body text-sm text-[var(--ink-muted)]">
              Escribe el código alfanumérico impreso debajo del marcador o recibido durante la transmisión.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSubmit(code);
            }}
            className="flex flex-col gap-4"
          >
            <label htmlFor="sgx-code-input" className="sgx-type-caption text-[var(--ink-muted)]">
              Código de Reliquia SGX
            </label>
            <input
              id="sgx-code-input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ej. SGX001"
              maxLength={12}
              autoComplete="off"
              className="sgx-input text-center font-mono text-2xl tracking-[0.22em] uppercase border-2"
            />

            {error && (
              <div className="sgx-alert" role="alert">
                <span className="sgx-alert__tag">Error</span>
                <span className="text-sm text-[var(--ink)]">{error}</span>
              </div>
            )}

            <span className="sgx-glow w-full">
              <button
                type="submit"
                disabled={submitting || !code.trim()}
                className="sgx-btn sgx-btn--primary w-full"
              >
                <KeyRound className="w-4 h-4" />
                <span>{submitting ? 'Validando...' : 'Desbloquear Activo 3D'}</span>
              </button>
            </span>
          </form>

          {!hasStarterUnlocked && (
            <div className="border-t border-[var(--line)] pt-4 flex flex-col gap-3">
              <p className="sgx-type-body text-xs text-[var(--ink-muted)]">
                ¿Primera vez en la caza? Reclama el núcleo inicial para calibrar tu visor AR:
              </p>
              <button
                type="button"
                onClick={() => void handleSubmit('SGX001')}
                disabled={submitting}
                className="sgx-btn sgx-btn--sm w-full"
              >
                <Sparkles className="w-4 h-4" />
                <span>Reclamar Reliquia Inicial (SGX001)</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
