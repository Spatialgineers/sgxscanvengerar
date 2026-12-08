import type {
  HuntRelic,
  ModelPreset,
  PillarKey,
  PillarMeta,
  ReactorMission,
  ReactorReward
} from '../types/sgx';

export const SGX_BRAND_ASSETS = {
  summitLogo: '/sgx/brand/summit-logo.png',
  sgxLogo: '/sgx/brand/sgx-logo.png',
  gearSvg: '/sgx/brand/sgx-gear.svg',
  boltSvg: '/sgx/brand/sgx-bolt.svg',
  guildBadge: '/sgx/brand/guild.png'
} as const;

export const SGX_PILLARS: Record<PillarKey, PillarMeta> = {
  story: {
    key: 'story',
    upperKey: 'STORY',
    index: '01',
    label: 'SGX.Story',
    guildRole: 'Storytellers',
    color: '#32527B',
    textColor: '#5F86B4',
    textOnColor: '#FFFFFF',
    lineEs: 'Narrativa, lore, cultura y patrimonio.',
    description: 'Narrativa espacial, lore, cultura y construcción de mundos con identidad.',
    iconUrl: '/sgx/pilares/story.png',
    holoIconUrl: '/holo/story.png',
    modelUrl: '/sgx/models/story-opt.glb'
  },
  showcase: {
    key: 'showcase',
    upperKey: 'SHOWCASE',
    index: '02',
    label: 'SGX.Showcase',
    guildRole: 'Showcasers',
    color: '#00DDFF',
    textColor: '#00DDFF',
    textOnColor: '#050505',
    lineEs: 'Presentación 3D y XR de productos y lugares.',
    description: 'Activos 3D y realidad aumentada lista para proyectar en tu mesa.',
    iconUrl: '/sgx/pilares/showcase.png',
    holoIconUrl: '/holo/showcase.png',
    modelUrl: '/sgx/models/showcase-opt.glb'
  },
  spark: {
    key: 'spark',
    upperKey: 'SPARK',
    index: '03',
    label: 'SGX.Spark',
    guildRole: 'Sparkers',
    color: '#B87000',
    textColor: '#B87000',
    textOnColor: '#FFFFFF',
    lineEs: 'Interacción, juego y física.',
    description: 'Interacción, videojuegos, prototipado rápido y física en vivo.',
    iconUrl: '/sgx/pilares/spark.png',
    holoIconUrl: '/holo/spark.png',
    modelUrl: '/sgx/models/spark-opt.glb'
  },
  stage: {
    key: 'stage',
    upperKey: 'STAGE',
    index: '04',
    label: 'SGX.Stage',
    guildRole: 'Stagers',
    color: '#FDCC0D',
    textColor: '#FDCC0D',
    textOnColor: '#050505',
    lineEs: 'Espectáculo en vivo y virtual, híbridos y cobertura.',
    description: 'Escenario en vivo, charlas, transmisiones híbridas y experiencias colectivas.',
    iconUrl: '/sgx/pilares/stage.png',
    holoIconUrl: '/holo/stage.png',
    modelUrl: '/sgx/models/stage-opt.glb'
  },
  system: {
    key: 'system',
    upperKey: 'SYSTEM',
    index: '05',
    label: 'SGX.System',
    guildRole: 'Systematizers',
    color: '#888888',
    textColor: '#A3A3A3',
    textOnColor: '#050505',
    lineEs: 'Apps, kioscos, captura, IA y automatización.',
    description: 'Infraestructura WebXR, apps, captura, IA y pipelines modulares de producción.',
    iconUrl: '/sgx/pilares/system.png',
    holoIconUrl: '/holo/system.png',
    modelUrl: '/sgx/models/system-opt.glb'
  },
  synthesize: {
    key: 'synthesize',
    upperKey: 'SYNTHESIZE',
    index: '06',
    label: 'SGX.Synthesize',
    guildRole: 'Synthesizers',
    color: '#FFFFFF',
    textColor: '#FFFFFF',
    textOnColor: '#050505',
    lineEs: 'Donde todo converge: multi-pilar e I+D.',
    description: 'Tu Estudio, identidad Highbot y convergencia de los 6 pilares.',
    iconUrl: '/sgx/pilares/synthesize.png',
    holoIconUrl: '/holo/synthesize.png',
    modelUrl: '/sgx/models/synthesize-opt.glb'
  }
};

