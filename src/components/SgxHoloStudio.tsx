import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { SGX_PILLARS } from '../data/sgxCatalog';
import {
  CARD_H,
  CARD_W,
  drawCardBack,
  drawCardFront,
  loadImageElement,
  renderHoloFormatCanvas,
  svgElementToImage,
  useHoloAssetsReady,
  type HoloCardCredential,
  type HoloCardDrawOptions,
  type HoloStudioFormat
} from '../lib/holoCardCanvas';
import {
  canRecordHoloStoryVideo,
  recordHoloCardStoryVideo
} from '../lib/holoCardVideo';
import type { CreatorProfile, CreatorRoleId } from '../types/sgx';
import { SgxPilotGlyph } from './SgxPilotGlyph';

const HOLO_STYLE_STORAGE_KEY = 'sgx_holo_style_v1';

interface HoloStylePrefs {
  foil: number;
  backdrop: number;
}

function loadHoloStylePrefs(): HoloStylePrefs {
  if (typeof window === 'undefined') return { foil: 0.7, backdrop: 0 };
  try {
    const raw = JSON.parse(
      window.localStorage.getItem(HOLO_STYLE_STORAGE_KEY) || '{}'
    ) as Partial<HoloStylePrefs>;
    return {
      foil: typeof raw.foil === 'number' ? raw.foil : 0.7,
      backdrop: [0, 1, 2].includes(Number(raw.backdrop)) ? Number(raw.backdrop) : 0
    };
  } catch {
    return { foil: 0.7, backdrop: 0 };
  }
}

export function buildPassShareUrl(profile: CreatorProfile): string {
  const payload = {
    c: profile.passCode,
    n: profile.fullName || profile.callsign,
    s: profile.callsign,
    p: profile.affinity.toUpperCase(),
    r: profile.roleTitle,
    o: profile.organization
  };
  try {
    const json = JSON.stringify(payload);
    const b64 = btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const origin =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://summit.spatialgineers.com/';
    return `${origin}?pase=${b64}`;
  } catch {
    return 'https://summit.spatialgineers.com/';
  }
}

export function parseIncomingPassUrl(rawText: string): {
  code: string;
  name: string;
  callsign: string;
  pillar?: string;
  roleTitle?: string;
  organization?: string;
} | null {
  try {
    let b64 = '';
    if (rawText.includes('pase=')) {
      const url = new URL(rawText, 'https://summit.spatialgineers.com');
      b64 = url.searchParams.get('pase') || '';
    } else if (/^[A-Za-z0-9_-]{20,}$/.test(rawText.trim())) {
      b64 = rawText.trim();
    }
    if (!b64) return null;
    const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(padded)));
    const data = JSON.parse(json) as Record<string, string>;
    if (!data.c || !data.n) return null;
    return {
      code: String(data.c),
      name: String(data.n),
      callsign: String(data.s || data.n),
      pillar: data.p ? String(data.p).toLowerCase() : undefined,
      roleTitle: data.r ? String(data.r) : undefined,
      organization: data.o ? String(data.o) : undefined
    };
  } catch {
    return null;
  }
}

const ROLE_META: Record<
  CreatorRoleId,
  { label: string; band: string }
> = {
  visitor: { label: 'SGX Pass · Creador', band: 'YA TENGO MI SGX PASS' },
  speaker: { label: 'Speaker', band: 'SPEAKER OFICIAL · SGX STAGE' },
  initiate: { label: 'Initiate · Guild', band: 'SGX GUILD · INITIATE 2026' },
  sponsor: { label: 'Sponsor', band: 'SPONSOR OFICIAL · SUMMIT 2026' },
  press: { label: 'Prensa', band: 'PRENSA ACREDITADA · SUMMIT 2026' }
};

function getCreatorRankLabel(xp: number): string {
  const level = Math.max(1, Math.floor(xp / 250) + 1);
  const title =
    level >= 8
      ? 'Arquitecto Espacial'
      : level >= 5
      ? 'Ingeniero XR'
      : level >= 3
      ? 'Explorador SGX'
      : 'Creador del Summit';
  return `${title} · LV ${level}`;
}

