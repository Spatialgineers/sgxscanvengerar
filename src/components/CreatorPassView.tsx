import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  FileSpreadsheet,
  Moon,
  QrCode,
  Sparkles,
  Sun,
  UserPlus,
  Volume2,
  VolumeX,
  Wrench
} from 'lucide-react';
import { PILLAR_ORDER, SGX_PILLARS } from '../data/sgxCatalog';
import type { HighbotShopItem } from '../lib/pilotAvatar';
import type {
  CreatorProfile,
  CreatorRoleId,
  HuntRelic,
  PilotConfig,
  RolodexContact
} from '../types/sgx';
import { PilotBuilder } from './PilotBuilder';
import { SgxForgeModal } from './SgxForgeModal';
import { SgxHoloStudio } from './SgxHoloStudio';
import { SgxPilotGlyph } from './SgxPilotGlyph';

interface CreatorPassViewProps {
  profile: CreatorProfile;
  onUpdateProfile: (next: CreatorProfile, isHighbotEdit?: boolean) => void;
  onHoloExported: () => void;
  relics: HuntRelic[];
  unlockedIds: Set<string>;
  totalXp: number;
  availableXp: number;
  onUnlockUpgrade?: (item: HighbotShopItem) => boolean;
  contacts?: RolodexContact[];
  onOpenScanner?: () => void;
  liteMode: boolean;
  onToggleLiteMode: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSound?: (freq?: number) => void;
}

type StudioSubTab = 'holo' | 'highbot' | 'network';
const CONTACTS_PER_PAGE = 4;

function buildHexPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, idx) => {
    const a = (idx / 6) * Math.PI * 2 - Math.PI / 2;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
}