export const PILLAR_ORDER: PillarKey[] = [
  'story',
  'showcase',
  'spark',
  'stage',
  'system',
  'synthesize'
];

export const OFFICIAL_HUNT_RELICS: HuntRelic[] = [
  {
    id: 'SGX001',
    title: 'Núcleo SGX Core',
    description:
      'Reliquia fundacional de Spatialgineers. Activa tu radar de caza y calibra la proyección WebXR en cualquier superficie.',
    pillar: 'showcase',
    xp: 150,
    zone: 'Acceso Inicial · Creadores',
    clue: 'Reliquia de bienvenida para calibrar tu visor AR antes de recorrer el evento.',
    extraHint: 'Usa el botón de reclamo rápido en la Bóveda o ingresa SGX001.',
    modelUrl: '/sgx/models/sgx-icon.glb',
    thumbnailUrl: '/sgx/brand/sgx-logo.png',
    radarAngle: 35,
    radarDistance: 0.24,
    isOfficial: true,
    isStarter: true
  },
  {
    id: 'HBOT07',
    title: 'Unidad Highbot v2',
    description:
      'El compañero robótico oficial de los Creadores del Spatialgineers Summit 2026. Listo para colocar sobre tu mesa en AR.',
    pillar: 'synthesize',
    xp: 350,
    zone: 'Tu Estudio · Estación Synthesize',
    clue: 'Vive en Tu Estudio y representa a cada speaker y Creador con pase activo.',
    extraHint: 'Código de campo impreso junto al tótem del avatar en Tu Estudio y el Día 3 (HBOT07).',
    modelUrl: '/sgx/models/highbot.glb',
    thumbnailUrl: '/sgx/pilares/synthesize.png',
    radarAngle: 315,
    radarDistance: 0.72,
    isOfficial: true
  },
  {
    id: 'DRONE8',
    title: 'Apex Drone Táctico',
    description:
      'Dron de inspección espacial diseñado para mapeo de escenarios y capturas de demostración en vivo.',
    pillar: 'system',
    xp: 300,
    zone: 'Zona SGX.System · Pipeline 3D',
    clue: 'Patrulla la estación de infraestructura y herramientas técnicas de producción.',
    extraHint: 'Busca la marca de telemetría en la mesa de arquitectura técnica (DRONE8).',
    modelUrl: '/sgx/models/apex-drone.glb',
    thumbnailUrl: '/sgx/pilares/system.png',
    radarAngle: 255,
    radarDistance: 0.62,
    isOfficial: true
  },
  {
    id: 'WRNC03',
    title: 'High Wrench de Campo',
    description:
      'La llave maestra de ingeniería que porta el Highbot cuando entra en modo construcción y calibración.',
    pillar: 'spark',
    xp: 250,
    zone: 'Taller SGX.Spark · Prototipos',
    clue: 'Herramienta insignia del taller de prototipado rápido e iteración creativa.',
    extraHint: 'Código vinculado al reto Spark en el tablero de herramientas (WRNC03).',
    modelUrl: '/sgx/models/high-wrench.glb',
    thumbnailUrl: '/sgx/pilares/spark.png',
    radarAngle: 145,
    radarDistance: 0.56,
    isOfficial: true
  },
  {
    id: 'BALL04',
    title: 'Esfera High Vibes',
    description:
      'Objeto interactivo de física usado en la Arena High Hoops durante las competencias en vivo del Día 3.',
    pillar: 'stage',
    xp: 300,
    zone: 'Arena High Hoops · Día 3 Presencial (Ene 2027)',
    clue: 'Rebota en la cancha 1v1 del escenario presencial del Día 3.',
    extraHint: 'Escanea el marcador junto a la pantalla de Rey de la Cancha (BALL04).',
    modelUrl: '/sgx/models/high-vibes-ball.glb',
    thumbnailUrl: '/sgx/pilares/stage.png',
    radarAngle: 195,
    radarDistance: 0.78,
    isOfficial: true
  },
  {
    id: 'STRY01',
    title: 'Monolito SGX.Story',
    description:
      'Emblema tridimensional del primer pilar del SGX Framework: narrativa, dirección creativa y memoria cultural.',
    pillar: 'story',
    xp: 200,
    zone: 'Transmisión Día 1 · YouTube Live',
    clue: 'Aparece durante la apertura narrativa junto a Los Mismos TV.',
    extraHint: 'Código anunciado en el bloque de apertura de SGX.Story (STRY01).',
    modelUrl: '/sgx/models/story-opt.glb',
    thumbnailUrl: '/sgx/pilares/story.png',
    radarAngle: 15,
    radarDistance: 0.58,
    isOfficial: true
  },
  {
    id: 'SHOW02',
    title: 'Prisma SGX.Showcase',
    description:
      'Sello 3D del pilar Showcase: visualización de producto, arquitectura WebXR y exhibición sin descargas.',
    pillar: 'showcase',
    xp: 200,
    zone: 'Galería 3D · Showcase',
    clue: 'Protege la vitrina de activos WebXR sin instalación previa.',
    extraHint: 'Encuéntralo en la tarjeta de exhibición del pilar cian (SHOW02).',
    modelUrl: '/sgx/models/showcase-opt.glb',
    thumbnailUrl: '/sgx/pilares/showcase.png',
    radarAngle: 75,
    radarDistance: 0.68,
    isOfficial: true
  },
  {
    id: 'SPRK03',
    title: 'Bobina SGX.Spark',
    description:
      'Emblema 3D del pilar Spark: experimentación técnica, juegos interactivos y chispas de innovación.',
    pillar: 'spark',
    xp: 200,
    zone: 'Laboratorio Spark · Demos',
    clue: 'Resguarda la estación de prototipos y mecánicas interactivas.',
    extraHint: 'Código impreso en la estación del pilar cobre (SPRK03).',
    modelUrl: '/sgx/models/spark-opt.glb',
    thumbnailUrl: '/sgx/pilares/spark.png',
    radarAngle: 115,
    radarDistance: 0.64,
    isOfficial: true
  },
  {
    id: 'STGE04',
    title: 'Totem SGX.Stage',
    description:
      'Emblema 3D del pilar Stage: producción escénica, charlas magistrales y experiencias en vivo.',
    pillar: 'stage',
    xp: 200,
    zone: 'Escenario Principal · Summit',
    clue: 'Brilla en el centro de la transmisión en vivo y las votaciones de audiencia.',
    extraHint: 'Código de escenario del cuarto pilar (STGE04).',
    modelUrl: '/sgx/models/stage-opt.glb',
    thumbnailUrl: '/sgx/pilares/stage.png',
    radarAngle: 170,
    radarDistance: 0.52,
    isOfficial: true
  },
  {
    id: 'SYST05',
    title: 'Matriz SGX.System',
    description:
      'Emblema 3D del pilar System: arquitectura de software, automatización y estándares de ingeniería.',
    pillar: 'system',
    xp: 200,
    zone: 'Núcleo Técnico · System',
    clue: 'Conecta los flujos de datos, shaders y pipelines 3D del ecosistema.',
    extraHint: 'Código de sistema del quinto pilar (SYST05).',
    modelUrl: '/sgx/models/system-opt.glb',
    thumbnailUrl: '/sgx/pilares/system.png',
    radarAngle: 280,
    radarDistance: 0.5,
    isOfficial: true
  },
  {
    id: 'SYNT06',
    title: 'Convergencia SGX.Synthesize',
    description:
      'Emblema 3D del sexto pilar: comunidad, identidad Highbot y síntesis de los 6 pilares.',
    pillar: 'synthesize',
    xp: 250,
    zone: 'Forja de Identidad · Synthesize',
    clue: 'Sella la unión de todos los Creadores dentro de Tu Estudio.',
    extraHint: 'Código maestro del sexto pilar (SYNT06).',
    modelUrl: '/sgx/models/synthesize-opt.glb',
    thumbnailUrl: '/sgx/pilares/synthesize.png',
    radarAngle: 342,
    radarDistance: 0.48,
    isOfficial: true
  },
  {
    id: 'GLD009',
    title: 'Insignia SGX Guild',
    description:
      'Reliquia especial del Guild de talento de Spatialgineers. Recompensa de rango para Creadores que dominan el mapa.',
    pillar: 'stage',
    xp: 450,
    zone: 'Órbita Guild · Premio Especial',
    clue: 'Solo los Creadores atentos detectan la señal dorada del Guild en la órbita alta del Núcleo 3D.',
    extraHint: 'Toca el satélite dorado en el Núcleo 3D o ingresa GLD009.',
    modelUrl: '/sgx/models/sgxgs-guild.glb',
    thumbnailUrl: '/sgx/brand/guild.png',
    radarAngle: 225,
    radarDistance: 0.86,
    isOfficial: true
  }
];

