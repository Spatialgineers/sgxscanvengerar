import { useEffect, useState } from 'react';
import type {
  CredentialStatus,
  CreatorRoleId,
  PassStatus,
  PassTier,
  PillarUpperKey
} from '../types/sgx';
import { inlineSvgImages } from './pilotAvatar';

export const CARD_W = 1050;
export const CARD_H = 660;
const CHAMFER_MAIN = 28;
const STUB_DIVIDER_X = 840;
const NOTCH_RADIUS = 16;
const PORTRAIT_BOX = { x: 36, y: 110, w: 400, h: 400 };
const STUB_TEXT_X = STUB_DIVIDER_X + 32 + (CARD_W - 6 - STUB_DIVIDER_X - 32) / 2;

const HOLO_ASSET_PATHS: Record<string, string> = {
  gear: '/holo/gear.png',
  gearG: '/holo/gearG.png',
  bolt: '/holo/bolt.png',
  guild: '/holo/guild.png',
  summitIcon: '/holo/summitIcon.png',
  summitType: '/holo/summitType.png',
  sgxLogo: '/holo/sgxLogo.png',
  STORY: '/holo/story.png',
  SHOWCASE: '/holo/showcase.png',
  SPARK: '/holo/spark.png',
  STAGE: '/holo/stage.png',
  SYSTEM: '/holo/system.png',
  SYNTHESIZE: '/holo/synthesize.png'
};

const loadedHoloAssets: Record<string, HTMLImageElement> = {};
let preloadPromise: Promise<void> | null = null;

