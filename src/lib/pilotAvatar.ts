import type {
  PilotChestStyle,
  PilotColors,
  PilotConfig,
  PilotEyelidId,
  PilotInkId,
  PilotParts,
  PilotPlateId,
  PilotRelicId
} from '../types/sgx';

export interface LocalizedOption<T = string> {
  id: T;
  es: string;
  en: string;
}

export const PILOT_INK_OPTIONS: LocalizedOption<PilotInkId>[] = [
  { id: 'tone', es: 'Grabado', en: 'Etched' },
  { id: 'trim', es: 'Acento', en: 'Accent' },
  { id: 'glow', es: 'Luz', en: 'Light' }
];

export const PILOT_RELIC_OPTIONS: LocalizedOption<PilotRelicId>[] = [
  { id: 'none', es: 'Sin emblema extra', en: 'No extra emblem' },
  { id: 'back', es: 'Núcleo en la espalda', en: 'Back core' },
  { id: 'orbit', es: 'Compañero', en: 'Companion' },
  { id: 'antenna', es: 'Punta de antena', en: 'Antenna tip' }
];

export const PILOT_CHEST_STYLE_OPTIONS: LocalizedOption<PilotChestStyle>[] = [
  { id: 'gear', es: 'Logo en el engrane', en: 'Logo on the gear' },
  { id: 'big', es: 'Pilar grande al centro', en: 'Big pillar in the middle' }
];

export const HEADGEAR_SOCKETS = [1, 2, 9];
export const HEADGEAR_TOP_BUTTON = [3, 4];

export const PILOT_TOGGLEABLE_PARTS: LocalizedOption<keyof PilotParts>[] = [
  { id: 'headDecor', es: 'Banda de la cabeza', en: 'Head band' },
  { id: 'sideDiscs', es: 'Discos laterales', en: 'Side discs' },
  { id: 'chestDecor', es: 'Detalles del pecho', en: 'Chest marks' }
];

export const DEFAULT_PILOT_PARTS: PilotParts = {
  ears: true,
  mask: true,
  nose: true,
  headDecor: true,
  sideDiscs: true,
  chestDecor: true
};

export const PILOT_HEADGEAR_OPTIONS: { es: string; en: string }[] = [
  { es: 'Nada', en: 'None' },
  { es: 'Audífonos', en: 'Headphones' },
  { es: 'Headset con mic', en: 'Headset + mic' },
  { es: 'Antena', en: 'Antenna' },
  { es: 'Antena rayo SGX', en: 'SGX bolt antenna' },
  { es: 'Halo', en: 'Halo' },
  { es: 'Halo engranaje SGX', en: 'SGX gear halo' },
  { es: 'Aletas mecha', en: 'Mech fins' },
  { es: 'Diadema LED', en: 'LED headband' },
  { es: 'Auricular rayo', en: 'Bolt earpiece' },
  { es: 'Ícono SGX flotante', en: 'Floating SGX icon' }
];

export const PILOT_VISOR_OPTIONS: { es: string; en: string }[] = [
  { es: 'Nada', en: 'None' },
  { es: 'VR clásico', en: 'Classic VR' },
  { es: 'VR slim', en: 'Slim VR' },
  { es: 'Gafas AR', en: 'AR glasses' },
  { es: 'Visor MR', en: 'MR visor' },
  { es: 'Visor gaming', en: 'Gaming visor' },
  { es: 'Goggles', en: 'Goggles' },
  { es: 'Banda LED', en: 'LED band' },
  { es: 'T-visor mecha', en: 'Mech T-visor' }
];

export const PILOT_TILE_OPTIONS: { size: number; es: string; en: string }[] = [
  { size: 0.085, es: 'Fino', en: 'Fine' },
  { size: 0.13, es: 'Medio', en: 'Medium' },
  { size: 0.2, es: 'Grande', en: 'Large' },
  { size: 0.32, es: 'XL', en: 'XL' }
];

export interface PilotPatternMeta {
  id: string;
  es: string;
  en: string;
  per?: number;
}

export const PILOT_PATTERN_OPTIONS: PilotPatternMeta[] = [
  { id: '', es: 'Liso', en: 'Plain' },
  { id: 'engranajes', es: 'Engranajes SGX', en: 'SGX gears', per: 4 },
  { id: 'engranaje-g', es: 'Engranaje G', en: 'G gear', per: 4 },
  { id: 'engranajes-entrelazados', es: 'Engranajes', en: 'Meshed gears', per: 2.5 },
  { id: 'rayos', es: 'Rayos SGX', en: 'SGX bolts', per: 3.5 },
  { id: 'panel-hud', es: 'Panel HUD', en: 'HUD panel', per: 4 },
  { id: 'holodeck', es: 'Holodeck', en: 'Holodeck', per: 4 },
  { id: 'red-de-energia', es: 'Red de energía', en: 'Energy grid', per: 4 },
  { id: 'lineas-de-energia', es: 'Líneas de energía', en: 'Energy lines', per: 4 },
  { id: 'circuito', es: 'Circuito', en: 'Circuit', per: 3 },
  { id: 'escudo-hex', es: 'Escudo hex', en: 'Hex shield', per: 5 },
  { id: 'zigzag', es: 'Zigzag SGX', en: 'SGX zigzag', per: 4 }
];