export const REACTOR_MISSIONS: ReactorMission[] = [
  {
    id: 'mission_starter',
    pillar: 'showcase',
    title: 'Calibración WebXR',
    hint: 'Desbloquea tu primera reliquia 3D (Núcleo SGX001) en la Bóveda o el Escáner.',
    xp: 100,
    targetTab: 'vault'
  },
  {
    id: 'mission_core_dock',
    pillar: 'story',
    title: 'Explorador del Núcleo 3D',
    hint: 'Acopla e inspecciona cualquier pilar tridimensional en el Núcleo Orbital 3D.',
    xp: 120,
    targetTab: 'core'
  },
  {
    id: 'mission_ar_inspect',
    pillar: 'showcase',
    title: 'Proyección de Mesa',
    hint: 'Abre cualquier activo desbloqueado en el Visor 3D / Cámara AR.',
    xp: 150,
    targetTab: 'vault'
  },
  {
    id: 'mission_highbot_custom',
    pillar: 'synthesize',
    title: 'Forja tu Highbot',
    hint: 'Personaliza los colores o visor de tu avatar Highbot en Mi Pase SGX.',
    xp: 150,
    targetTab: 'pass'
  },
  {
    id: 'mission_holo_export',
    pillar: 'stage',
    title: 'Credencial Holo Card',
    hint: 'Exporta o descarga tu Holo Card oficial (Tarjeta, Post 4:5 o Story 9:16).',
    xp: 200,
    targetTab: 'pass'
  },
  {
    id: 'mission_radar_ping',
    pillar: 'system',
    title: 'Telemetría de Campo',
    hint: 'Inspecciona una señal activa en el Radar Sectorial y consulta su pista.',
    xp: 100,
    targetTab: 'radar'
  },
  {
    id: 'mission_guild_orbiter',
    pillar: 'spark',
    title: 'Señal Orbital del Guild',
    hint: 'Encuentra y haz clic sobre la insignia SGX Guild que orbita en lo alto del Núcleo 3D.',
    xp: 250,
    secret: true,
    targetTab: 'core'
  },
  {
    id: 'mission_terminal',
    pillar: 'system',
    title: 'Terminal de Mando',
    hint: 'Abre la Terminal de Mando (Ctrl+K o /) y ejecuta un comando o código de ingeniería.',
    xp: 40,
    targetTab: 'core'
  },
  {
    id: 'mission_energy_cells',
    pillar: 'spark',
    title: 'Cazador de Energía (5 Celdas)',
    hint: 'Recoge los 5 rayos SGX escondidos en Núcleo, Bóveda, Radar, Reactor y Mi Pase.',
    xp: 120,
    targetTab: 'vault'
  },
  {
    id: 'mission_overdrive',
    pillar: 'spark',
    title: 'Sobrecarga Overdrive',
    hint: 'Lleva la barra de Energía al 100% para activar 12 segundos de Overdrive (2× XP en celdas).',
    xp: 200,
    targetTab: 'core'
  },
  {
    id: 'mission_constellation',
    pillar: 'synthesize',
    title: 'Red Completa (6 Pilares)',
    hint: 'Conecta pases QR en tu Rolodex hasta cubrir los 6 pilares del SGX Framework.',
    xp: 300,
    secret: true,
    targetTab: 'pass'
  }
];