export function loadImageElement(src: string | null | undefined): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    if (/^https?:/.test(src) && typeof window !== 'undefined' && !src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function ensureHoloAssetsLoaded(): Promise<void> {
  if (!preloadPromise) {
    const fontsReady =
      typeof document !== 'undefined' && document.fonts
        ? Promise.all(
            [
              '900 40px Orbitron',
              '700 20px Orbitron',
              '400 16px "Chakra Petch"',
              '600 16px "Chakra Petch"',
              '400 16px "Exo 2"',
              '600 16px "Exo 2"',
              '400 16px "Share Tech Mono"'
            ].map((f) => document.fonts.load(f).catch(() => {}))
          )
        : Promise.resolve([]);

    preloadPromise = Promise.all([
      fontsReady,
      ...Object.entries(HOLO_ASSET_PATHS).map(([key, url]) =>
        loadImageElement(url).then((img) => {
          if (img) loadedHoloAssets[key] = img;
        })
      )
    ]).then(() => {});
  }
  return preloadPromise;
}

export function useHoloAssetsReady(): boolean {
  const [ready, setReady] = useState(() => Object.keys(loadedHoloAssets).length > 0);
  useEffect(() => {
    let active = true;
    void ensureHoloAssetsLoaded().then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);
  return ready;
}

export async function svgElementToImage(
  svgEl: SVGSVGElement | null,
  widthPx = 512
): Promise<HTMLImageElement | null> {
  if (!svgEl) return null;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  await inlineSvgImages(clone);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const vb = clone.viewBox?.baseVal;
  const ratio = vb && vb.width ? vb.height / vb.width : 1.2;
  clone.setAttribute('width', String(widthPx));
  clone.setAttribute('height', String(Math.round(widthPx * ratio)));
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    new XMLSerializer().serializeToString(clone)
  )}`;
  return loadImageElement(dataUrl);
}

const SUMMIT_DAYS = {
  d1: {
    n: ['DÍA 1', 'DAY 1'] as [string, string],
    date: ['VIE 11 DIC', 'FRI DEC 11'] as [string, string],
    mode: ['DIGITAL', 'DIGITAL'] as [string, string],
    what: ['LOS SEIS PILARES', 'THE SIX PILLARS'] as [string, string],
    long: [
      'Los seis pilares, intermedios artísticos y los Initiates.',
      'The six pillars, artistic interludes and the Initiates.'
    ] as [string, string],
    hours: '10:00 AM–4:30 PM'
  },
  d2: {
    n: ['DÍA 2', 'DAY 2'] as [string, string],
    date: ['SÁB 12 DIC', 'SAT DEC 12'] as [string, string],
    mode: ['DIGITAL', 'DIGITAL'] as [string, string],
    what: ['INDUSTRY DAY', 'INDUSTRY DAY'] as [string, string],
    long: [
      'Industry Day: una conversación con expertos por pilar.',
      'Industry Day: a conversation with experts per pillar.'
    ] as [string, string],
    hours: '10:00 AM–4:00 PM'
  },
  d3: {
    n: ['DÍA 3', 'DAY 3'] as [string, string],
    date: ['ENE 2027', 'JAN 2027'] as [string, string],
    mode: ['PRESENCIAL', 'IN-PERSON'] as [string, string],
    what: ['EXHIBICIÓN EN VIVO', 'LIVE EXHIBITION'] as [string, string],
    long: [
      'Exhibición presencial en Puerto Rico (fecha y venue por anunciar).',
      'In-person exhibition in Puerto Rico (date and venue TBA).'
    ] as [string, string],
    hours: 'POR ANUNCIAR'
  }
};

const PILLAR_CARD_INFO: Record<
  PillarUpperKey,
  {
    id: string;
    key: PillarUpperKey;
    line: { es: string; en: string };
    day2Time: string;
  }
> = {
  STORY: {
    id: '01 · STORY',
    key: 'STORY',
    line: {
      es: 'Narrativa espacial, cine inmersivo y memoria cultural.',
      en: 'Spatial narrative, immersive film and cultural memory.'
    },
    day2Time: '10:15 AM'
  },
  SHOWCASE: {
    id: '02 · SHOWCASE',
    key: 'SHOWCASE',
    line: {
      es: 'Galerías 360°, activaciones XR y exhibición sin fricción.',
      en: '360° galleries, XR activations and frictionless exhibition.'
    },
    day2Time: '11:05 AM'
  },
  SPARK: {
    id: '03 · SPARK',
    key: 'SPARK',
    line: {
      es: 'Videojuegos, mundos interactivos y gamificación en vivo.',
      en: 'Video games, interactive worlds and live gamification.'
    },
    day2Time: '11:55 AM'
  },
  STAGE: {
    id: '04 · STAGE',
    key: 'STAGE',
    line: {
      es: 'Producción escénica, eventos híbridos y dirección en tiempo real.',
      en: 'Stage production, hybrid events and real-time direction.'
    },
    day2Time: '1:15 PM'
  },
  SYSTEM: {
    id: '05 · SYSTEM',
    key: 'SYSTEM',
    line: {
      es: 'Arquitectura WebXR, sistemas 3D e infraestructura espacial.',
      en: 'WebXR architecture, 3D systems and spatial infrastructure.'
    },
    day2Time: '2:05 PM'
  },
  SYNTHESIZE: {
    id: '06 · SYNTHESIZE',
    key: 'SYNTHESIZE',
    line: {
      es: 'Comunidad, alianzas creativas y convergencia del ecosistema.',
      en: 'Community, creative alliances and ecosystem convergence.'
    },
    day2Time: '2:55 PM'
  }
};

const pickLang = (pair: [string, string], es: boolean) => pair[es ? 0 : 1];

const COLORS = {
  y: '#fdcc0d',
  cyan: '#00ddff',
  white: '#ffffff',
  muted: '#9a9a9a',
  soft: '#b5b5b5'
};

const FONT_DISPLAY = 'Orbitron, system-ui, sans-serif';
const FONT_HUD = '"Chakra Petch", system-ui, sans-serif';
const FONT_BODY = '"Exo 2", system-ui, sans-serif';
const FONT_MONO = '"Share Tech Mono", ui-monospace, monospace';

function pathChamferRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number
) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function hexAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function setFont(
  ctx: CanvasRenderingContext2D,
  size: number,
  weight = 400,
  family?: string
) {
  ctx.font = `${weight} ${size}px ${family || (weight >= 700 ? FONT_DISPLAY : FONT_HUD)}`;
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, px: number) {
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
  }
}

function measureTextWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  weight = 400,
  family?: string,
  ls = 0
): number {
  setFont(ctx, size, weight, family);
  setLetterSpacing(ctx, ls);
  const w = ctx.measureText(text).width;
  setLetterSpacing(ctx, 0);
  return w;
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: {
    size?: number;
    weight?: number;
    fam?: string;
    ls?: number;
    color?: string;
    align?: CanvasTextAlign;
  } = {}
) {
  setFont(ctx, opts.size || 16, opts.weight || 400, opts.fam);
  setLetterSpacing(ctx, opts.ls || 0);
  ctx.fillStyle = opts.color || COLORS.white;
  ctx.textAlign = opts.align || 'left';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
  setLetterSpacing(ctx, 0);
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  weight = 400,
  family?: string,
  ls = 0
): number {
  let size = maxSize;
  while (size > minSize && measureTextWidth(ctx, text, size, weight, family, ls) > maxWidth) {
    size -= 1;
  }
  return size;
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  size: number,
  family?: string,
  weight = 400
): string {
  setFont(ctx, size, weight, family);
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  size: number,
  family?: string,
  weight = 400
): string[] {
  setFont(ctx, size, weight, family);
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  words.forEach((w) => {
    const cand = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(cand).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cand;
    }
  });
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const sliced = lines.slice(0, maxLines);
    sliced[maxLines - 1] = truncateText(
      ctx,
      `${sliced[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`,
      maxWidth,
      size,
      family,
      weight
    );
    return sliced;
  }
  return lines;
}

function drawCenteredImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  alpha?: number
) {
  if (!img) return;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.min(maxW / iw, maxH / ih);
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.drawImage(img, cx - (iw * scale) / 2, cy - (ih * scale) / 2, iw * scale, ih * scale);
  ctx.restore();
}

function pathTicketOutline(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(CHAMFER_MAIN, 0);
  ctx.lineTo(STUB_DIVIDER_X - NOTCH_RADIUS, 0);
  ctx.arc(STUB_DIVIDER_X, 0, NOTCH_RADIUS, Math.PI, 0, true);
  ctx.lineTo(CARD_W, 0);
  ctx.lineTo(CARD_W, CARD_H - CHAMFER_MAIN);
  ctx.lineTo(CARD_W - CHAMFER_MAIN, CARD_H);
  ctx.lineTo(STUB_DIVIDER_X + NOTCH_RADIUS, CARD_H);
  ctx.arc(STUB_DIVIDER_X, CARD_H, NOTCH_RADIUS, 0, Math.PI, true);
  ctx.lineTo(0, CARD_H);
  ctx.lineTo(0, CHAMFER_MAIN);
  ctx.closePath();
}

let watermarkTileCanvas: HTMLCanvasElement | null = null;
function getWatermarkTile(): HTMLCanvasElement | null {
  if (watermarkTileCanvas || !loadedHoloAssets.gear || !loadedHoloAssets.bolt) {
    return watermarkTileCanvas;
  }
  const c = document.createElement('canvas');
  c.width = 132;
  c.height = 132;
  const ctx = c.getContext('2d')!;
  ctx.globalAlpha = 0.34;
  drawCenteredImage(ctx, loadedHoloAssets.gear, 33, 33, 34, 34);
  ctx.globalAlpha = 0.11;
  drawCenteredImage(ctx, loadedHoloAssets.bolt, 99, 99, 34, 34);
  ctx.globalAlpha = 0.07;
  drawCenteredImage(ctx, loadedHoloAssets.bolt, 99, 33, 18, 18);
  drawCenteredImage(ctx, loadedHoloAssets.bolt, 33, 99, 18, 18);
  watermarkTileCanvas = c;
  return watermarkTileCanvas;
}

function fillWatermarkPattern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 1
) {
  const tile = getWatermarkTile();
  if (!tile) return;
  const pat = ctx.createPattern(tile, 'repeat');
  if (!pat) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function fillBrushedBlueStub(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  let grad = ctx.createLinearGradient(x, y, x + w, y + h);
  (
    [
      [0, '#4b72a3'],
      [0.28, '#32527b'],
      [0.5, '#1d3452'],
      [0.72, '#3a5f8e'],
      [1, '#22395a']
    ] as [number, string][]
  ).forEach(([stop, col]) => grad.addColorStop(stop, col));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  grad = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.42, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.16)');
  grad.addColorStop(0.58, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let row = y; row < y + h; row += 3) {
    ctx.fillRect(x, row, w, 1);
  }
}

function drawCardBaseShell(ctx: CanvasRenderingContext2D, foil: number) {
  ctx.save();
  pathTicketOutline(ctx);
  ctx.clip();

  let grad = ctx.createLinearGradient(0, 0, 420, CARD_H);
  grad.addColorStop(0, '#1e1e1e');
  grad.addColorStop(0.55, '#131313');
  grad.addColorStop(1, '#0a0a0a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STUB_DIVIDER_X, CARD_H);

  fillWatermarkPattern(ctx, 0, 0, STUB_DIVIDER_X, CARD_H, 1);
  fillBrushedBlueStub(ctx, STUB_DIVIDER_X, 0, CARD_W - STUB_DIVIDER_X, CARD_H);
  drawCenteredImage(ctx, loadedHoloAssets.bolt, CARD_W - 30, 36, 140, 140, 0.95);

  grad = ctx.createLinearGradient(0, 0, 0, CARD_H);
  (
    [
      [0, '#fdcc0d'],
      [0.18, '#fff3b0'],
      [0.36, '#00ddff'],
      [0.52, '#32527b'],
      [0.7, '#ffbb00'],
      [0.86, '#fff3b0'],
      [1, '#fdcc0d']
    ] as [number, string][]
  ).forEach(([stop, col]) => grad.addColorStop(stop, col));
  ctx.fillStyle = grad;
  ctx.fillRect(STUB_DIVIDER_X + 12, 0, 20, CARD_H);

  ctx.globalAlpha = 0.25 + foil * 0.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  for (let y = -40; y < CARD_H + 40; y += 14) {
    ctx.beginPath();
    ctx.moveTo(STUB_DIVIDER_X + 12, y + 20);
    ctx.lineTo(STUB_DIVIDER_X + 32, y);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.y;
  ctx.fillRect(CARD_W - 6, 0, 6, CARD_H);

  ctx.strokeStyle = 'rgba(253,204,13,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(STUB_DIVIDER_X + 2, NOTCH_RADIUS + 6);
  ctx.lineTo(STUB_DIVIDER_X + 2, CARD_H - NOTCH_RADIUS - 6);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Lanyard slot at top center
  const slotX = STUB_DIVIDER_X / 2 - 60;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(slotX, 16, 120, 14, 7);
  } else {
    ctx.rect(slotX, 16, 120, 14);
  }
  ctx.fillStyle = '#050505';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  pathTicketOutline(ctx);
  ctx.strokeStyle = 'rgba(253,204,13,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawMetallicProductionPlate(
  ctx: CanvasRenderingContext2D,
  es: boolean,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  pathChamferRect(ctx, x, y, w, h, 10);
  ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  (
    [
      [0, '#d9dfe6'],
      [0.35, '#aab6c4'],
      [0.55, '#e6eaef'],
      [0.8, '#9eabbb'],
      [1, '#c7d0da']
    ] as [number, string][]
  ).forEach(([s, c]) => grad.addColorStop(s, c));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let row = y; row < y + h; row += 3) {
    ctx.fillRect(x, row, w, 1);
  }
  ctx.restore();

  pathChamferRect(ctx, x, y, w, h, 10);
  ctx.strokeStyle = COLORS.y;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  (
    [
      [x + 9, y + 9],
      [x + w - 9, y + 9],
      [x + 9, y + h - 9],
      [x + w - 9, y + h - 9]
    ] as [number, number][]
  ).forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#6b7a8c';
    ctx.fill();
  });

  const label = es ? 'UNA PRODUCCIÓN DE' : 'A PRODUCTION BY';
  drawText(ctx, label, x + w / 2, y + 24, {
    size: fitFontSize(ctx, label, w - 24, 11, 8, 600, FONT_HUD, 1.2),
    weight: 600,
    fam: FONT_HUD,
    color: '#1d3452',
    align: 'center',
    ls: 1.2
  });
  drawCenteredImage(
    ctx,
    loadedHoloAssets.sgxLogo,
    x + w / 2,
    y + 28 + (h - 36) / 2,
    w - 26,
    h - 46
  );
}

function drawHoloFoilOverlay(ctx: CanvasRenderingContext2D, foil: number, sheen?: number) {
  if (foil <= 0) return;
  ctx.save();
  pathTicketOutline(ctx);
  ctx.clip();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = foil * 0.5;
  ctx.lineWidth = 7;
  for (let x = -CARD_H; x < CARD_W + CARD_H; x += 28) {
    ctx.strokeStyle =
      (x / 28) % 2 ? 'rgba(0,221,255,0.14)' : 'rgba(253,204,13,0.14)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - CARD_H * 0.577, CARD_H);
    ctx.stroke();
  }
  if (sheen != null) {
    const offset = (sheen - 0.4) * 1800;
    ctx.globalCompositeOperation = 'color-dodge';
    ctx.globalAlpha = foil * 0.55;
    const grad = ctx.createLinearGradient(-250 + offset, -120, 850 + offset, 780);
    (
      [
        [0, 'rgba(0,0,0,0)'],
        [0.3, 'rgba(0,0,0,0)'],
        [0.4, 'rgba(253,204,13,0.5)'],
        [0.46, 'rgba(0,221,255,0.45)'],
        [0.5, 'rgba(255,255,255,0.55)'],
        [0.54, 'rgba(255,187,0,0.4)'],
        [0.6, 'rgba(50,82,123,0.45)'],
        [0.7, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,0)']
      ] as [number, string][]
    ).forEach(([s, c]) => grad.addColorStop(s, c));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  }
  ctx.restore();
}

interface DataCellSpec {
  k: string;
  v: string;
  weight?: number;
  fam?: string;
  color?: string;
  big?: number;
  f?: number;
}

function drawCellsBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cells: DataCellSpec[]
) {
  pathChamferRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(10,10,10,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253,204,13,0.65)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const totalFlex = cells.reduce((sum, c) => sum + (c.f || 1), 0);
  let curX = 0;
  cells.forEach((cell, idx) => {
    const cw = (w * (cell.f || 1)) / totalFlex;
    const cx = x + curX;
    curX += cw;
    if (idx > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(cx, y + 14, 1, h - 28);
    }
    drawText(ctx, cell.k, cx + 12, y + 26, {
      size: 12,
      color: COLORS.muted,
      ls: 1.2
    });
    const valSize = fitFontSize(
      ctx,
      cell.v,
      cw - 20,
      cell.big || 18,
      10,
      cell.weight || 600,
      cell.fam || FONT_HUD,
      0.5
    );
    drawText(ctx, cell.v, cx + 12, y + (cell.big ? 62 : 58), {
      size: valSize,
      weight: cell.weight || 600,
      fam: cell.fam || FONT_HUD,
      color: cell.color || COLORS.white,
      ls: 0.5
    });
  });
}

function drawVerticalStubTitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  topY: number,
  botY: number,
  color: string
) {
  const span = botY - topY;
  const size = fitFontSize(ctx, text, span, 70, 26, 900, FONT_DISPLAY, 2);
  ctx.save();
  ctx.translate(cx, topY + span / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  drawText(ctx, text, 0, size * 0.36, {
    size,
    weight: 900,
    fam: FONT_DISPLAY,
    color,
    align: 'center',
    ls: 2
  });
  ctx.restore();
}

function drawTopHeaderBar(ctx: CanvasRenderingContext2D, es: boolean) {
  drawCenteredImage(ctx, loadedHoloAssets.summitIcon, 58, 58, 44, 40);
  drawText(ctx, 'SPATIALGINEERS SUMMIT 2026', 92, 68, {
    size: 19,
    weight: 700,
    color: COLORS.white,
    ls: 1
  });
  drawText(
    ctx,
    es ? '11–12 DIC · DÍA 3 ENE 2027' : 'DEC 11–12 · DAY 3 JAN 2027',
    STUB_DIVIDER_X - 24,
    68,
    {
      size: 14,
      color: COLORS.muted,
      align: 'right',
      ls: 1.2
    }
  );
  ctx.save();
  ctx.shadowColor = 'rgba(253,204,13,0.8)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = COLORS.y;
  ctx.fillRect(36, 88, STUB_DIVIDER_X - 60, 2);
  ctx.restore();
}

function drawBottomFooterBar(
  ctx: CanvasRenderingContext2D,
  leftText: string,
  serial: string,
  leftColor = COLORS.white
) {
  const rightX = STUB_DIVIDER_X - 24;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(36, 600, STUB_DIVIDER_X - 60, 1);
  drawText(ctx, truncateText(ctx, leftText, 300, 14, FONT_HUD, 600), 36, 636, {
    size: 14,
    weight: 600,
    fam: FONT_HUD,
    color: leftColor,
    ls: 1.2
  });
  drawText(ctx, 'summit.spatialgineers.com', (36 + rightX) / 2 + 40, 636, {
    size: 15,
    fam: FONT_MONO,
    color: COLORS.cyan,
    align: 'center'
  });
  drawText(ctx, `N.º ${serial}`, rightX, 636, {
    size: 15,
    fam: FONT_MONO,
    color: COLORS.cyan,
    align: 'right'
  });
}

export interface HoloCardCredential {
  role: CreatorRoleId;
  status: CredentialStatus;
  name: string;
  handle?: string;
  title?: string;
  org?: string;
  topic?: string;
  pillar?: PillarUpperKey;
}

export interface HoloCardDrawOptions {
  cred: HoloCardCredential;
  es: boolean;
  accent?: string;
  serial?: string;
  code?: string;
  passTier?: PassTier;
  passStatus?: PassStatus;
  xp?: number;
  rank?: string;
  portrait?: HTMLImageElement | null;
  fit?: 'contain' | 'cover';
  qr?: HTMLImageElement | null;
  foil?: number;
  sheen?: number;
}

function buildRoleLayoutSpec(opts: HoloCardDrawOptions) {
  const { cred, es } = opts;
  const pInfo = cred.pillar ? PILLAR_CARD_INFO[cred.pillar] : null;
  const inReview = cred.status === 'review';
  const displayName =
    (cred.name || '').trim().toUpperCase() ||
    (cred.role === 'sponsor'
      ? es
        ? '[TU MARCA]'
        : '[YOUR BRAND]'
      : es
      ? '[NOMBRE APELLIDO]'
      : '[FULL NAME]');
  const day2Time = pInfo?.day2Time;
  const titleOrg = [cred.title, cred.org]
    .map((s) => (s || '').trim())
    .filter(Boolean)
    .join(' · ');

  if (cred.role === 'visitor') {
    const isShowcase = opts.passTier === 'SHOWCASE';
    const isConfirmedDay3 = isShowcase && opts.passStatus === 'CONFIRMED';
    return {
      chip: isConfirmedDay3
        ? es
          ? 'INVITADO DÍA 3'
          : 'DAY 3 GUEST'
        : isShowcase
        ? es
          ? 'DÍA 3 SOLICITADO'
          : 'DAY 3 REQUESTED'
        : es
        ? 'CONFIRMADO'
        : 'CONFIRMED',
      eyebrow: isShowcase
        ? es
          ? 'SGX PASS · DÍA 3 PRESENCIAL'
          : 'SGX PASS · DAY 3 IN-PERSON'
        : es
        ? 'SGX PASS · DIGITAL GLOBAL'
        : 'SGX PASS · GLOBAL DIGITAL',
      name: displayName,
      line2: titleOrg || opts.rank || (es ? 'Creador del Summit' : 'Summit creator'),
      handle: cred.handle || '',
      blockLabel: es ? 'AFINIDAD' : 'AFFINITY',
      blockWord: pInfo ? pInfo.key : es ? 'POR ELEGIR' : 'TO PICK',
      blockText: pInfo ? pInfo.line[es ? 'es' : 'en'] : '',
      cells: [
        {
          k: es ? 'DÍAS 1–2' : 'DAYS 1–2',
          v: es ? '11–12 DIC' : 'DEC 11–12',
          weight: 700,
          fam: FONT_DISPLAY,
          color: COLORS.y,
          big: 19,
          f: 0.95
        },
        {
          k: es ? 'DÍA 3' : 'DAY 3',
          v: isConfirmedDay3 ? (es ? 'ENE 2027' : 'JAN 2027') : es ? 'POR INVITACIÓN' : 'BY INVITATION',
          f: 1.1
        },
        {
          k: 'XP',
          v: (opts.xp ?? 0).toLocaleString('es-PR'),
          color: COLORS.cyan,
          fam: FONT_MONO,
          weight: 400,
          big: 19,
          f: 0.9
        }
      ],
      stub: es ? 'CREADOR' : 'CREATOR',
      myDays: isConfirmedDay3 ? (['d1', 'd2', 'd3'] as const) : (['d1', 'd2'] as const)
    };
  }

  if (cred.role === 'speaker') {
    return {
      chip: inReview ? (es ? 'EN REVISIÓN' : 'IN REVIEW') : es ? 'CONFIRMADO' : 'CONFIRMED',
      eyebrow: inReview
        ? es
          ? 'SPEAKER · EN REVISIÓN'
          : 'SPEAKER · IN REVIEW'
        : es
        ? 'SPEAKER CONFIRMADO'
        : 'CONFIRMED SPEAKER',
      name: displayName,
      line2: titleOrg || (es ? 'Cargo · Organización' : 'Title · Organization'),
      handle: cred.handle || '',
      blockLabel: es ? 'MISIÓN' : 'MISSION',
      blockWord: es ? 'CHARLA' : 'TALK',
      blockText: (cred.topic || '').trim() || pickLang(SUMMIT_DAYS.d2.long, es),
      cells: [
        {
          k: pickLang(SUMMIT_DAYS.d2.n, es),
          v: pickLang(SUMMIT_DAYS.d2.date, es),
          weight: 700,
          fam: FONT_DISPLAY,
          color: COLORS.y,
          big: 19,
          f: 0.9
        },
        {
          k: pickLang(SUMMIT_DAYS.d2.mode, es),
          v: pickLang(SUMMIT_DAYS.d2.what, es),
          f: 0.95
        },
        {
          k: day2Time ? (es ? 'HORA' : 'TIME') : es ? 'HORARIO' : 'HOURS',
          v: day2Time || SUMMIT_DAYS.d2.hours,
          color: COLORS.cyan,
          fam: FONT_MONO,
          weight: 400,
          big: 17,
          f: 1.35
        }
      ],
      stub: 'SPEAKER',
      myDays: ['d2'] as const
    };
  }

  if (cred.role === 'initiate') {
    return {
      chip: 'PRE-SHOWCASE',
      eyebrow: 'SGX GUILD · PRE-SHOWCASE',
      name: displayName,
      line2: ['Spatialgineer Initiate', (cred.title || '').trim()].filter(Boolean).join(' · '),
      handle: cred.handle || '',
      blockLabel: es ? 'PORTAFOLIO' : 'PORTFOLIO',
      blockWord:
        (cred.topic || '').trim().toUpperCase() ||
        (es ? 'PORTAFOLIO INTERACTIVO' : 'INTERACTIVE PORTFOLIO'),
      blockText: es
        ? '8 minutos en vivo. SGX Ranked Trials, Temporada 1.'
        : '8 minutes live. SGX Ranked Trials, Season 1.',
      cells: [
        {
          k: pickLang(SUMMIT_DAYS.d1.n, es),
          v: pickLang(SUMMIT_DAYS.d1.date, es),
          weight: 700,
          fam: FONT_DISPLAY,
          color: COLORS.y,
          big: 19,
          f: 0.9
        },
        { k: 'SGX GUILD', v: 'PRE-SHOWCASE', f: 0.95 },
        {
          k: es ? 'HORA' : 'TIME',
          v: '2:30–4:00 PM',
          color: COLORS.cyan,
          fam: FONT_MONO,
          weight: 400,
          big: 17,
          f: 1.35
        }
      ],
      stub: 'INITIATE',
      myDays: ['d1'] as const
    };
  }

  if (cred.role === 'press') {
    return {
      chip: inReview ? (es ? 'EN REVISIÓN' : 'IN REVIEW') : es ? 'ACREDITADO' : 'ACCREDITED',
      eyebrow: inReview
        ? es
          ? 'PRENSA · EN REVISIÓN'
          : 'PRESS · IN REVIEW'
        : es
        ? 'PRENSA ACREDITADA'
        : 'ACCREDITED PRESS',
      name: displayName,
      line2: titleOrg || (es ? 'Cargo · Medio' : 'Title · Outlet'),
      handle: cred.handle || '',
      blockLabel: es ? 'COBERTURA' : 'COVERAGE',
      blockWord: (cred.topic || '').trim().toUpperCase() || (es ? 'PRENSA' : 'PRESS'),
      blockText: es
        ? 'Días 1 y 2 por YouTube Live. Día 3 presencial en enero 2027.'
        : 'Days 1 and 2 on YouTube Live. Day 3 in-person in Jan 2027.',
      cells: [
        {
          k: es ? 'DÍAS 1–2' : 'DAYS 1–2',
          v: 'YOUTUBE LIVE',
          weight: 700,
          fam: FONT_DISPLAY,
          color: COLORS.y,
          big: 17,
          f: 1.05
        },
        { k: pickLang(SUMMIT_DAYS.d3.n, es), v: es ? 'ENE 2027' : 'JAN 2027', f: 0.9 },
        {
          k: es ? 'ACCESO' : 'ACCESS',
          v: es ? '3 DÍAS' : '3 DAYS',
          color: COLORS.cyan,
          fam: FONT_MONO,
          weight: 400,
          big: 18,
          f: 0.9
        }
      ],
      stub: es ? 'PRENSA' : 'PRESS',
      myDays: ['d1', 'd2', 'd3'] as const
    };
  }

  // Sponsor
  return {
    chip: inReview ? (es ? 'EN REVISIÓN' : 'IN REVIEW') : 'SPONSOR',
    eyebrow: inReview
      ? es
        ? 'SPONSOR · EN REVISIÓN'
        : 'SPONSOR · IN REVIEW'
      : es
      ? 'AUSPICIADOR OFICIAL'
      : 'OFFICIAL SPONSOR',
    name: displayName,
    line2:
      (cred.handle || '').trim() ||
      (es ? 'Auspiciador oficial del Summit' : 'Official Summit sponsor'),
    handle: '',
    blockLabel: es ? 'EXPERIENCIA' : 'EXPERIENCE',
    blockWord: '',
    blockText: (cred.topic || '').trim() || `The ${(cred.name || '').trim() || 'Brand'} Showcase`,
    cells: [
      {
        k: es ? 'NIVEL' : 'LEVEL',
        v: 'SPONSOR',
        weight: 700,
        fam: FONT_DISPLAY,
        color: COLORS.y,
        big: 20
      },
      { k: es ? 'AUSPICIO' : 'PARTNER', v: es ? 'OFICIAL' : 'OFFICIAL' },
      {
        k: es ? 'EN VIVO' : 'LIVE',
        v: es ? '11–12 DIC' : 'DEC 11–12',
        color: COLORS.cyan,
        fam: FONT_MONO,
        weight: 400
      }
    ],
    stub: 'SPONSOR',
    myDays: [] as const
  };
}

export function drawCardFront(ctx: CanvasRenderingContext2D, opts: HoloCardDrawOptions) {
  const { es } = opts;
  const isSponsor = opts.cred.role === 'sponsor';
  const isInitiate = opts.cred.role === 'initiate';
  const foil = opts.foil ?? 0.7;
  const layout = buildRoleLayoutSpec(opts);

  ctx.save();
  drawCardBaseShell(ctx, foil);
  drawTopHeaderBar(ctx, es);

  // Left Portrait Window
  ctx.save();
  pathChamferRect(ctx, PORTRAIT_BOX.x, PORTRAIT_BOX.y, PORTRAIT_BOX.w, PORTRAIT_BOX.h, 14);
  ctx.clip();
  ctx.fillStyle = '#090909';
  ctx.fillRect(PORTRAIT_BOX.x, PORTRAIT_BOX.y, PORTRAIT_BOX.w, PORTRAIT_BOX.h);
  fillWatermarkPattern(ctx, PORTRAIT_BOX.x, PORTRAIT_BOX.y, PORTRAIT_BOX.w, PORTRAIT_BOX.h, 0.8);

  const portrait = opts.portrait;
  if (portrait && (portrait.naturalWidth || portrait.width)) {
    if (isSponsor) {
      drawCenteredImage(
        ctx,
        portrait,
        PORTRAIT_BOX.x + PORTRAIT_BOX.w / 2,
        PORTRAIT_BOX.y + PORTRAIT_BOX.h / 2 - 10,
        PORTRAIT_BOX.w * 0.76,
        PORTRAIT_BOX.h * 0.66
      );
    } else {
      drawCenteredImage(
        ctx,
        portrait,
        PORTRAIT_BOX.x + PORTRAIT_BOX.w / 2,
        PORTRAIT_BOX.y + PORTRAIT_BOX.h / 2 + 8,
        PORTRAIT_BOX.w * 0.86,
        PORTRAIT_BOX.h * 0.86
      );
    }
  } else {
    drawCenteredImage(
      ctx,
      loadedHoloAssets.gearG,
      PORTRAIT_BOX.x + PORTRAIT_BOX.w / 2,
      PORTRAIT_BOX.y + PORTRAIT_BOX.h / 2 - 24,
      260,
      260,
      0.5
    );
  }
  ctx.restore();

  pathChamferRect(
    ctx,
    PORTRAIT_BOX.x + 0.5,
    PORTRAIT_BOX.y + 0.5,
    PORTRAIT_BOX.w - 1,
    PORTRAIT_BOX.h - 1,
    14
  );
  ctx.strokeStyle = 'rgba(253,204,13,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Status Chip inside portrait window
  const chipW = measureTextWidth(ctx, layout.chip, 13, 600, FONT_HUD, 1.4) + 20;
  ctx.fillStyle = COLORS.y;
  ctx.fillRect(PORTRAIT_BOX.x + 14, PORTRAIT_BOX.y + 14, chipW, 25);
  drawText(ctx, layout.chip, PORTRAIT_BOX.x + 24, PORTRAIT_BOX.y + 31, {
    size: 13,
    weight: 600,
    fam: FONT_HUD,
    color: '#050505',
    ls: 1.4
  });

  if (isInitiate) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 8;
    drawCenteredImage(
      ctx,
      loadedHoloAssets.guild,
      PORTRAIT_BOX.x + PORTRAIT_BOX.w - 36,
      PORTRAIT_BOX.y + 34,
      40,
      40
    );
    ctx.restore();
  }

  ctx.save();
  ctx.shadowColor = 'rgba(253,204,13,0.9)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.y;
  ctx.fillRect(PORTRAIT_BOX.x + 14, PORTRAIT_BOX.y + PORTRAIT_BOX.h - 3, PORTRAIT_BOX.w - 28, 3);
  ctx.restore();

  // Pillar Badge directly below portrait window
  drawText(ctx, es ? 'PILAR' : 'PILLAR', PORTRAIT_BOX.x, 562, {
    size: 12,
    color: COLORS.muted,
    ls: 1.2
  });
  const pillarKey = opts.cred.pillar;
  if (pillarKey && PILLAR_CARD_INFO[pillarKey]) {
    drawCenteredImage(ctx, loadedHoloAssets[pillarKey], PORTRAIT_BOX.x + 72, 552, 36, 36);
    drawText(
      ctx,
      truncateText(
        ctx,
        PILLAR_CARD_INFO[pillarKey].id,
        PORTRAIT_BOX.w - 100,
        15,
        FONT_MONO
      ),
      PORTRAIT_BOX.x + 98,
      562,
      {
        size: 15,
        fam: FONT_MONO,
        color: COLORS.cyan
      }
    );
  } else {
    drawText(ctx, es ? 'SGX · 6 PILARES' : 'SGX · 6 PILLARS', PORTRAIT_BOX.x + 62, 562, {
      size: 15,
      fam: FONT_MONO,
      color: COLORS.cyan
    });
  }

  // Right Data Column
  const colX = PORTRAIT_BOX.x + PORTRAIT_BOX.w + 28;
  const colEnd = STUB_DIVIDER_X - 24;
  const colW = colEnd - colX;

  drawCenteredImage(ctx, loadedHoloAssets.bolt, colX + 12, 128, 26, 26);
  drawText(ctx, layout.eyebrow, colX + 32, 136, {
    size: fitFontSize(ctx, layout.eyebrow, colW - 32, 15, 10, 600, FONT_HUD, 2),
    weight: 600,
    fam: FONT_HUD,
    color: COLORS.y,
    ls: 2
  });
  drawText(ctx, layout.name, colX, 184, {
    size: fitFontSize(ctx, layout.name, colW, 38, 18, 900),
    weight: 900,
    color: COLORS.white
  });
  drawText(ctx, truncateText(ctx, layout.line2, colW, 17, FONT_BODY), colX, 214, {
    size: 17,
    fam: FONT_BODY,
    color: COLORS.soft
  });
  if (layout.handle) {
    drawText(ctx, truncateText(ctx, layout.handle, colW, 15, FONT_MONO), colX, 240, {
      size: 15,
      fam: FONT_MONO,
      color: COLORS.cyan
    });
  }

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(colX, 260, colW, 1);
  drawText(ctx, layout.blockLabel, colX, 290, {
    size: 13,
    color: COLORS.muted,
    ls: 1.6
  });

  if (layout.blockWord) {
    const bwSize = fitFontSize(ctx, layout.blockWord, colW, 36, 18, 900);
    ctx.save();
    ctx.shadowColor = 'rgba(253,204,13,0.45)';
    ctx.shadowBlur = 14;
    drawText(
      ctx,
      truncateText(ctx, layout.blockWord, colW, bwSize, FONT_DISPLAY, 900),
      colX,
      336,
      {
        size: bwSize,
        weight: 900,
        color: COLORS.y,
        ls: 1
      }
    );
    ctx.restore();
    wrapTextLines(ctx, layout.blockText, colW, 2, 17, FONT_BODY).forEach((line, idx) =>
      drawText(ctx, line, colX, 368 + idx * 22, {
        size: 17,
        fam: FONT_BODY,
        color: COLORS.soft
      })
    );
  } else {
    wrapTextLines(ctx, layout.blockText, colW, 3, 22, FONT_BODY, 600).forEach((line, idx) =>
      drawText(ctx, line, colX, 322 + idx * 28, {
        size: 22,
        fam: FONT_BODY,
        weight: 600,
        color: COLORS.white
      })
    );
  }

  drawCellsBox(ctx, colX, 412, colW, 92, layout.cells);

  const liveLine = es
    ? 'GRATIS · EN VIVO POR YOUTUBE LIVE'
    : 'FREE · LIVE ON YOUTUBE LIVE';
  drawText(ctx, liveLine, colX, 562, {
    size: fitFontSize(ctx, liveLine, colW, 13, 9, 600, FONT_HUD, 1.2),
    weight: 600,
    fam: FONT_HUD,
    color: COLORS.white,
    ls: 1.2
  });

  drawBottomFooterBar(ctx, '#SGXSUMMIT2026', opts.serial || '001');
  drawVerticalStubTitle(ctx, layout.stub, STUB_TEXT_X, 140, 426, COLORS.y);
  drawMetallicProductionPlate(
    ctx,
    es,
    STUB_DIVIDER_X + 40,
    440,
    CARD_W - STUB_DIVIDER_X - 56,
    178
  );
  drawHoloFoilOverlay(ctx, foil, opts.sheen);
  ctx.restore();
}

export function drawCardBack(ctx: CanvasRenderingContext2D, opts: HoloCardDrawOptions) {
  const { es } = opts;
  const foil = opts.foil ?? 0.7;
  const layout = buildRoleLayoutSpec(opts);

  ctx.save();
  drawCardBaseShell(ctx, foil);

  if (opts.qr) {
    pathChamferRect(ctx, 200 - 236 / 2 - 14, 300 - 236 / 2 - 14, 264, 264, 14);
    ctx.fillStyle = '#fdcc0d';
    ctx.fill();
    ctx.save();
    ctx.shadowColor = 'rgba(253,204,13,0.55)';
    ctx.shadowBlur = 30;
    pathChamferRect(ctx, 200 - 236 / 2 - 14, 300 - 236 / 2 - 14, 264, 264, 14);
    ctx.strokeStyle = COLORS.y;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.drawImage(opts.qr, 200 - 236 / 2, 300 - 236 / 2, 236, 236);
    drawText(
      ctx,
      es ? 'TU QR · ENTRADA Y NETWORKING' : 'YOUR QR · ENTRANCE & NETWORKING',
      200,
      152,
      {
        size: 12,
        weight: 600,
        fam: FONT_HUD,
        color: COLORS.cyan,
        align: 'center',
        ls: 1.4
      }
    );
    if (opts.code) {
      drawText(ctx, opts.code, 200, 470, {
        size: 16,
        fam: FONT_MONO,
        color: COLORS.white,
        align: 'center',
        ls: 1
      });
    }
  } else {
    drawCenteredImage(ctx, loadedHoloAssets.gear, 200, 300, 400, 400, 0.95);
    drawCenteredImage(ctx, loadedHoloAssets.summitIcon, 200, 300, 128, 128);
  }

  drawText(ctx, es ? '11–12 DIC 2026 · ENE 2027' : 'DEC 11–12, 2026 · JAN 2027', 200, 568, {
    size: 17,
    weight: 700,
    color: COLORS.y,
    align: 'center',
    ls: 1
  });
  drawText(ctx, es ? 'YOUTUBE LIVE · DÍA 3 POR ANUNCIAR' : 'YOUTUBE LIVE · DAY 3 TBA', 200, 596, {
    size: 12,
    color: COLORS.muted,
    align: 'center',
    ls: 1.2
  });

  const progX = 420;
  const progEnd = STUB_DIVIDER_X - 24;
  drawCenteredImage(ctx, loadedHoloAssets.summitType, progX + 105, 88, 210, 80);
  drawCenteredImage(ctx, loadedHoloAssets.bolt, progX + 10, 152, 22, 22);
  drawText(ctx, es ? 'PROGRAMA' : 'PROGRAM', progX + 28, 160, {
    size: 15,
    weight: 700,
    color: COLORS.y,
    ls: 2
  });

  (['d1', 'd2', 'd3'] as const).forEach((dayKey, idx) => {
    const info = SUMMIT_DAYS[dayKey];
    const rowY = 184 + idx * 92;
    const isMyDay = (layout.myDays as readonly string[]).includes(dayKey);
    pathChamferRect(ctx, progX - 10, rowY - 4, progEnd - progX + 20, 82, 8);
    ctx.fillStyle = isMyDay ? 'rgba(30,24,4,0.9)' : 'rgba(10,10,10,0.72)';
    ctx.fill();
    if (isMyDay) {
      ctx.strokeStyle = 'rgba(253,204,13,0.7)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    drawText(ctx, pickLang(info.n, es), progX, rowY + 22, {
      size: 14,
      fam: FONT_MONO,
      color: COLORS.cyan
    });
    drawText(
      ctx,
      `${pickLang(info.date, es)} · ${pickLang(info.mode, es)}`,
      progX + 66,
      rowY + 22,
      {
        size: 15,
        weight: 600,
        fam: FONT_HUD,
        ls: 0.8
      }
    );
    drawText(ctx, info.hours, progEnd, rowY + 22, {
      size: 13,
      fam: FONT_MONO,
      color: COLORS.cyan,
      align: 'right'
    });
    if (isMyDay) {
      drawText(ctx, es ? 'TU DÍA' : 'YOUR DAY', progX, rowY + 70, {
        size: 11,
        weight: 600,
        fam: FONT_HUD,
        color: COLORS.y,
        ls: 1.4
      });
    }
    wrapTextLines(ctx, pickLang(info.long, es), progEnd - progX - 66, 2, 15, FONT_BODY).forEach(
      (line, lIdx) =>
        drawText(ctx, line, progX + 66, rowY + 46 + lIdx * 20, {
          size: 15,
          fam: FONT_BODY,
          color: COLORS.soft
        })
    );
  });

  drawText(
    ctx,
    es ? 'GRATIS · EN VIVO POR YOUTUBE LIVE' : 'FREE · LIVE ON YOUTUBE LIVE',
    progX,
    488,
    {
      size: 14,
      weight: 600,
      fam: FONT_HUD,
      color: COLORS.white,
      ls: 1.2
    }
  );
  drawText(
    ctx,
    es ? 'Día 3 por invitación y cupo limitado.' : 'Day 3 by invitation, limited capacity.',
    progX,
    514,
    {
      size: 14,
      fam: FONT_BODY,
      color: COLORS.soft
    }
  );
  drawText(ctx, '#SpatialgineersSummit', progX, 542, {
    size: 14,
    weight: 600,
    fam: FONT_HUD,
    color: COLORS.y,
    ls: 1.2
  });

  drawBottomFooterBar(ctx, `${layout.stub} · ${layout.name}`, opts.serial || '001', COLORS.muted);
  drawVerticalStubTitle(ctx, 'SUMMIT 2026', STUB_TEXT_X, 140, 426, COLORS.y);
  drawMetallicProductionPlate(
    ctx,
    es,
    STUB_DIVIDER_X + 40,
    440,
    CARD_W - STUB_DIVIDER_X - 56,
    178
  );
  drawHoloFoilOverlay(ctx, foil, opts.sheen);
  ctx.restore();
}

export type HoloStudioFormat = 'badge' | 'post' | 'story';

export function renderHoloFormatCanvas(
  drawCardFn: (ctx: CanvasRenderingContext2D) => void,
  format: HoloStudioFormat,
  opts: {
    es: boolean;
    accent: string;
    headline: string;
    backdrop: number;
    scale?: number;
  }
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  if (format === 'badge') {
    const sc = opts.scale || 1;
    canvas.width = CARD_W * sc;
    canvas.height = CARD_H * sc;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(sc, sc);
    drawCardFn(ctx);
    return canvas;
  }

  const W = 1080;
  const H = format === 'post' ? 1350 : 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#0b0d12');
  bgGrad.addColorStop(1, '#050505');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  if (opts.backdrop === 0) {
    ctx.strokeStyle = 'rgba(0,221,255,0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  } else if (opts.backdrop === 1) {
    for (let i = 0; i < 160; i++) {
      const px = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const py = (Math.sin(i * 78.233) * 12345.6789) % 1;
      ctx.fillStyle = `rgba(255,255,255,${0.2 + Math.abs(px) * 0.6})`;
      ctx.fillRect(Math.abs(px) * W, Math.abs(py) * H, 2, 2);
    }
  } else {
    ctx.strokeStyle = hexAlpha(opts.accent, 0.12);
    ctx.lineWidth = 2;
    for (let x = -H; x < W; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + H, 0);
      ctx.stroke();
    }
  }

  const rad = ctx.createRadialGradient(W / 2, H * 0.46, 40, W / 2, H * 0.46, W * 0.8);
  rad.addColorStop(0, hexAlpha(opts.accent, 0.35));
  rad.addColorStop(1, hexAlpha(opts.accent, 0));
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FDCC0D';
  ctx.font = `800 46px ${FONT_DISPLAY}`;
  ctx.fillText('SPATIALGINEERS SUMMIT 2026', W / 2, format === 'post' ? 120 : 220);

  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = `400 26px ${FONT_MONO}`;
  ctx.fillText(
    opts.es
      ? '11–12 DIC · YOUTUBE LIVE · DÍA 3 PRESENCIAL ENE 2027'
      : 'DEC 11–12 · YOUTUBE LIVE · DAY 3 IN-PERSON JAN 2027',
    W / 2,
    format === 'post' ? 170 : 272
  );

  const cardDrawW = W - 120;
  const cardRatio = cardDrawW / CARD_W;
  const cardDrawH = CARD_H * cardRatio;
  const cardTopY = H / 2 - cardDrawH / 2 + (format === 'post' ? 10 : 0);

  const hiResCard = document.createElement('canvas');
  hiResCard.width = Math.round(cardDrawW * 2);
  hiResCard.height = Math.round(cardDrawH * 2);
  const cardCtx = hiResCard.getContext('2d')!;
  cardCtx.scale((cardDrawW * 2) / CARD_W, (cardDrawH * 2) / CARD_H);
  drawCardFn(cardCtx);

  ctx.save();
  ctx.translate(W / 2, cardTopY + cardDrawH / 2);
  ctx.rotate(-0.035);
  ctx.shadowColor = hexAlpha(opts.accent, 0.45);
  ctx.shadowBlur = 70;
  ctx.shadowOffsetY = 24;
  ctx.drawImage(hiResCard, -cardDrawW / 2, -cardDrawH / 2, cardDrawW, cardDrawH);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 54px ${FONT_DISPLAY}`;
  ctx.fillText(opts.headline, W / 2, cardTopY + cardDrawH + (format === 'post' ? 130 : 220));

  ctx.fillStyle = '#00DDFF';
  ctx.font = `400 30px ${FONT_MONO}`;
  ctx.fillText(
    'summit.spatialgineers.com · #SpatialgineersSummit',
    W / 2,
    H - (format === 'post' ? 70 : 200)
  );
  ctx.textAlign = 'left';
  return canvas;
}