export function getEtchTextureUrl(patternId: string): string {
  return `/pilot/tex/etch/${patternId}.png`;
}

export function getPilotInkColor(config: PilotConfig): string {
  if (config.ink === 'glow') return config.colors.iris;
  if (config.ink === 'trim') return config.colors.trim;
  const num = parseInt(config.colors.shell.slice(1), 16);
  const rgb = [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  const delta = lum > 0.45 ? -0.34 : 0.24;
  return `#${rgb
    .map((c) =>
      Math.round(delta > 0 ? c + (255 - c) * delta : c * (1 + delta))
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
}

export const PILOT_EYELID_OPTIONS: {
  id: PilotEyelidId;
  node: string;
  es: string;
  en: string;
}[] = [
  { id: 'high', node: 'HIGH', es: 'High', en: 'High' },
  { id: 'mid', node: 'Mid', es: 'Medio', en: 'Mid' },
  { id: 'low', node: 'Low', es: 'Bajo', en: 'Low' },
  { id: 'sus', node: 'Sus', es: 'Sospechoso', en: 'Sus' },
  { id: 'chill', node: 'Chill', es: 'Chill', en: 'Chill' }
];

export interface PilotPlateMeta {
  id: PilotPlateId;
  es: string;
  en: string;
  src: string;
  color: string;
}

export const PILOT_PLATE_OPTIONS: PilotPlateMeta[] = [
  { id: 'STORY', es: 'Story', en: 'Story', src: '/holo/story.png', color: '#32527B' },
  { id: 'SHOWCASE', es: 'Showcase', en: 'Showcase', src: '/holo/showcase.png', color: '#00DDFF' },
  { id: 'SPARK', es: 'Spark', en: 'Spark', src: '/holo/spark.png', color: '#B87000' },
  { id: 'STAGE', es: 'Stage', en: 'Stage', src: '/holo/stage.png', color: '#FDCC0D' },
  { id: 'SYSTEM', es: 'System', en: 'System', src: '/holo/system.png', color: '#888888' },
  {
    id: 'SYNTHESIZE',
    es: 'Synthesize',
    en: 'Synthesize',
    src: '/holo/synthesize.png',
    color: '#FFFFFF'
  },
  {
    id: 'SGX',
    es: 'Logo del Summit',
    en: 'Summit logo',
    src: '/holo/summitIcon.png',
    color: '#FDCC0D'
  }
];

export function getPlateIconSrc(plateId: PilotPlateId): string {
  return PILOT_PLATE_OPTIONS.find((p) => p.id === plateId)?.src || '/holo/summitIcon.png';
}

export const PILOT_COLOR_CHANNELS: LocalizedOption<keyof PilotColors>[] = [
  { id: 'shell', es: 'Cuerpo', en: 'Body' },
  { id: 'trim', es: 'Detalles', en: 'Trim' },
  { id: 'joints', es: 'Articulaciones', en: 'Joints' },
  { id: 'mask', es: 'Antifaz', en: 'Mask' },
  { id: 'iris', es: 'Ojos', en: 'Eyes' },
  { id: 'shoes', es: 'Zapatos', en: 'Shoes' }
];

export const PILOT_PALETTE: string[] = [
  '#050505',
  '#1A1A1A',
  '#333333',
  '#5A5F66',
  '#888888',
  '#FFF9E2',
  '#FFFFFF',
  '#FDCC0D',
  '#FFBB00',
  '#B87000',
  '#FF4040',
  '#00DDFF',
  '#5D86C6',
  '#32527B'
];

export const PILOT_COLOR_NAMES: Record<string, [string, string]> = {
  '#050505': ['Negro SGX', 'SGX black'],
  '#1A1A1A': ['Grafito', 'Graphite'],
  '#333333': ['Gris oscuro', 'Dark gray'],
  '#5A5F66': ['Gris Highbot', 'Highbot gray'],
  '#888888': ['Plata', 'Silver'],
  '#FFF9E2': ['Marfil', 'Ivory'],
  '#FFFFFF': ['Blanco', 'White'],
  '#FDCC0D': ['Amarillo SGX', 'SGX yellow'],
  '#FFBB00': ['Ámbar', 'Amber'],
  '#B87000': ['Cobre SGX', 'SGX copper'],
  '#FF4040': ['Rojo Highbot', 'Highbot red'],
  '#00DDFF': ['Cian SGX', 'SGX cyan'],
  '#5D86C6': ['Azul SGX', 'SGX blue'],
  '#32527B': ['Azul profundo', 'Deep blue']
};

function makeBotConfig(
  overrides: Partial<PilotConfig> & {
    eyelid: PilotEyelidId;
    chest: PilotPlateId;
    colors: PilotColors;
  }
): PilotConfig {
  return {
    v: 2,
    back: 'SGX',
    pattern: '',
    ink: 'trim',
    tile: 1,
    headgear: 0,
    visor: 0,
    chestStyle: 'gear',
    relic: 'none',
    ...overrides,
    colors: { ...overrides.colors },
    parts: { ...DEFAULT_PILOT_PARTS, ...(overrides.parts || {}) }
  };
}

export interface PilotBotPreset {
  id: string;
  es: string;
  en: string;
  config: PilotConfig;
}

export const PILOT_BOT_PRESETS: PilotBotPreset[] = [
  {
    id: 'highbot',
    es: 'Highbot',
    en: 'Highbot',
    config: makeBotConfig({
      eyelid: 'high',
      chest: 'SGX',
      colors: {
        shell: '#5A5F66',
        trim: '#1A1A1A',
        joints: '#1A1A1A',
        mask: '#050505',
        iris: '#FF4040',
        shoes: '#5A5F66'
      }
    })
  },
  {
    id: 'narrador',
    es: 'Narrador · Story',
    en: 'Storyteller · Story',
    config: makeBotConfig({
      eyelid: 'mid',
      chest: 'STORY',
      relic: 'back',
      colors: {
        shell: '#32527B',
        trim: '#FFF9E2',
        joints: '#1A1A1A',
        mask: '#050505',
        iris: '#00DDFF',
        shoes: '#FFF9E2'
      }
    })
  },
  {
    id: 'curador',
    es: 'Curador · Showcase',
    en: 'Curator · Showcase',
    config: makeBotConfig({
      eyelid: 'sus',
      chest: 'SHOWCASE',
      chestStyle: 'big',
      visor: 3,
      parts: { ...DEFAULT_PILOT_PARTS, chestDecor: false },
      colors: {
        shell: '#FFF9E2',
        trim: '#00DDFF',
        joints: '#1A1A1A',
        mask: '#050505',
        iris: '#00DDFF',
        shoes: '#00DDFF'
      }
    })
  },
  {
    id: 'gamer',
    es: 'Gamer · Spark',
    en: 'Gamer · Spark',
    config: makeBotConfig({
      eyelid: 'chill',
      chest: 'SPARK',
      relic: 'orbit',
      headgear: 2,
      visor: 5,
      colors: {
        shell: '#1A1A1A',
        trim: '#B87000',
        joints: '#050505',
        mask: '#050505',
        iris: '#FDCC0D',
        shoes: '#B87000'
      },
      pattern: 'rayos',
      ink: 'trim',
      tile: 2
    })
  },
  {
    id: 'performer',
    es: 'Performer · Stage',
    en: 'Performer · Stage',
    config: makeBotConfig({
      eyelid: 'high',
      chest: 'STAGE',
      relic: 'back',
      headgear: 1,
      colors: {
        shell: '#050505',
        trim: '#FDCC0D',
        joints: '#1A1A1A',
        mask: '#050505',
        iris: '#FDCC0D',
        shoes: '#FDCC0D'
      },
      pattern: 'escudo-hex',
      ink: 'glow',
      tile: 1
    })
  },
  {
    id: 'ingeniero',
    es: 'Ingeniero · System',
    en: 'Engineer · System',
    config: makeBotConfig({
      eyelid: 'low',
      chest: 'SYSTEM',
      relic: 'antenna',
      visor: 8,
      colors: {
        shell: '#888888',
        trim: '#00DDFF',
        joints: '#333333',
        mask: '#1A1A1A',
        iris: '#00DDFF',
        shoes: '#333333'
      },
      pattern: 'circuito',
      ink: 'glow',
      tile: 2
    })
  },
  {
    id: 'conector',
    es: 'Conector · Synthesize',
    en: 'Connector · Synthesize',
    config: makeBotConfig({
      eyelid: 'mid',
      chest: 'SYNTHESIZE',
      chestStyle: 'big',
      headgear: 6,
      parts: { ...DEFAULT_PILOT_PARTS, chestDecor: false },
      colors: {
        shell: '#FFFFFF',
        trim: '#32527B',
        joints: '#1A1A1A',
        mask: '#1A1A1A',
        iris: '#00DDFF',
        shoes: '#32527B'
      },
      pattern: 'engranajes-entrelazados',
      ink: 'tone',
      tile: 1
    })
  },
  {
    id: 'gold',
    es: 'Creador Dorado',
    en: 'Golden Creator',
    config: makeBotConfig({
      eyelid: 'high',
      chest: 'SGX',
      relic: 'orbit',
      colors: {
        shell: '#FDCC0D',
        trim: '#050505',
        joints: '#050505',
        mask: '#050505',
        iris: '#00DDFF',
        shoes: '#050505'
      }
    })
  }
];

export const DEFAULT_PILOT_CONFIG: PilotConfig = PILOT_BOT_PRESETS[0].config;

export function clonePilotConfig(cfg: PilotConfig): PilotConfig {
  return {
    ...cfg,
    colors: { ...cfg.colors },
    parts: { ...cfg.parts }
  };
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function snapToPalette(color: string | undefined, palette: string[], fallback: string): string {
  if (!color || !HEX_RE.test(color)) return fallback;
  const upper = color.toUpperCase();
  if (palette.includes(upper)) return upper;
  const [r, g, b] = hexToRgb(upper);
  let best = fallback;
  let bestDist = Infinity;
  for (const cand of palette) {
    const [cr, cg, cb] = hexToRgb(cand);
    const d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = cand;
    }
  }
  return best;
}

export function normalizePilotConfig(raw: unknown, accent = '#FDCC0D'): PilotConfig {
  if (!raw || typeof raw !== 'object') return clonePilotConfig(DEFAULT_PILOT_CONFIG);
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 2) {
    // Migrate legacy config if present
    const base = clonePilotConfig(DEFAULT_PILOT_CONFIG);
    if (typeof obj.shellColor === 'string') {
      base.colors.shell = snapToPalette(obj.shellColor, PILOT_PALETTE, base.colors.shell);
    }
    if (typeof obj.trimColor === 'string') {
      base.colors.trim = snapToPalette(obj.trimColor, PILOT_PALETTE, base.colors.trim);
    }
    if (typeof obj.eyeColor === 'string') {
      base.colors.iris = snapToPalette(obj.eyeColor, PILOT_PALETTE, base.colors.iris);
    } else {
      base.colors.iris = snapToPalette(accent, PILOT_PALETTE, base.colors.iris);
    }
    return base;
  }

  const rawColors =
    obj.colors && typeof obj.colors === 'object'
      ? (obj.colors as Partial<PilotColors>)
      : ({} as Partial<PilotColors>);
  const rawParts =
    obj.parts && typeof obj.parts === 'object'
      ? (obj.parts as Partial<PilotParts>)
      : ({} as Partial<PilotParts>);

  const clampIdx = (val: unknown, max: number, def: number) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 && n < max ? Math.floor(n) : def;
  };

  return {
    v: 2,
    eyelid: PILOT_EYELID_OPTIONS.some((e) => e.id === obj.eyelid)
      ? (obj.eyelid as PilotEyelidId)
      : DEFAULT_PILOT_CONFIG.eyelid,
    chest: PILOT_PLATE_OPTIONS.some((p) => p.id === obj.chest)
      ? (obj.chest as PilotPlateId)
      : DEFAULT_PILOT_CONFIG.chest,
    back: PILOT_PLATE_OPTIONS.some((p) => p.id === obj.back)
      ? (obj.back as PilotPlateId)
      : DEFAULT_PILOT_CONFIG.back,
    colors: {
      shell: snapToPalette(rawColors.shell, PILOT_PALETTE, DEFAULT_PILOT_CONFIG.colors.shell),
      trim: snapToPalette(rawColors.trim, PILOT_PALETTE, DEFAULT_PILOT_CONFIG.colors.trim),
      joints: snapToPalette(rawColors.joints, PILOT_PALETTE, DEFAULT_PILOT_CONFIG.colors.joints),
      mask: snapToPalette(rawColors.mask, PILOT_PALETTE, DEFAULT_PILOT_CONFIG.colors.mask),
      iris: snapToPalette(rawColors.iris, PILOT_PALETTE, DEFAULT_PILOT_CONFIG.colors.iris),
      shoes: snapToPalette(rawColors.shoes, PILOT_PALETTE, DEFAULT_PILOT_CONFIG.colors.shoes)
    },
    pattern:
      typeof obj.pattern === 'string' && PILOT_PATTERN_OPTIONS.some((p) => p.id === obj.pattern)
        ? obj.pattern
        : '',
    ink: PILOT_INK_OPTIONS.some((i) => i.id === obj.ink) ? (obj.ink as PilotInkId) : 'trim',
    tile: clampIdx(obj.tile, PILOT_TILE_OPTIONS.length, 1),
    parts: {
      ears: true,
      mask: true,
      nose: true,
      headDecor: typeof rawParts.headDecor === 'boolean' ? rawParts.headDecor : true,
      sideDiscs: typeof rawParts.sideDiscs === 'boolean' ? rawParts.sideDiscs : true,
      chestDecor: typeof rawParts.chestDecor === 'boolean' ? rawParts.chestDecor : true
    },
    headgear: clampIdx(obj.headgear, PILOT_HEADGEAR_OPTIONS.length, 0),
    visor: clampIdx(obj.visor, PILOT_VISOR_OPTIONS.length, 0),
    chestStyle: obj.chestStyle === 'big' ? 'big' : 'gear',
    relic: PILOT_RELIC_OPTIONS.some((r) => r.id === obj.relic)
      ? (obj.relic as PilotRelicId)
      : 'none'
  };
}

const pickRandom = <T,>(rng: () => number, arr: T[]): T =>
  arr[Math.floor(rng() * arr.length)];

export function surprisePilotConfig(accent?: string): PilotConfig {
  const rng = Math.random;
  const cfg = clonePilotConfig(pickRandom(rng, PILOT_BOT_PRESETS).config);
  cfg.eyelid = pickRandom(rng, PILOT_EYELID_OPTIONS).id;
  cfg.chest = pickRandom(rng, PILOT_PLATE_OPTIONS).id;
  if (rng() < 0.6) {
    cfg.colors.iris =
      accent && rng() < 0.5
        ? snapToPalette(accent, PILOT_PALETTE, cfg.colors.iris)
        : pickRandom(rng, PILOT_PALETTE);
  }
  if (rng() < 0.5) cfg.colors.trim = pickRandom(rng, PILOT_PALETTE);
  if (rng() < 0.35) cfg.colors.shell = pickRandom(rng, PILOT_PALETTE);
  if (rng() < 0.35) {
    cfg.pattern = pickRandom(rng, PILOT_PATTERN_OPTIONS).id;
    cfg.ink = pickRandom(rng, PILOT_INK_OPTIONS).id;
  }
  if (rng() < 0.3) cfg.tile = Math.floor(rng() * PILOT_TILE_OPTIONS.length);
  if (rng() < 0.3) cfg.headgear = Math.floor(rng() * PILOT_HEADGEAR_OPTIONS.length);
  if (rng() < 0.25) cfg.visor = Math.floor(rng() * PILOT_VISOR_OPTIONS.length);
  if (rng() < 0.4) cfg.relic = pickRandom(rng, PILOT_RELIC_OPTIONS).id;
  if (rng() < 0.3) cfg.chestStyle = pickRandom(rng, PILOT_CHEST_STYLE_OPTIONS).id;
  return cfg;
}

export function varyPilotConfig(current: PilotConfig): PilotConfig {
  const rng = Math.random;
  const without = <T,>(arr: T[], val: T) => arr.filter((x) => x !== val);

  for (let attempt = 0; attempt < 8; attempt++) {
    const next = clonePilotConfig(current);
    const changes = 1 + Math.floor(rng() * 2);
    for (let i = 0; i < changes; i++) {
      const kind = Math.floor(rng() * 10);
      if (kind === 0) {
        next.eyelid = pickRandom(
          rng,
          PILOT_EYELID_OPTIONS.filter((x) => x.id !== next.eyelid)
        ).id;
      } else if (kind === 1 && next.pattern) {
        next.ink = pickRandom(
          rng,
          PILOT_INK_OPTIONS.filter((x) => x.id !== next.ink)
        ).id;
      } else if (kind === 2) {
        next.chest = pickRandom(
          rng,
          PILOT_PLATE_OPTIONS.filter((x) => x.id !== next.chest)
        ).id;
      } else if (kind === 3) {
        const ch = pickRandom(rng, PILOT_COLOR_CHANNELS).id;
        next.colors[ch] = pickRandom(rng, without(PILOT_PALETTE, next.colors[ch]));
      } else if (kind === 4) {
        next.pattern = pickRandom(
          rng,
          PILOT_PATTERN_OPTIONS.filter((x) => x.id !== next.pattern)
        ).id;
      } else if (kind === 5) {
        const partKey = pickRandom(rng, PILOT_TOGGLEABLE_PARTS).id;
        next.parts[partKey] = !next.parts[partKey];
      } else if (kind === 6) {
        next.headgear = pickRandom(
          rng,
          without(
            PILOT_HEADGEAR_OPTIONS.map((_, idx) => idx),
            next.headgear
          )
        );
      } else if (kind === 7) {
        next.visor = pickRandom(
          rng,
          without(
            PILOT_VISOR_OPTIONS.map((_, idx) => idx),
            next.visor
          )
        );
      } else if (kind === 8) {
        next.relic = pickRandom(
          rng,
          PILOT_RELIC_OPTIONS.filter((x) => x.id !== next.relic)
        ).id;
      } else {
        next.chestStyle = next.chestStyle === 'big' ? 'gear' : 'big';
      }
    }
    if (JSON.stringify(next) !== JSON.stringify(current)) return next;
  }

  const fallback = clonePilotConfig(current);
  fallback.eyelid = pickRandom(
    rng,
    PILOT_EYELID_OPTIONS.filter((x) => x.id !== fallback.eyelid)
  ).id;
  return fallback;
}

// ==========================================
// HIGHBOT XP SHOP (LOCKED UPGRADES)
// ==========================================

export interface HighbotShopItem {
  id: string;
  kind: 'headgear' | 'visor' | 'relic' | 'chestStyle';
  value: number | string;
  price: number;
}

export const HIGHBOT_SHOP_ITEMS: HighbotShopItem[] = [
  { id: 'hg4', kind: 'headgear', value: 4, price: 300 },
  { id: 'hg6', kind: 'headgear', value: 6, price: 400 },
  { id: 'hg10', kind: 'headgear', value: 10, price: 600 },
  { id: 'vs7', kind: 'visor', value: 7, price: 250 },
  { id: 'vs8', kind: 'visor', value: 8, price: 400 },
  { id: 'rl-antenna', kind: 'relic', value: 'antenna', price: 300 },
  { id: 'rl-orbit', kind: 'relic', value: 'orbit', price: 500 },
  { id: 'ch-big', kind: 'chestStyle', value: 'big', price: 350 }
];

export function findShopItem(
  kind: HighbotShopItem['kind'],
  value: number | string
): HighbotShopItem | undefined {
  return HIGHBOT_SHOP_ITEMS.find((item) => item.kind === kind && item.value === value);
}

export function stripUnownedItems(config: PilotConfig, ownedIds: string[]): PilotConfig {
  const next = clonePilotConfig(config);
  for (const item of HIGHBOT_SHOP_ITEMS) {
    if (next[item.kind] === item.value && !ownedIds.includes(item.id)) {
      if (item.kind === 'relic') next.relic = 'none';
      else if (item.kind === 'chestStyle') next.chestStyle = 'gear';
      else if (item.kind === 'headgear') next.headgear = 0;
      else if (item.kind === 'visor') next.visor = 0;
    }
  }
  return next;
}

// ==========================================
// 2D TOON SVG GENERATOR (`Lu` / `_r`)
// ==========================================

const EYELID_CLIP: Record<PilotEyelidId, [number, number]> = {
  high: [0.5, 0.18],
  mid: [0.32, 0],
  low: [0.62, 0],
  sus: [0.42, 0.3],
  chill: [0.7, 0.12]
};

let svgUidCounter = 0;

function shadeHex(hex: string, factor: number): string {
  const num = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  const channels = [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  return `#${channels
    .map((c) => Math.round(factor <= 1 ? c * factor : c + (255 - c) * (factor - 1)))
    .map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0'))
    .join('')}`;
}

const OUTLINE_COLOR = '#0B0C0F';
const OUTLINE_WIDTH = 2.1;

function buildToonPilotInnerSvg(config: PilotConfig, prefix: string): string {
  const colors = config.colors;
  let clipIndex = 0;

  const drawBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    rx: number,
    fill: string,
    highlight = true
  ) => {
    const id = `${prefix}-c${clipIndex++}`;
    const dx = Math.max(1.6, w * 0.13);
    const dy = Math.max(1.6, h * 0.15);
    return (
      `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath>` +
      `<g clip-path="url(#${id})">` +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${shadeHex(fill, 0.62)}"/>` +
      `<rect x="${x - dx}" y="${y - dy}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>` +
      (highlight
        ? `<rect x="${x + w * 0.12}" y="${y + h * 0.1}" width="${w * 0.34}" height="${Math.max(
            1.4,
            h * 0.1
          )}" rx="${Math.max(0.7, h * 0.05)}" fill="#FFFFFF" opacity="0.5"/>`
        : '') +
      `</g>` +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${OUTLINE_COLOR}" stroke-width="${OUTLINE_WIDTH}"/>`
    );
  };

  const drawJoint = (cx: number, cy: number, r: number, fill: string) => {
    const id = `${prefix}-c${clipIndex++}`;
    return (
      `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>` +
      `<g clip-path="url(#${id})">` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${shadeHex(fill, 0.6)}"/>` +
      `<circle cx="${cx - r * 0.28}" cy="${cy - r * 0.28}" r="${r}" fill="${fill}"/>` +
      `<circle cx="${cx - r * 0.38}" cy="${cy - r * 0.4}" r="${r * 0.26}" fill="#FFFFFF" opacity="0.55"/>` +
      `</g>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${OUTLINE_COLOR}" stroke-width="${
        OUTLINE_WIDTH * 0.8
      }"/>`
    );
  };

  const drawPath = (d: string, fill: string, sw = OUTLINE_WIDTH) =>
    `<path d="${d}" fill="${fill}" stroke="${OUTLINE_COLOR}" stroke-width="${sw}" stroke-linejoin="round"/>`;

  const drawEye = (cx: number) => {
    const [topAmt, botAmt] = EYELID_CLIP[config.eyelid];
    const r = 9.5;
    const cy = 47;
    const topY = cy - r + topAmt * 2 * r;
    const botY = cy + r - botAmt * 2 * r;
    return (
      `<clipPath id="${prefix}-e${cx}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>` +
      `<g clip-path="url(#${prefix}-e${cx})">` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#D9DEE6"/>` +
      `<circle cx="${cx - 1.4}" cy="${cy - 1.4}" r="${r}" fill="#F7F8FA"/>` +
      `<circle cx="${cx}" cy="${cy + 1}" r="6.2" fill="${colors.iris}"/>` +
      `<circle cx="${cx}" cy="${cy + 1}" r="2.7" fill="#050505"/>` +
      `<circle cx="${cx - 2.3}" cy="${cy - 1.7}" r="1.6" fill="#FFFFFF"/>` +
      `<path d="M${cx - r - 1} ${cy - r - 1} H${cx + r + 1} V${topY} Q${cx} ${topY + 2.2} ${
        cx - r - 1
      } ${topY} Z" fill="${colors.shell}" stroke="${OUTLINE_COLOR}" stroke-width="${
        OUTLINE_WIDTH * 0.8
      }"/>` +
      (botAmt
        ? `<path d="M${cx - r - 1} ${cy + r + 1} H${cx + r + 1} V${botY} Q${cx} ${botY - 2} ${
            cx - r - 1
          } ${botY} Z" fill="${shadeHex(colors.shell, 0.8)}" stroke="${OUTLINE_COLOR}" stroke-width="${
            OUTLINE_WIDTH * 0.8
          }"/>`
        : '') +
      `</g>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${OUTLINE_COLOR}" stroke-width="${OUTLINE_WIDTH}"/>`
    );
  };

  const isBigChest = config.chestStyle === 'big';
  const chestSrc = getPlateIconSrc(config.chest);

  return (
    drawBox(35, 103, 11, 12, 4, colors.shell, false) +
    drawBox(54, 103, 11, 12, 4, colors.shell, false) +
    drawBox(32.5, 111.5, 16, 7.5, 3.6, colors.shoes) +
    drawBox(51.5, 111.5, 16, 7.5, 3.6, colors.shoes) +
    drawBox(16.5, 84, 11.5, 22, 5.7, colors.shell) +
    drawBox(72, 84, 11.5, 22, 5.7, colors.shell) +
    drawJoint(22.3, 107, 3.6, colors.joints) +
    drawJoint(77.7, 107, 3.6, colors.joints) +
    `<rect x="45" y="73.5" width="10" height="7" fill="${colors.joints}" stroke="${OUTLINE_COLOR}" stroke-width="${OUTLINE_WIDTH}"/>` +
    drawBox(28, 79, 44, 30, 8, colors.shell) +
    drawJoint(28.5, 85, 4.2, colors.joints) +
    drawJoint(71.5, 85, 4.2, colors.joints) +
    (isBigChest
      ? `<circle cx="50" cy="94" r="11.5" fill="#121417" stroke="${OUTLINE_COLOR}" stroke-width="${OUTLINE_WIDTH}"/>` +
        `<circle cx="50" cy="94" r="10.2" fill="none" stroke="${colors.trim}" stroke-width="1.6"/>` +
        `<image href="${chestSrc}" xlink:href="${chestSrc}" x="41.5" y="85.5" width="17" height="17" preserveAspectRatio="xMidYMid meet"/>`
      : `<circle cx="39.5" cy="90.5" r="5.6" fill="${colors.trim}" stroke="${OUTLINE_COLOR}" stroke-width="${
          OUTLINE_WIDTH * 0.8
        }"/>` +
        `<circle cx="39.5" cy="90.5" r="3.6" fill="#121417"/>` +
        `<image href="${chestSrc}" xlink:href="${chestSrc}" x="36.4" y="87.4" width="6.2" height="6.2" preserveAspectRatio="xMidYMid meet"/>` +
        (config.parts.chestDecor
          ? `<rect x="55" y="87.6" width="9.5" height="2.2" rx="1.1" fill="${colors.trim}" stroke="${OUTLINE_COLOR}" stroke-width="0.8"/>` +
            `<rect x="55" y="91.4" width="9.5" height="2.2" rx="1.1" fill="${colors.trim}" stroke="${OUTLINE_COLOR}" stroke-width="0.8"/>`
          : '')) +
    (config.headgear === 5 || config.headgear === 6
      ? `<ellipse cx="50" cy="9" rx="18" ry="3.4" fill="none" stroke="${OUTLINE_COLOR}" stroke-width="4"/>` +
        `<ellipse cx="50" cy="9" rx="18" ry="3.4" fill="none" stroke="${
          config.headgear === 6 ? colors.trim : colors.iris
        }" stroke-width="2"/>`
      : '') +
    (config.headgear === 3 || config.headgear === 4 || config.relic === 'antenna'
      ? `<path d="M30 15 L27 3" stroke="${OUTLINE_COLOR}" stroke-width="3.4" stroke-linecap="round"/>` +
        `<path d="M30 15 L27 3" stroke="${colors.joints}" stroke-width="1.6" stroke-linecap="round"/>` +
        (config.relic === 'antenna'
          ? ''
          : `<circle cx="26.8" cy="2.8" r="2.8" fill="${colors.iris}" stroke="${OUTLINE_COLOR}" stroke-width="1.4"/>`)
      : '') +
    `<rect x="27" y="12.5" width="6" height="4.4" rx="2" fill="${colors.trim}" stroke="${OUTLINE_COLOR}" stroke-width="1.4"/>` +
    (config.parts.ears
      ? drawPath('M17 30 L21 8 L36 20 Z', colors.shell) +
        drawPath('M83 30 L79 8 L64 20 Z', shadeHex(colors.shell, 0.72)) +
        `<path d="M21 26 L23 13 L31 20 Z" fill="${colors.mask}"/>` +
        `<path d="M79 26 L77 13 L69 20 Z" fill="${colors.mask}"/>`
      : '') +
    (config.headgear === 1 || config.headgear === 2
      ? `<path d="M10 44 Q10 8 50 8 Q90 8 90 44" fill="none" stroke="${OUTLINE_COLOR}" stroke-width="5.2"/>` +
        `<path d="M10 44 Q10 8 50 8 Q90 8 90 44" fill="none" stroke="${colors.joints}" stroke-width="2.8"/>`
      : '') +
    drawBox(12, 16, 76, 60, 16, colors.shell) +
    (config.parts.headDecor
      ? drawPath('M24 17 Q50 12 76 17 L74 21 Q50 17 26 21 Z', colors.trim, 1.2)
      : '') +
    (config.parts.mask
      ? drawPath(
          'M13 46 Q13 33 26 33 Q38 33 44 40 Q50 44 56 40 Q62 33 74 33 Q87 33 87 46 Q87 60 74 60 Q62 60 56 53 Q50 50 44 53 Q38 60 26 60 Q13 60 13 46 Z',
          colors.mask,
          1.4
        )
      : '') +
    ([1, 2, 4, 5, 6, 7, 8].includes(config.visor)
      ? drawBox(15, 36, 70, 22, 8, colors.trim, false) +
        `<rect x="19" y="39" width="62" height="16" rx="6" fill="${colors.iris}" stroke="${OUTLINE_COLOR}" stroke-width="1.2"/>` +
        `<rect x="23" y="41.5" width="20" height="3" rx="1.5" fill="#FFFFFF" opacity="0.6"/>`
      : drawEye(30) + drawEye(70)) +
    (config.visor === 3
      ? `<circle cx="30" cy="47" r="11" fill="none" stroke="${colors.trim}" stroke-width="2.2"/>` +
        `<circle cx="70" cy="47" r="11" fill="none" stroke="${colors.trim}" stroke-width="2.2"/>` +
        `<line x1="41" y1="45" x2="59" y2="45" stroke="${colors.trim}" stroke-width="2.2"/>`
      : '') +
    (config.headgear === 1 || config.headgear === 2
      ? drawBox(4.5, 37, 9.5, 17, 3.2, colors.trim) + drawBox(86, 37, 9.5, 17, 3.2, colors.trim)
      : '') +
    (config.headgear === 2
      ? `<path d="M9 54 Q10 66 24 66" fill="none" stroke="${OUTLINE_COLOR}" stroke-width="3.2" stroke-linecap="round"/>` +
        `<path d="M9 54 Q10 66 24 66" fill="none" stroke="${colors.joints}" stroke-width="1.5" stroke-linecap="round"/>` +
        `<circle cx="25.5" cy="66" r="2.6" fill="${colors.iris}" stroke="${OUTLINE_COLOR}" stroke-width="1.3"/>`
      : '') +
    (config.relic === 'orbit' || config.relic === 'antenna'
      ? (() => {
          const [rx, ry, rr] = config.relic === 'orbit' ? [90, 28, 6] : [26, 3, 5];
          return (
            `<circle cx="${rx}" cy="${ry}" r="${rr + 1}" fill="#121417" stroke="${OUTLINE_COLOR}" stroke-width="1.6"/>` +
            `<image href="${chestSrc}" xlink:href="${chestSrc}" x="${rx - rr}" y="${ry - rr}" width="${
              rr * 2
            }" height="${rr * 2}" preserveAspectRatio="xMidYMid meet"/>`
          );
        })()
      : '') +
    (config.parts.nose
      ? `<ellipse cx="50" cy="57" rx="3.6" ry="2.8" fill="${colors.mask}" stroke="${OUTLINE_COLOR}" stroke-width="1.2"/>`
      : '')
  );
}

