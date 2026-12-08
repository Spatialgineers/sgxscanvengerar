import { useState } from 'react';
import { Box } from 'lucide-react';
import {
  downloadHighbotGlb,
  exportHighbotAR,
  openHighbotAR,
  type ExportedHighbotArBundle
} from '../lib/highbotPortraitAndAr';
import type { PilotConfig } from '../types/sgx';

interface HighbotArButtonProps {
  config: PilotConfig;
  name?: string;
  className?: string;
  onSound?: () => void;
}

export function HighbotArButton({
  config,
  name = 'sgx',
  className = '',
  onSound
}: HighbotArButtonProps) {
  const [state, setState] = useState<'idle' | 'busy' | 'nope' | 'error'>('idle');
  const [bundle, setBundle] = useState<ExportedHighbotArBundle | null>(null);

  const handleOpenAr = async () => {
    setState('busy');
    onSound?.();
    try {
      const exported = await exportHighbotAR(config);
      setBundle(exported);
      const res = await openHighbotAR(exported, 'Tu Highbot');
      setState(res === 'ar' ? 'idle' : 'nope');
    } catch {
      setState('error');
    }
  };

  const handleDownloadGlb = () => {
    if (bundle) {
      downloadHighbotGlb(bundle, name);
    }
  };

  return (
    <div className={`sgx-ar flex flex-col items-center gap-1.5 ${className}`}>
      <button
        type="button"
        className="sgx-btn sgx-btn--sm"
        onClick={() => void handleOpenAr()}
        disabled={state === 'busy'}
      >
        <Box className="w-4 h-4" aria-hidden="true" />
        <span>
          {state === 'busy' ? 'Preparando…' : 'Ponlo en tu mesa (AR)'}
        </span>
      </button>

      {state === 'nope' && (
        <p className="text-xs text-white/75 text-center max-w-xs" role="status">
          Este dispositivo no abre realidad aumentada. Ábrelo desde tu teléfono, o{' '}
          <button
            type="button"
            onClick={handleDownloadGlb}
            className="text-[#00DDFF] underline hover:text-[#FDCC0D] cursor-pointer"
          >
            descarga tu Highbot en 3D (.glb)
          </button>
          .
        </p>
      )}

      {state === 'error' && (
        <p className="text-xs text-[#FF4040] text-center" role="alert">
          No se pudo preparar tu Highbot. Intenta otra vez.
        </p>
      )}
    </div>
  );
}