export interface EnergyCellDef {
  id: string;
  tab: 'core' | 'vault' | 'radar' | 'reactor' | 'pass';
  label: string;
  xp: number;
}

export const ENERGY_CELLS: EnergyCellDef[] = [
  { id: 'cell_core', tab: 'core', label: 'Celda del Núcleo 3D', xp: 40 },
  { id: 'cell_vault', tab: 'vault', label: 'Celda de la Bóveda AR', xp: 40 },
  { id: 'cell_radar', tab: 'radar', label: 'Celda del Radar Sectorial', xp: 40 },
  { id: 'cell_reactor', tab: 'reactor', label: 'Celda del Reactor XP', xp: 40 },
  { id: 'cell_pass', tab: 'pass', label: 'Celda de Tu Estudio', xp: 40 }
];

export interface EngineeringCodeDef {
  code: string;
  title: string;
  xp: number;
  response: string;
}

export const ENGINEERING_CODES: EngineeringCodeDef[] = [
  {
    code: 'HIGHBOT',
    title: 'Protocolo Highbot v2',
    xp: 50,
    response: 'Firmware Highbot v2 verificado. Emotes a 117 BPM calibrados.'
  },
  {
    code: 'SPATIAL',
    title: 'Núcleo Spatialgineers',
    xp: 50,
    response: 'Ingeniando imaginación, construyendo realidades. Los 6 pilares en línea.'
  },
  {
    code: 'GUILD',
    title: 'Acceso SGX Guild',
    xp: 60,
    response: 'Señal del SGX Guild autenticada. Rango de Creador sincronizado.'
  },
  {
    code: 'OVERDRIVE',
    title: 'Pulso de Sobrecarga',
    xp: 50,
    response: 'Condensadores al máximo. Energía del Reactor inyectada.'
  }
];