const PORTRAIT_CACHE_KEY = 'sgx_pilot_portraits_v6';
const portraitCache = new Map<string, string>();

try {
  if (typeof window !== 'undefined') {
    const raw = JSON.parse(window.localStorage.getItem(PORTRAIT_CACHE_KEY) || '[]') as [
      string,
      string
    ][];
    raw.forEach(([k, v]) => {
      if (typeof v === 'string' && v.startsWith('data:image')) {
        portraitCache.set(k, v);
      }
    });
  }
} catch {
  // Ignore storage error
}

export function cachePilotPortrait(config: PilotConfig, dataUrl: string): void {
  const key = JSON.stringify(normalizePilotConfig(config));
  portraitCache.delete(key);
  portraitCache.set(key, dataUrl);
  try {
    if (typeof window !== 'undefined') {
      const entries = Array.from(portraitCache.entries()).slice(-16);
      window.localStorage.setItem(PORTRAIT_CACHE_KEY, JSON.stringify(entries));
      window.dispatchEvent(new CustomEvent('sgx:pilot_portrait', { detail: { key } }));
    }
  } catch {
    // Ignore storage error
  }
}

export function getCachedPilotPortrait(config: PilotConfig): string | undefined {
  return portraitCache.get(JSON.stringify(normalizePilotConfig(config)));
}