interface SgxHoloStudioProps {
  profile: CreatorProfile;
  totalXp: number;
  liteMode?: boolean;
  onEditPass?: () => void;
  onEditAvatar?: () => void;
  onChangeRole?: (role: CreatorRoleId) => void;
  onHoloExported?: () => void;
  onSound?: (freq?: number) => void;
}

export function SgxHoloStudio({
  profile,
  totalXp,
  liteMode = false,
  onEditPass,
  onEditAvatar,
  onChangeRole,
  onHoloExported,
  onSound
}: SgxHoloStudioProps) {
  const assetsReady = useHoloAssetsReady();
  const [format, setFormat] = useState<HoloStudioFormat>('badge');
  const [isBackSide, setIsBackSide] = useState(false);
  const [stylePrefs, setStylePrefs] = useState<HoloStylePrefs>(() => loadHoloStylePrefs());
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 4, y: -8 });
  const [isFlipping, setIsFlipping] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [mobilePane, setMobilePane] = useState<'card' | 'settings'>('card');

  const updateStylePrefs = (patch: Partial<HoloStylePrefs>) => {
    setStylePrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(HOLO_STYLE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const pillarMeta = SGX_PILLARS[profile.affinity];
  const accentColor = pillarMeta.color;

  const glyphRef = useRef<HTMLDivElement | null>(null);
  const [portraitImg, setPortraitImg] = useState<HTMLImageElement | null>(null);
  const [qrImg, setQrImg] = useState<HTMLImageElement | null>(null);

  const pilotKey = JSON.stringify(profile.pilot) + accentColor;

  // Rasterize Highbot SVG/Portrait into HTMLImageElement for canvas
  useEffect(() => {
    let active = true;
    const rebuildPortrait = () => {
      const svgEl = glyphRef.current?.querySelector('svg') || null;
      void svgElementToImage(svgEl, 600).then((img) => {
        if (active && img) setPortraitImg(img);
      });
    };

    const timer = window.setTimeout(rebuildPortrait, 40);
    const onPortraitUpdated = () => {
      window.setTimeout(rebuildPortrait, 30);
    };
    window.addEventListener('sgx:pilot_portrait', onPortraitUpdated);

    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener('sgx:pilot_portrait', onPortraitUpdated);
    };
  }, [pilotKey]);

  // Generate QR code image for back of card
  useEffect(() => {
    let active = true;
    const shareUrl = buildPassShareUrl(profile);
    QRCode.toDataURL(shareUrl, {
      margin: 1,
      width: 360,
      errorCorrectionLevel: 'M',
      color: { dark: '#050505', light: '#FDCC0D' }
    })
      .then((dataUrl) => loadImageElement(dataUrl))
      .then((img) => {
        if (active) setQrImg(img);
      })
      .catch(() => {
        if (active) setQrImg(null);
      });
    return () => {
      active = false;
    };
  }, [profile]);

  const credential = useMemo<HoloCardCredential>(
    () => ({
      role: profile.role,
      status: profile.credStatus,
      name: profile.fullName || profile.callsign,
      handle: profile.callsign.startsWith('@') ? profile.callsign : `@${profile.callsign}`,
      title: profile.roleTitle,
      org: profile.organization,
      topic: profile.topic,
      pillar: pillarMeta.upperKey
    }),
    [profile, pillarMeta.upperKey]
  );

  const drawOpts = useMemo<HoloCardDrawOptions>(
    () => ({
      cred: credential,
      es: true,
      accent: accentColor,
      serial: profile.serial || '001',
      code: profile.passCode,
      passTier: profile.tier,
      passStatus: profile.passStatus,
      xp: totalXp,
      rank: getCreatorRankLabel(totalXp),
      portrait: portraitImg,
      fit: 'contain',
      qr: qrImg,
      foil: stylePrefs.foil,
      sheen: 0.5 + tilt.y / 40
    }),
    [
      credential,
      accentColor,
      profile.serial,
      profile.passCode,
      profile.tier,
      profile.passStatus,
      totalXp,
      portraitImg,
      qrImg,
      stylePrefs.foil,
      tilt.y
    ]
  );

  const headline = ROLE_META[profile.role].band;

  const buildCanvas = useCallback(
    (fmt: HoloStudioFormat, scale = 1): HTMLCanvasElement =>
      renderHoloFormatCanvas(
        (ctx) =>
          isBackSide && fmt === 'badge'
            ? drawCardBack(ctx, drawOpts)
            : drawCardFront(ctx, drawOpts),
        fmt,
        {
          es: true,
          accent: accentColor,
          headline,
          backdrop: stylePrefs.backdrop,
          scale
        }
      ),
    [drawOpts, isBackSide, accentColor, headline, stylePrefs.backdrop]
  );

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!assetsReady) return;
    const rendered = buildCanvas(format, format === 'badge' ? 1 : 0.5);
    const target = previewCanvasRef.current;
    if (!rendered || !target) return;
    target.width = rendered.width;
    target.height = rendered.height;
    const ctx = target.getContext('2d');
    ctx?.drawImage(rendered, 0, 0);
  }, [assetsReady, buildCanvas, format]);

  const handleFlip = () => {
    if (isFlipping) return;
    onSound?.(480);
    setIsFlipping(true);
    window.setTimeout(() => setIsBackSide((prev) => !prev), 160);
    window.setTimeout(() => setIsFlipping(false), 340);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (format !== 'badge' || liteMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - rect.left) / rect.width - 0.5;
    const dy = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -dy * 14, y: dx * 20 });
  };

  const fileName = `sgx-holo-card-${profile.role}-${format}${
    isBackSide && format === 'badge' ? '-reverso' : ''
  }.png`;

  const handleDownloadPng = () => {
    const out = buildCanvas(format, format === 'badge' ? 2 : 1);
    try {
      const a = document.createElement('a');
      a.href = out.toDataURL('image/png');
      a.download = fileName;
      a.click();
      onSound?.(880);
      onHoloExported?.();
      setBannerMessage('Descargada en alta resolución. Ya está lista para compartir.');
    } catch {
      setBannerMessage('No se pudo exportar la imagen. Inténtalo otra vez.');
    }
  };

  const handleShare = async () => {
    const out = buildCanvas(format, format === 'badge' ? 2 : 1);
    const shareText =
      profile.role === 'visitor'
        ? 'Ya tengo mi SGX Pass para el Spatialgineers Summit 2026 (11–12 dic + Día 3 en ene 2027). Saca el tuyo en summit.spatialgineers.com #SpatialgineersSummit #RoadToSummit #Spatialgineers'
        : `${headline} · Spatialgineers Summit 2026 · summit.spatialgineers.com #SpatialgineersSummit #RoadToSummit #Spatialgineers`;

    try {
      const blob = await new Promise<Blob | null>((res) => out.toBlob(res, 'image/png'));
      const file = blob ? new File([blob], fileName, { type: 'image/png' }) : null;
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText });
        onHoloExported?.();
        return;
      }
      await navigator.clipboard?.writeText(shareText);
      onHoloExported?.();
      setBannerMessage('Texto copiado. Descarga la imagen y súbela con ese texto.');
    } catch {
      setBannerMessage('Texto listo: #SpatialgineersSummit #RoadToSummit #Spatialgineers');
    }
  };

  const handleRecordStoryVideo = async () => {
    if (isRecordingVideo) return;
    const storyCanvas = buildCanvas('story', 1);
    setIsRecordingVideo(true);
    setBannerMessage('Grabando tu video con Highbot 3D (6 segundos)…');
    try {
      const { blob, ext } = await recordHoloCardStoryVideo(
        storyCanvas,
        accentColor,
        profile.pilot
      );
      const videoName = `sgx-holo-card-${profile.role}.${ext}`;
      const videoFile = new File([blob], videoName, { type: blob.type });
      if (navigator.canShare?.({ files: [videoFile] })) {
        try {
          await navigator.share({
            files: [videoFile],
            text: '#SpatialgineersSummit #RoadToSummit #Spatialgineers'
          });
        } catch {
          // Fallback to download
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = videoName;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      onHoloExported?.();
      setBannerMessage(
        'Video listo. Súbelo a tus stories con #SpatialgineersSummit #RoadToSummit #Spatialgineers.'
      );
    } catch {
      setBannerMessage('Este navegador no pudo grabar el video. Descarga la imagen PNG.');
    } finally {
      setIsRecordingVideo(false);
    }
  };

  return (
    <div className="sgx-hstudio">
      {/* Hidden high-res SVG glyph container used to rasterize portrait onto the Holo Card canvas */}
      <div
        ref={glyphRef}
        className="sgx-hstudio__glyph"
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: -9999,
          top: -9999,
          width: 300,
          height: 360,
          pointerEvents: 'none',
          opacity: 0
        }}
      >
        <SgxPilotGlyph config={profile.pilot} size={300} liteMode={liteMode} />
      </div>

      {/* Role Credential Selector Bar */}
      {onChangeRole && (
        <div className="sgx-hstudio__roles no-scrollbar" role="tablist" aria-label="Tipo de credencial">
          {(Object.keys(ROLE_META) as CreatorRoleId[]).map((roleKey) => (
            <button
              key={roleKey}
              type="button"
              role="tab"
              aria-selected={profile.role === roleKey}
              className={profile.role === roleKey ? 'is-on' : ''}
              onClick={() => {
                onSound?.(680);
                onChangeRole(roleKey);
              }}
            >
              <span>{ROLE_META[roleKey].label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Mobile 2-Pane Switcher: Tarjeta 3D vs Ajustes */}
      <div className="lg:hidden shrink-0 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => {
            onSound?.(620);
            setMobilePane('card');
          }}
          className={`min-h-[34px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer ${
            mobilePane === 'card'
              ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
              : 'bg-[#0b1220] text-[var(--ink-muted)] border-[var(--panel-line)]'
          }`}
        >
          01. Tarjeta 3D
        </button>
        <button
          type="button"
          onClick={() => {
            onSound?.(660);
            setMobilePane('settings');
          }}
          className={`min-h-[34px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer ${
            mobilePane === 'settings'
              ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
              : 'bg-[#0b1220] text-[var(--ink-muted)] border-[var(--panel-line)]'
          }`}
        >
          02. Datos y Foil
        </button>
      </div>

      <div className="sgx-hstudio__grid">
        {/* Left Stage: Format Tabs + Flip + 3D Tilt Canvas + Export Actions */}
        <div className={`sgx-hstudio__stage ${mobilePane === 'card' ? 'flex' : 'hidden lg:flex'}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="sgx-hstudio__formats no-scrollbar" role="tablist" aria-label="Formato Holo Card">
              {(['badge', 'post', 'story'] as HoloStudioFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  role="tab"
                  aria-selected={format === fmt}
                  className={format === fmt ? 'is-on' : ''}
                  onClick={() => {
                    onSound?.(620);
                    setFormat(fmt);
                    if (fmt !== 'badge') setIsBackSide(false);
                  }}
                >
                  {fmt === 'badge'
                    ? 'Tarjeta 3D'
                    : fmt === 'post'
                    ? 'Post 4:5'
                    : 'Story 9:16'}
                </button>
              ))}
            </div>

            {format === 'badge' && (
              <button
                type="button"
                className="sgx-hstudio__flip sgx-btn sgx-btn--sm sgx-btn--ground"
                onClick={handleFlip}
                aria-pressed={isBackSide}
              >
                ⟲ {isBackSide ? 'Frente' : 'Reverso'}
              </button>
            )}
          </div>

          <div
            className={`sgx-hstudio__preview sgx-hstudio__preview--${format}`}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setTilt({ x: 4, y: -8 })}
          >
            <canvas
              ref={previewCanvasRef}
              width={CARD_W}
              height={CARD_H}
              onClick={format === 'badge' ? handleFlip : undefined}
              className={isFlipping ? 'is-flipping' : ''}
              style={
                format === 'badge' && !liteMode
                  ? {
                      transform: `perspective(1200px) rotateX(${tilt.x}deg) rotateY(${
                        tilt.y + (isFlipping ? 90 : 0)
                      }deg)`
                    }
                  : undefined
              }
              aria-label={`Vista previa de tu Holo Card (${ROLE_META[profile.role].label})`}
              role="img"
            />
          </div>

          <div className="sgx-hstudio__actions">
            <span className="sgx-glow">
              <button
                type="button"
                className="sgx-btn"
                onClick={handleDownloadPng}
              >
                Descargar PNG
              </button>
            </span>

            <button
              type="button"
              className="sgx-btn sgx-btn--ground"
              onClick={() => void handleShare()}
            >
              Compartir
            </button>

            {canRecordHoloStoryVideo() && (
              <button
                type="button"
                className="sgx-btn sgx-btn--ground"
                disabled={isRecordingVideo}
                onClick={() => void handleRecordStoryVideo()}
              >
                {isRecordingVideo ? 'Grabando…' : 'Video para stories'}
              </button>
            )}
          </div>

          {bannerMessage && (
            <p className="sgx-hstudio__banner" role="status">
              {bannerMessage}
            </p>
          )}
        </div>

        {/* Right Side Panel: Datos, Retrato Highbot, Acabado (Foil + Fondos) */}
        <div className={`sgx-hstudio__panel ${mobilePane === 'settings' ? 'flex' : 'hidden lg:flex'}`}>
          <section>
            <h4>Datos</h4>
            <dl className="sgx-hstudio__data">
              <div>
                <dt>Nombre</dt>
                <dd>{profile.fullName || profile.callsign}</dd>
              </div>
              <div>
                <dt>Callsign</dt>
                <dd>
                  {profile.callsign.startsWith('@')
                    ? profile.callsign
                    : `@${profile.callsign}`}
                </dd>
              </div>
              {profile.roleTitle && (
                <div>
                  <dt>Rol</dt>
                  <dd>{profile.roleTitle}</dd>
                </div>
              )}
              {profile.organization && (
                <div>
                  <dt>Organización</dt>
                  <dd>{profile.organization}</dd>
                </div>
              )}
              <div>
                <dt>Código</dt>
                <dd className="font-mono text-[#00DDFF]">{profile.passCode}</dd>
              </div>
            </dl>
            <p className="sgx-hstudio__hint">
              Salen de tu registro en La Forja. Para cambiarlos, edítalos ahí y tu Holo Card se
              actualiza sola.
            </p>
            {onEditPass && (
              <button
                type="button"
                className="sgx-btn sgx-btn--sm sgx-btn--ground"
                onClick={onEditPass}
              >
                Editar mi pase
              </button>
            )}
          </section>

          <section>
            <h4>Retrato</h4>
            <div className="sgx-hstudio__portrait">
              <span className="sgx-hstudio__face" aria-hidden="true">
                <SgxPilotGlyph config={profile.pilot} size={60} liteMode={liteMode} />
              </span>
              <p className="sgx-hstudio__hint">
                Tu retrato es siempre tu Highbot. Cámbialo y tu Holo Card se actualiza sola.
              </p>
            </div>
            {onEditAvatar && (
              <button
                type="button"
                className="sgx-btn sgx-btn--sm sgx-btn--ground"
                onClick={onEditAvatar}
              >
                Editar mi avatar
              </button>
            )}
          </section>

          <section>
            <h4>Acabado</h4>
            <div className="sgx-hstudio__sliders">
              <label>
                <span>Foil holográfico</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={stylePrefs.foil}
                  onChange={(e) =>
                    updateStylePrefs({ foil: Number(e.target.value) })
                  }
                />
              </label>
            </div>

            {format !== 'badge' && (
              <div className="sgx-hstudio__seg">
                {['Cuadrícula', 'Puntos', 'Líneas'].map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    className={stylePrefs.backdrop === idx ? 'is-on' : ''}
                    onClick={() => updateStylePrefs({ backdrop: idx })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