export const REACTOR_REWARDS: ReactorReward[] = [
  {
    id: 'reward_golden_chassis',
    title: 'Chasis Dorado SGX Guild',
    description: 'Desbloquea el recubrimiento dorado oficial para tu Highbot y tu Holo Card.',
    pillar: 'stage',
    costXp: 300,
    stockLabel: 'Edición Digital · Ilimitado'
  },
  {
    id: 'reward_high_wrench_upgrade',
    title: 'Licencia High Wrench Pro',
    description: 'Certificado de constructor Spark con sello de verificación en tu credencial QR.',
    pillar: 'spark',
    costXp: 500,
    stockLabel: 'Cupos limitados · Summit 2026'
  },
  {
    id: 'reward_day3_fasttrack',
    title: 'Pase Prioritario Arena High Hoops',
    description: 'Voucher con QR para fila prioritaria en la cancha 1v1 durante el Día 3 presencial.',
    pillar: 'stage',
    costXp: 800,
    stockLabel: 'Día 3 Presencial · Cupos limitados'
  },
  {
    id: 'reward_guild_mentorship',
    title: 'Sesión de Revisión SGX Guild',
    description: 'Voucher para revisión de portafolio 3D/XR junto al equipo técnico de Spatialgineers.',
    pillar: 'synthesize',
    costXp: 1200,
    stockLabel: 'Exclusivo Creadores · Cupos limitados'
  }
];

