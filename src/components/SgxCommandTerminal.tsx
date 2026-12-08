import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Cpu,
  Flame,
  KeyRound,
  Moon,
  Orbit,
  QrCode,
  Radio,
  Sun,
  Terminal,
  UserCheck,
  Volume2,
  VolumeX,
  X,
  Zap
} from 'lucide-react';
import { ENGINEERING_CODES, ENERGY_CELLS } from '../data/sgxCatalog';
import type { AppTab } from '../types/sgx';

interface SgxCommandTerminalProps {
  open: boolean;
  onClose: () => void;
  activeTab: AppTab;
  onNavigateTab: (tab: AppTab) => void;
  onOpenScanner: () => void;
  onTriggerPulse: () => void;
  onRedeemCode: (rawCode: string) => { ok: boolean; message: string };
  redeemedCodes: string[];
  collectedCellsCount: number;
  energy: number;
  overdriveActive: boolean;
  liteMode: boolean;
  onToggleLiteMode: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  description: string;
  shortcut?: string;
  category: 'Navegación' | 'Acciones' | 'Sistema';
  keywords: string;
  icon: typeof Orbit;
  run: () => void;
}

export function SgxCommandTerminal({
  open,
  onClose,
  activeTab,
  onNavigateTab,
  onOpenScanner,
  onTriggerPulse,
  onRedeemCode,
  redeemedCodes,
  collectedCellsCount,
  energy,
  overdriveActive,
  liteMode,
  onToggleLiteMode,
  soundMuted,
  onToggleSound,
  theme,
  onToggleTheme
}: SgxCommandTerminalProps) {
  const [query, setQuery] = useState('');
  const [statusLog, setStatusLog] = useState<{ ok: boolean; text: string } | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setStatusLog(null);
    setSelectedIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  const commands = useMemo<CommandItem[]>(
    () => [
      {
        id: 'nav-core',
        label: 'Ir a Núcleo Orbital 3D',
        description: 'Inspecciona los 6 pilares 3D y emite pulsos energéticos',
        shortcut: '1',
        category: 'Navegación',
        keywords: 'nucleo 3d pilares orbita core',
        icon: Orbit,
        run: () => {
          onNavigateTab('core');
          onClose();
        }
      },
      {
        id: 'nav-vault',
        label: 'Ir a Bóveda AR',
        description: 'Colección de reliquias desbloqueadas para proyección WebXR',
        shortcut: '2',
        category: 'Navegación',
        keywords: 'boveda ar reliquias coleccion vault',
        icon: Box,
        run: () => {
          onNavigateTab('vault');
          onClose();
        }
      },
      {
        id: 'nav-radar',
        label: 'Ir a Radar Sectorial',
        description: 'Mapa táctico de pistas y marcadores del Summit',
        shortcut: '3',
        category: 'Navegación',
        keywords: 'radar pistas mapa campo',
        icon: Compass,
        run: () => {
          onNavigateTab('radar');
          onClose();
        }
      },
      {
        id: 'nav-reactor',
        label: 'Ir a Reactor XP y Canje',
        description: 'Misiones activas, calendario oficial y recompensas XP',
        shortcut: '4',
        category: 'Navegación',
        keywords: 'reactor misiones xp vouchers premios',
        icon: Flame,
        run: () => {
          onNavigateTab('reactor');
          onClose();
        }
      },
      {
        id: 'nav-pass',
        label: 'Ir a Tu Estudio · Mi Pase SGX',
        description: 'Holo Card 3D, constructor Highbot y Rolodex de Creadores',
        shortcut: '5',
        category: 'Navegación',
        keywords: 'pase holo card highbot rolodex estudio',
        icon: UserCheck,
        run: () => {
          onNavigateTab('pass');
          onClose();
        }
      },
      {
        id: 'act-scanner',
        label: 'Abrir Escáner QR / Código',
        description: 'Canjea reliquias AR o conecta pases de otros Creadores',
        shortcut: 'QR',
        category: 'Acciones',
        keywords: 'escanear qr codigo reliquia pase',
        icon: QrCode,
        run: () => {
          onClose();
          onOpenScanner();
        }
      },
      {
        id: 'act-pulse',
        label: 'Emitir Pulso SGX',
        description: 'Onda expansiva en el Núcleo 3D y carga +15% de Energía',
        shortcut: 'P',
        category: 'Acciones',
        keywords: 'pulso energia overdrive onda reactor',
        icon: Radio,
        run: () => {
          onTriggerPulse();
          setStatusLog({ ok: true, text: 'Pulso SGX emitido · Energía cargada (+15%).' });
        }
      },
      {
        id: 'sys-lite',
        label: liteMode ? 'Desactivar Modo Ligero' : 'Activar Modo Ligero',
        description: 'Reduce shaders, partículas y animaciones para ahorrar batería',
        category: 'Sistema',
        keywords: 'ligero lite rendimiento bateria',
        icon: Cpu,
        run: () => {
          onToggleLiteMode();
          setStatusLog({
            ok: true,
            text: liteMode ? 'Modo Ligero desactivado.' : 'Modo Ligero activado.'
          });
        }
      },
      {
        id: 'sys-sound',
        label: soundMuted ? 'Activar Audio HUD' : 'Silenciar Audio HUD',
        description: 'Efectos táctiles WebAudio para botones, pulsos y desbloqueos',
        category: 'Sistema',
        keywords: 'audio sonido silenciar mute',
        icon: soundMuted ? Volume2 : VolumeX,
        run: () => {
          onToggleSound();
          setStatusLog({
            ok: true,
            text: soundMuted ? 'Audio HUD activado.' : 'Audio HUD silenciado.'
          });
        }
      },
      {
        id: 'sys-theme',
        label: theme === 'dark' ? 'Cambiar a Tema Claro' : 'Cambiar a HUD Oscuro',
        description: 'Alterna entre HUD espacial oscuro y superficie clara',
        category: 'Sistema',
        keywords: 'tema claro oscuro dark light',
        icon: theme === 'dark' ? Sun : Moon,
        run: () => {
          onToggleTheme();
          setStatusLog({
            ok: true,
            text: theme === 'dark' ? 'Tema Claro activado.' : 'HUD Oscuro activado.'
          });
        }
      }
    ],
    [
      liteMode,
      onClose,
      onNavigateTab,
      onOpenScanner,
      onToggleLiteMode,
      onToggleSound,
      onToggleTheme,
      onTriggerPulse,
      soundMuted,
      theme
    ]
  );

  const normalizedQuery = query.trim().toUpperCase();

  const matchingCode = useMemo(
    () => ENGINEERING_CODES.find((c) => c.code === normalizedQuery),
    [normalizedQuery]
  );

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filteredCommands.length ? (prev + 1) % filteredCommands.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filteredCommands.length
            ? (prev - 1 + filteredCommands.length) % filteredCommands.length
            : 0
        );
      } else if (e.key === 'Enter') {
        if (matchingCode) {
          e.preventDefault();
          const res = onRedeemCode(matchingCode.code);
          setStatusLog({ ok: res.ok, text: res.message });
          setQuery('');
          return;
        }
        if (filteredCommands.length > 0) {
          e.preventDefault();
          filteredCommands[Math.min(selectedIndex, filteredCommands.length - 1)]?.run();
          return;
        }
        if (normalizedQuery.length >= 4) {
          e.preventDefault();
          const res = onRedeemCode(normalizedQuery);
          setStatusLog({ ok: res.ok, text: res.message });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, filteredCommands, selectedIndex, matchingCode, normalizedQuery, onRedeemCode]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05080F]/85 flex items-start justify-center p-4 pt-14 sm:pt-20 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Terminal de Mando SGX"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl sgx-panel sgx-panel--solid sgx-visor space-y-4"
        style={{ '--pillar': overdriveActive ? '#FDCC0D' : '#00DDFF' } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-[#00DDFF]" />
            <span className="font-['Orbitron'] text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--ink)]">
              Terminal de Mando SGX
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-[var(--ink-muted)]">
            <span>
              ENERGÍA:{' '}
              <strong className={overdriveActive ? 'text-[#FDCC0D]' : 'text-[#00DDFF]'}>
                {overdriveActive ? 'OVERDRIVE 2×' : `${Math.round(energy)}%`}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              CELDAS:{' '}
              <strong className="text-[#FDCC0D]">
                {collectedCellsCount}/{ENERGY_CELLS.length}
              </strong>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center border border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              aria-label="Cerrar terminal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Command Input */}
        <div className="flex items-center gap-2 bg-[var(--surface)] border border-[var(--panel-line)] focus-within:border-[#FDCC0D] px-3">
          <span className="font-mono text-xs text-[#00DDFF] select-none">SGX&gt;</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca un comando o escribe un código de ingeniería (ej. HIGHBOT, SPATIAL)..."
            className="w-full min-h-[44px] bg-transparent text-sm font-mono text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          {matchingCode && (
            <button
              type="button"
              onClick={() => {
                const res = onRedeemCode(matchingCode.code);
                setStatusLog({ ok: res.ok, text: res.message });
                setQuery('');
              }}
              className="sgx-btn sgx-btn--primary sgx-btn--sm shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Ejecutar</span>
            </button>
          )}
        </div>

        {/* Status feedback */}
        {statusLog && (
          <div
            className={`px-3 py-2 border font-mono text-xs flex items-center justify-between gap-2 ${
              statusLog.ok
                ? 'border-[#00DDFF]/60 bg-[#00DDFF]/10 text-[var(--ink)]'
                : 'border-[#FFBB00]/60 bg-[#FFBB00]/10 text-[#FFBB00]'
            }`}
            role="status"
          >
            <span>{statusLog.text}</span>
            <span className="text-[10px] uppercase opacity-75">
              {statusLog.ok ? 'OK' : 'AVISO'}
            </span>
          </div>
        )}

        {/* Command List */}
        <div className="max-h-[300px] overflow-y-auto space-y-1 pr-1">
          {filteredCommands.length === 0 ? (
            <div className="p-4 border border-[var(--line)] bg-[var(--surface)]/60 text-xs font-mono text-[var(--ink-muted)] space-y-2">
              <p>
                No hay comandos con &ldquo;{query}&rdquo;. Presiona <strong className="text-[#FDCC0D]">Enter</strong> si intentas validar un código de ingeniería.
              </p>
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === selectedIndex;
              const isCurrentRoute = cmd.id === `nav-${activeTab}`;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={cmd.run}
                  className={`w-full text-left px-3 py-2.5 border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#FDCC0D] bg-[#FDCC0D]/12 text-[var(--ink)]'
                      : 'border-[var(--line)] bg-[var(--surface)]/55 text-[var(--ink)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-[#FDCC0D]' : 'text-[#00DDFF]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="font-['Chakra_Petch'] text-sm font-semibold uppercase tracking-wide truncate">
                        {cmd.label}
                        {isCurrentRoute && (
                          <span className="ml-2 font-mono text-[10px] text-[#00DDFF]">
                            ACTUAL
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[var(--ink-muted)] truncate">{cmd.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono uppercase text-[var(--ink-muted)] hidden sm:inline">
                      {cmd.category}
                    </span>
                    {cmd.shortcut && (
                      <kbd className="px-1.5 py-0.5 text-[10px] font-mono border border-[var(--panel-line)] text-[#FDCC0D]">
                        {cmd.shortcut}
                      </kbd>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Engineering Codes Footer */}
        <div className="border-t border-[var(--line)] pt-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-2 text-[var(--ink-muted)]">
            <Zap className="w-3.5 h-3.5 text-[#FDCC0D]" />
            <span>
              Códigos de ingeniería:{' '}
              <strong className="text-[var(--ink)]">
                {redeemedCodes.length}/{ENGINEERING_CODES.length}
              </strong>
            </span>
            <span className="hidden sm:inline opacity-75">
              (Prueba: HIGHBOT · SPATIAL · GUILD · OVERDRIVE)
            </span>
          </div>
          <span className="text-[var(--ink-muted)]">ESC para cerrar · P para Pulso</span>
        </div>
      </div>
    </div>
  );
}
