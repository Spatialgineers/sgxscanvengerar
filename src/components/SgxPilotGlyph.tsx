import { useEffect, useMemo, useState } from 'react';
import { renderHighbotPortrait } from '../lib/highbotPortraitAndAr';
import {
  buildPilotSvgString,
  getCachedPilotPortrait,
  normalizePilotConfig
} from '../lib/pilotAvatar';
import type { PilotConfig } from '../types/sgx';

interface SgxPilotGlyphProps {
  config: PilotConfig;
  size?: number;
  className?: string;
  animate?: boolean;
  vector?: boolean;
  liteMode?: boolean;
  title?: string;
}

export function SgxPilotGlyph({
  config,
  size = 160,
  className = '',
  animate = false,
  vector = false,
  liteMode = false,
  title = 'Highbot'
}: SgxPilotGlyphProps) {
  const normalized = useMemo(() => normalizePilotConfig(config), [config]);
  const configKey = useMemo(() => JSON.stringify(normalized), [normalized]);
  const [portraitReadyTick, setPortraitReadyTick] = useState(0);

  useEffect(() => {
    if (vector || liteMode) return;
    if (getCachedPilotPortrait(normalized)) return;

    let active = true;
    const handleEvent = (ev: Event) => {
      const custom = ev as CustomEvent<{ key?: string }>;
      if (active && custom.detail?.key === configKey) {
        setPortraitReadyTick((t) => t + 1);
      }
    };
    window.addEventListener('sgx:pilot_portrait', handleEvent);

    const timer = window.setTimeout(() => {
      void renderHighbotPortrait(normalized).then((url) => {
        if (active && url) {
          setPortraitReadyTick((t) => t + 1);
        }
      });
    }, 80);

    return () => {
      active = false;
      window.removeEventListener('sgx:pilot_portrait', handleEvent);
      window.clearTimeout(timer);
    };
  }, [normalized, configKey, vector, liteMode]);

  const svgMarkup = useMemo(
    () => ({
      __html: buildPilotSvgString(normalized, {
        size,
        animate,
        vector: vector || liteMode,
        title
      })
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [configKey, size, animate, vector, liteMode, title, portraitReadyTick]
  );

  return (
    <span
      className={`sgx-pilot-glyph ${className}`}
      style={{
        display: 'block',
        width: size,
        height: Math.round(size * 1.2),
        lineHeight: 0
      }}
      dangerouslySetInnerHTML={svgMarkup}
    />
  );
}