export const OFFICIAL_MODEL_PRESETS: ModelPreset[] = [
  {
    label: 'Highbot Avatar (.glb)',
    pillar: 'synthesize',
    modelUrl: '/sgx/models/highbot.glb',
    thumbnailUrl: '/sgx/pilares/synthesize.png'
  },
  {
    label: 'SGX Icon Core (.glb)',
    pillar: 'showcase',
    modelUrl: '/sgx/models/sgx-icon.glb',
    thumbnailUrl: '/sgx/brand/sgx-logo.png'
  },
  {
    label: 'Apex Drone (.glb)',
    pillar: 'system',
    modelUrl: '/sgx/models/apex-drone.glb',
    thumbnailUrl: '/sgx/pilares/system.png'
  },
  {
    label: 'High Wrench (.glb)',
    pillar: 'spark',
    modelUrl: '/sgx/models/high-wrench.glb',
    thumbnailUrl: '/sgx/pilares/spark.png'
  },
  {
    label: 'High Vibes Ball (.glb)',
    pillar: 'stage',
    modelUrl: '/sgx/models/high-vibes-ball.glb',
    thumbnailUrl: '/sgx/pilares/stage.png'
  },
  {
    label: 'Insignia SGX Guild (.glb)',
    pillar: 'stage',
    modelUrl: '/sgx/models/sgxgs-guild.glb',
    thumbnailUrl: '/sgx/brand/guild.png'
  },
  {
    label: 'Pilar 01 · SGX.Story (.glb)',
    pillar: 'story',
    modelUrl: '/sgx/models/story-opt.glb',
    thumbnailUrl: '/sgx/pilares/story.png'
  },
  {
    label: 'Pilar 02 · SGX.Showcase (.glb)',
    pillar: 'showcase',
    modelUrl: '/sgx/models/showcase-opt.glb',
    thumbnailUrl: '/sgx/pilares/showcase.png'
  },
  {
    label: 'Pilar 03 · SGX.Spark (.glb)',
    pillar: 'spark',
    modelUrl: '/sgx/models/spark-opt.glb',
    thumbnailUrl: '/sgx/pilares/spark.png'
  },
  {
    label: 'Pilar 04 · SGX.Stage (.glb)',
    pillar: 'stage',
    modelUrl: '/sgx/models/stage-opt.glb',
    thumbnailUrl: '/sgx/pilares/stage.png'
  },
  {
    label: 'Pilar 05 · SGX.System (.glb)',
    pillar: 'system',
    modelUrl: '/sgx/models/system-opt.glb',
    thumbnailUrl: '/sgx/pilares/system.png'
  },
  {
    label: 'Pilar 06 · SGX.Synthesize (.glb)',
    pillar: 'synthesize',
    modelUrl: '/sgx/models/synthesize-opt.glb',
    thumbnailUrl: '/sgx/pilares/synthesize.png'
  }
];

export const SUMMIT_EVENT_INFO = {
  title: 'Spatialgineers Summit 2026',
  dates: '11–12 dic 2026 · Día 3 en ene 2027',
  tagline: 'Ingeniando imaginación, construyendo realidades.',
  days12: 'Días 1 y 2 · 11–12 dic 2026 · YouTube Live junto a Los Mismos TV (Gratis)',
  day3: 'Día 3 · Enero 2027 · Presencial (Fecha y venue por anunciar · Por invitación)',
  founders:
    'Danelson Maldonado González ("The Highgineer") & Ricardo A. Hernández Díaz ("Lightning Fingers")',
  hashtags: '#SpatialgineersSummit #RoadToSummit #Spatialgineers'
};

export const SUMMIT_DEADLINES = [
  { label: 'Perfiles de Speakers', date: 'Cupos limitados' },
  { label: 'Solicitudes de Auspicio (Paquete 1–5)', date: 'Cupos limitados' },
  { label: 'Materiales de Auspiciadores', date: 'Al aprobar solicitud' },
  { label: 'Solicitudes Día 3 & Prensa', date: 'Cupos limitados' },
  { label: 'Invitaciones Día 3 (Enero 2027)', date: 'Al anunciar fecha y venue' },
  { label: 'Prueba Técnica de Speakers', date: '8 dic 2026' }
];

export function getCreatorRank(xp: number): string {
  if (xp >= 2200) return 'Leyenda Spatialgineer';
  if (xp >= 1500) return 'Maestro del Guild';
  if (xp >= 900) return 'Especialista SGX';
  if (xp >= 450) return 'Explorador de Campo';
  if (xp >= 150) return 'Creador Activo';
  return 'Iniciado';
}