export function buildPilotSvgString(
  rawConfig: PilotConfig,
  opts: { size?: number; animate?: boolean; vector?: boolean; title?: string; idPrefix?: string } = {}
): string {
  const config = normalizePilotConfig(rawConfig);
  const id = opts.idPrefix || `hb${(svgUidCounter = (svgUidCounter + 1) % 1000000)}`;
  const size = opts.size || 160;
  const cached = opts.vector ? undefined : getCachedPilotPortrait(config);
  const title = (opts.title || 'Highbot').replace(/"/g, '');
  const styleBlock = opts.animate
    ? `<style>#${id} .hb-bob{animation:sgxBotBob 3.6s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes sgxBotBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.2px)}}@media (prefers-reduced-motion:reduce){#${id} *{animation:none!important}}</style>`
    : '';
  const body = cached
    ? `<image href="${cached}" xlink:href="${cached}" x="0" y="0" width="100" height="120" preserveAspectRatio="xMidYMax meet"/>`
    : buildToonPilotInnerSvg(config, id);

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" id="${id}" viewBox="0 0 100 120" width="${size}" height="${Math.round(
      size * 1.2
    )}" role="img" aria-label="${title}">` +
    styleBlock +
    `<g class="hb-bob">${body}</g></svg>`
  );
}

const dataUrlImageCache = new Map<string, string>();

async function ensureHrefAsDataUrl(url: string): Promise<void> {
  if (!url || dataUrlImageCache.has(url)) return;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    dataUrlImageCache.set(url, dataUrl);
  } catch {
    // Ignore fetch failure
  }
}

export async function inlineSvgImages(svgEl: SVGSVGElement): Promise<void> {
  const images = Array.from(svgEl.querySelectorAll('image'));
  await Promise.all(
    images.map(async (img) => {
      const href = img.getAttribute('href') || img.getAttribute('xlink:href') || '';
      if (!href || href.startsWith('data:')) return;
      await ensureHrefAsDataUrl(href);
      const inlined = dataUrlImageCache.get(href);
      if (inlined) {
        img.setAttribute('href', inlined);
        img.setAttribute('xlink:href', inlined);
      }
    })
  );
}