function escapeVCard(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function escapeCsv(val: string): string {
  if (/[",\n]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CreatorPassView({
  profile,
  onUpdateProfile,
  onHoloExported,
  relics,
  unlockedIds,
  totalXp,
  availableXp,
  onUnlockUpgrade,
  contacts = [],
  onOpenScanner,
  liteMode,
  onToggleLiteMode,
  soundMuted,
  onToggleSound,
  theme,
  onToggleTheme,
  onSound
}: CreatorPassViewProps) {
  const [studioTab, setStudioTab] = useState<StudioSubTab>('holo');
  const [networkMobilePane, setNetworkMobilePane] = useState<'map' | 'list'>('map');
  const [forgeOpen, setForgeOpen] = useState<'create' | 'edit' | null>(null);
  const [contactPage, setContactPage] = useState(0);

  const affinityMeta = SGX_PILLARS[profile.affinity];

  const sealedPillars = PILLAR_ORDER.filter((key) =>
    relics.some((r) => r.pillar === key && unlockedIds.has(r.id))
  );

  const handlePilotChange = (nextPilot: PilotConfig) => {
    onUpdateProfile({ ...profile, pilot: nextPilot }, true);
  };

  const handleRoleChange = (role: CreatorRoleId) => {
    onUpdateProfile({ ...profile, role }, false);
  };

  const contactNodes = contacts.map((contact, idx) => {
    const pKey =
      contact.pillar && PILLAR_ORDER.includes(contact.pillar)
        ? contact.pillar
        : PILLAR_ORDER[idx % PILLAR_ORDER.length];
    const sectorIdx = PILLAR_ORDER.indexOf(pKey);
    const baseAngle = ((sectorIdx + 0.5) / 6) * Math.PI * 2 - Math.PI / 2;
    const jitter = ((idx % 3) - 1) * 0.22;
    const dist = 210 + ((idx * 67) % 160);
    return {
      contact,
      sector: sectorIdx,
      pillar: pKey,
      x: 500 + Math.cos(baseAngle + jitter) * dist,
      y: 500 + Math.sin(baseAngle + jitter) * dist
    };
  });

  const activePillarsInNetwork = Array.from(
    new Set([profile.affinity, ...contactNodes.map((n) => n.pillar)])
  );

  const totalContactPages = Math.max(1, Math.ceil(contacts.length / CONTACTS_PER_PAGE));
  const safeContactPage = Math.min(contactPage, totalContactPages - 1);
  const visibleContacts = contacts.slice(
    safeContactPage * CONTACTS_PER_PAGE,
    (safeContactPage + 1) * CONTACTS_PER_PAGE
  );

  return (
    <div className="h-full min-h-0 flex flex-col gap-2 sm:gap-3 overflow-hidden">
      {/* Compact Unified Studio Bar (Profile + Sub-Tabs + System Preferences) */}
      <section className="shrink-0 sgx-panel sgx-visor py-2 px-3 sm:py-2.5 sm:px-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 sm:gap-3">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 bg-[#07080b] border border-[#00DDFF]/35 flex items-center justify-center shrink-0 overflow-hidden">
              <SgxPilotGlyph config={profile.pilot} size={36} liteMode={liteMode} />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase text-[var(--telemetry)] truncate">
                {profile.passCode} · N.º {profile.serial}
              </p>
              <div className="flex items-center gap-2">
                <h1 className="font-['Orbitron'] font-bold text-xs sm:text-base uppercase text-[var(--ink)] truncate">
                  {profile.fullName || profile.callsign}
                </h1>
                <span className="text-xs font-mono hidden sm:inline" style={{ color: affinityMeta.textColor }}>
                  · {affinityMeta.upperKey}
                </span>
                <span className="text-xs font-mono text-[#00DDFF] hidden md:inline">
                  · {availableXp} XP
                </span>
              </div>
            </div>
          </div>

          {/* Mobile inline system icons on Row 1 */}
          <div className="flex lg:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleLiteMode}
              aria-pressed={liteMode}
              title={liteMode ? 'Modo Ligero: ON' : 'Modo Ligero: OFF'}
              className={`w-8 h-8 border flex items-center justify-center cursor-pointer transition-colors ${
                liteMode
                  ? 'border-[#FDCC0D] bg-[#FDCC0D] text-[#050505]'
                  : 'border-[var(--panel-line)] text-[var(--ink-muted)]'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={!soundMuted}
              title={soundMuted ? 'Audio: Silenciado' : 'Audio HUD: Activo'}
              className="w-8 h-8 border border-[var(--panel-line)] text-[var(--ink-muted)] flex items-center justify-center cursor-pointer transition-colors"
            >
              {soundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#00DDFF]" />}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Cambiar a Tema Claro' : 'Cambiar a HUD Oscuro'}
              className="w-8 h-8 border border-[var(--panel-line)] text-[var(--ink-muted)] flex items-center justify-center cursor-pointer transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Sub-Tabs (4-column crisp bar on mobile, inline flex on desktop) */}
        <div className="grid grid-cols-4 lg:flex lg:flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onSound?.(640);
              setStudioTab('holo');
            }}
            className={`min-h-[34px] px-2 lg:px-3 text-[11px] lg:text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer whitespace-nowrap flex items-center justify-center ${
              studioTab === 'holo'
                ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <span className="lg:hidden">Holo</span>
            <span className="hidden lg:inline">Holo Card</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSound?.(700);
              setStudioTab('highbot');
            }}
            className={`min-h-[34px] px-2 lg:px-3 text-[11px] lg:text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1 ${
              studioTab === 'highbot'
                ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 hidden sm:inline" />
            <span className="lg:hidden">Highbot</span>
            <span className="hidden lg:inline">Highbot 2D/3D</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSound?.(680);
              setStudioTab('network');
            }}
            className={`min-h-[34px] px-2 lg:px-3 text-[11px] lg:text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1 ${
              studioTab === 'network'
                ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5 hidden sm:inline" />
            <span className="lg:hidden">Red ({contacts.length})</span>
            <span className="hidden lg:inline">Rolodex ({contacts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSound?.(760);
              setForgeOpen('create');
            }}
            className="min-h-[34px] px-2 lg:px-3 text-[11px] lg:text-xs font-['Chakra_Petch'] uppercase tracking-wider border border-[#B87000] text-[#FDCC0D] hover:bg-[#B87000] hover:text-[#050505] cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5 hidden sm:inline" />
            <span className="lg:hidden">Forja</span>
            <span className="hidden lg:inline">La Forja</span>
          </button>

          {/* Desktop System Controls inline */}
          <span className="h-5 w-px bg-[var(--line)] mx-1 hidden lg:inline-block" aria-hidden="true" />
          <button
            type="button"
            onClick={onToggleLiteMode}
            aria-pressed={liteMode}
            title={liteMode ? 'Modo Ligero: ON' : 'Modo Ligero: OFF'}
            className={`hidden lg:flex w-9 h-9 border items-center justify-center cursor-pointer transition-colors ${
              liteMode
                ? 'border-[#FDCC0D] bg-[#FDCC0D] text-[#050505]'
                : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Cpu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={!soundMuted}
            title={soundMuted ? 'Audio: Silenciado' : 'Audio HUD: Activo'}
            className="hidden lg:flex w-9 h-9 border border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)] items-center justify-center cursor-pointer transition-colors"
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#00DDFF]" />}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Cambiar a Tema Claro' : 'Cambiar a HUD Oscuro'}
            className="hidden lg:flex w-9 h-9 border border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)] items-center justify-center cursor-pointer transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </section>

      {/* Main Content Area (100% locked inside remaining viewport height, zero scroll) */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* SUB-VIEW 1: AUTHENTIC HOLO CARD STUDIO */}
        {studioTab === 'holo' && (
          <section className="sgx-panel flex-1 min-h-0 flex flex-col overflow-hidden">
            <SgxHoloStudio
              profile={profile}
              totalXp={totalXp}
              liteMode={liteMode}
              onEditPass={() => setForgeOpen('edit')}
              onEditAvatar={() => setStudioTab('highbot')}
              onChangeRole={handleRoleChange}
              onHoloExported={onHoloExported}
              onSound={onSound}
            />
          </section>
        )}

        {/* SUB-VIEW 2: AUTHENTIC 6-TAB HIGHBOT BUILDER */}
        {studioTab === 'highbot' && (
          <section className="sgx-panel flex-1 min-h-0 flex flex-col overflow-hidden">
            <PilotBuilder
              value={profile.pilot}
              onChange={handlePilotChange}
              accent={affinityMeta.color}
              callsign={profile.callsign}
              liteMode={liteMode}
              availableXp={availableXp}
              ownedUpgrades={profile.ownedUpgrades}
              onUnlockUpgrade={onUnlockUpgrade}
              onSound={onSound}
            />
          </section>
        )}

        {/* SUB-VIEW 3: CONSTELLATION & ROLODEX NETWORKING */}
        {studioTab === 'network' && (
          <section className="sgx-panel flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2">
              <div>
                <p className="sgx-type-telemetry text-[11px]">
                  CONSTELACIÓN DE CREADORES · INTERCAMBIO QR (+50 XP)
                </p>
                <h2 className="font-['Orbitron'] font-bold text-sm uppercase text-[var(--ink)]">
                  Tu Red y Rolodex del Summit
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSound?.(720);
                    const entries =
                      contacts.length > 0
                        ? contacts.map((c) => {
                            const pMeta = c.pillar ? SGX_PILLARS[c.pillar] : affinityMeta;
                            return [
                              'BEGIN:VCARD',
                              'VERSION:3.0',
                              `FN:${escapeVCard(c.name)}`,
                              `NICKNAME:${escapeVCard(c.callsign)}`,
                              c.organization ? `ORG:${escapeVCard(c.organization)}` : '',
                              c.roleTitle ? `TITLE:${escapeVCard(c.roleTitle)}` : '',
                              `NOTE:${escapeVCard(`Spatialgineers Summit · Pilar ${pMeta.label} · Código ${c.code}`)}`,
                              'END:VCARD'
                            ]
                              .filter(Boolean)
                              .join('\r\n');
                          })
                        : [
                            [
                              'BEGIN:VCARD',
                              'VERSION:3.0',
                              `FN:${escapeVCard(profile.fullName || profile.callsign)}`,
                              `NICKNAME:${escapeVCard(profile.callsign)}`,
                              profile.organization ? `ORG:${escapeVCard(profile.organization)}` : '',
                              profile.roleTitle ? `TITLE:${escapeVCard(profile.roleTitle)}` : '',
                              profile.email ? `EMAIL;TYPE=INTERNET:${escapeVCard(profile.email)}` : '',
                              `NOTE:${escapeVCard(`SGX Pass ${profile.passCode} · Pilar ${affinityMeta.label} · Spatialgineers Summit`)}`,
                              'END:VCARD'
                            ]
                              .filter(Boolean)
                              .join('\r\n')
                          ];
                    triggerFileDownload(
                      contacts.length > 0
                        ? 'sgx-rolodex-summit.vcf'
                        : `sgx-pass-${profile.callsign.toLowerCase()}.vcf`,
                      entries.join('\r\n'),
                      'text/vcard;charset=utf-8'
                    );
                  }}
                  className="sgx-btn sgx-btn--subtle sgx-btn--sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{contacts.length > 0 ? 'vCard (.vcf)' : 'Mi vCard'}</span>
                </button>

                {contacts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onSound?.(740);
                      const headers = [
                        'Nombre',
                        'Alias',
                        'Rol',
                        'Organizacion',
                        'Pilar',
                        'Codigo_SGX',
                        'Fecha'
                      ];
                      const rows = contacts.map((c) => {
                        const pMeta = c.pillar ? SGX_PILLARS[c.pillar] : affinityMeta;
                        return [
                          c.name,
                          `@${c.callsign}`,
                          c.roleTitle || '',
                          c.organization || '',
                          pMeta.label,
                          c.code,
                          new Date(c.addedAt).toISOString()
                        ]
                          .map((v) => escapeCsv(String(v)))
                          .join(',');
                      });
                      triggerFileDownload(
                        'sgx-rolodex-summit.csv',
                        `\uFEFF${[headers.join(','), ...rows].join('\r\n')}`,
                        'text/csv;charset=utf-8'
                      );
                    }}
                    className="sgx-btn sgx-btn--subtle sgx-btn--sm"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                )}

                {onOpenScanner && (
                  <button
                    type="button"
                    onClick={onOpenScanner}
                    className="sgx-btn sgx-btn--primary sgx-btn--sm"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span className="sm:hidden">Escanear</span>
                    <span className="hidden sm:inline">Escanear Pase QR</span>
                  </button>
                )}
              </div>
            </div>

            {/* Mobile 2-pane switcher (Constelación vs Contactos) */}
            <div className="lg:hidden shrink-0 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setNetworkMobilePane('map')}
                className={`min-h-[36px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer ${
                  networkMobilePane === 'map'
                    ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                    : 'bg-[#0b1220] text-[var(--ink-muted)] border-[var(--panel-line)]'
                }`}
              >
                01. Constelación
              </button>
              <button
                type="button"
                onClick={() => setNetworkMobilePane('list')}
                className={`min-h-[36px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer ${
                  networkMobilePane === 'list'
                    ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                    : 'bg-[#0b1220] text-[var(--ink-muted)] border-[var(--panel-line)]'
                }`}
              >
                02. Contactos ({contacts.length})
              </button>
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-stretch overflow-hidden">
              {/* Left: Constellation SVG constrained to height */}
              <div
                className={`lg:col-span-6 bg-[#07080b] border border-white/10 p-3 items-center justify-center min-h-0 overflow-hidden ${
                  networkMobilePane === 'map' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <svg
                  viewBox="0 0 1000 1000"
                  className="max-h-full max-w-full aspect-square"
                  role="img"
                  aria-label="Mapa de tu red de creadores"
                >
                  <defs>
                    <radialGradient id="sgx-cst-bg" cx="50%" cy="50%" r="50%">
                      <stop offset="0" stopColor="#32527B" stopOpacity="0.3" />
                      <stop offset="1" stopColor="#050505" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <circle cx="500" cy="500" r="490" fill="url(#sgx-cst-bg)" />
                  {[160, 300, 440].map((rad) => (
                    <polygon
                      key={rad}
                      points={buildHexPoints(500, 500, rad)}
                      fill="none"
                      stroke="rgba(0, 221, 255, 0.16)"
                      strokeWidth="1.5"
                    />
                  ))}

                  {PILLAR_ORDER.map((pKey, idx) => {
                    const angle = (idx / 6) * Math.PI * 2 - Math.PI / 2;
                    const labelAngle = ((idx + 0.5) / 6) * Math.PI * 2 - Math.PI / 2;
                    const meta = SGX_PILLARS[pKey];
                    const isOn = activePillarsInNetwork.includes(pKey);
                    return (
                      <g key={pKey}>
                        <line
                          x1="500"
                          y1="500"
                          x2={500 + Math.cos(angle) * 460}
                          y2={500 + Math.sin(angle) * 460}
                          stroke="rgba(255,255,255,0.12)"
                          strokeWidth="1"
                        />
                        <text
                          x={500 + Math.cos(labelAngle) * 405}
                          y={500 + Math.sin(labelAngle) * 405}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill={isOn ? meta.textColor : 'rgba(255,255,255,0.45)'}
                          fontSize="24"
                          fontFamily="Orbitron, sans-serif"
                          fontWeight="700"
                        >
                          {meta.upperKey}
                        </text>
                      </g>
                    );
                  })}

                  {contactNodes.map((node) => {
                    const col = SGX_PILLARS[node.pillar].color;
                    return (
                      <g key={node.contact.code}>
                        <line
                          x1="500"
                          y1="500"
                          x2={node.x}
                          y2={node.y}
                          stroke={col}
                          strokeOpacity="0.45"
                          strokeWidth="2"
                        />
                        <polygon
                          points={buildHexPoints(node.x, node.y, 16)}
                          fill={col}
                          stroke="#050505"
                          strokeWidth="3"
                        />
                        <text
                          x={node.x}
                          y={node.y + 34}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="20"
                          fontFamily='"Share Tech Mono", monospace'
                        >
                          {node.contact.callsign || node.contact.name.split(/\s+/)[0]}
                        </text>
                      </g>
                    );
                  })}

                  <g>
                    <polygon
                      points={buildHexPoints(500, 500, 30)}
                      fill="#050505"
                      stroke={affinityMeta.color}
                      strokeWidth="4"
                    />
                    <circle cx="500" cy="500" r="10" fill="#FDCC0D" />
                    <text
                      x="500"
                      y="555"
                      textAnchor="middle"
                      fill="#FDCC0D"
                      fontSize="22"
                      fontFamily='"Share Tech Mono", monospace'
                    >
                      {profile.callsign || 'TÚ'}
                    </text>
                  </g>
                </svg>
              </div>

              {/* Right: Stats + Paginated Contact Deck */}
              <div
                className={`lg:col-span-6 flex-col justify-between gap-2.5 sm:gap-3 min-h-0 overflow-hidden ${
                  networkMobilePane === 'list' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div className="shrink-0 grid grid-cols-3 gap-2 text-center bg-[#0d0f13] border border-white/10 p-2.5">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-white/60">
                      Conexiones
                    </span>
                    <strong className="font-mono text-lg text-[#FDCC0D]">
                      {contacts.length}
                    </strong>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-white/60">
                      Pilares Red
                    </span>
                    <strong className="font-mono text-lg text-[#00DDFF]">
                      {activePillarsInNetwork.length}/6
                    </strong>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-white/60">
                      Sellos AR
                    </span>
                    <strong className="font-mono text-lg text-white">
                      {sealedPillars.length}/6
                    </strong>
                  </div>
                </div>

                {contacts.length === 0 ? (
                  <div className="flex-1 bg-[#0d0f13] border border-white/10 p-5 flex flex-col items-center justify-center text-center gap-3">
                    <p className="text-sm text-white/80 max-w-sm">
                      Escanea el reverso de la Holo Card de otro Creador para sumarlo a tu
                      constelación y ganar +50 XP por conexión.
                    </p>
                    {onOpenScanner && (
                      <button
                        type="button"
                        onClick={onOpenScanner}
                        className="sgx-btn sgx-btn--primary sgx-btn--sm"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>Escanear un pase</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <ul className="flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto lg:overflow-hidden">
                      {visibleContacts.map((c) => {
                        const pMeta = c.pillar ? SGX_PILLARS[c.pillar] : affinityMeta;
                        return (
                          <li
                            key={c.code}
                            className="p-2.5 bg-[#0d0f13] border border-white/15 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="font-['Orbitron'] text-xs font-bold text-white uppercase truncate">
                                {c.name}{' '}
                                <span className="font-mono text-[#00DDFF] font-normal">
                                  @{c.callsign}
                                </span>
                              </p>
                              {(c.roleTitle || c.organization) && (
                                <p className="text-xs text-white/70 truncate">
                                  {[c.roleTitle, c.organization].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </div>
                            <span
                              className="font-mono text-xs px-2 py-0.5 border shrink-0"
                              style={{
                                color: pMeta.textColor,
                                borderColor: pMeta.color
                              }}
                            >
                              {pMeta.upperKey}
                            </span>
                          </li>
                        );
                      })}
                    </ul>

                    {totalContactPages > 1 && (
                      <div className="shrink-0 flex items-center justify-between text-xs font-mono border border-white/10 px-3 py-1.5 bg-[#0d0f13]">
                        <span className="text-white/60">
                          Página {safeContactPage + 1}/{totalContactPages}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={safeContactPage === 0}
                            onClick={() => setContactPage((p) => Math.max(0, p - 1))}
                            className="px-2 py-1 border border-white/20 text-white disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={safeContactPage >= totalContactPages - 1}
                            onClick={() =>
                              setContactPage((p) => Math.min(totalContactPages - 1, p + 1))
                            }
                            className="px-2 py-1 border border-white/20 text-white disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {forgeOpen && (
        <SgxForgeModal
          profile={profile}
          editMode={forgeOpen === 'edit'}
          liteMode={liteMode}
          availableXp={availableXp}
          onUnlockUpgrade={onUnlockUpgrade}
          onSaveProfile={(next) => onUpdateProfile(next, true)}
          onClose={() => setForgeOpen(null)}
          onSound={onSound}
        />
      )}
    </div>
  );
}
