import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { preloadHighbot } from '../lib/highbot3d';
import {
  findShopItem,
  getEtchTextureUrl,
  getPilotInkColor,
  HEADGEAR_SOCKETS,
  HEADGEAR_TOP_BUTTON,
  normalizePilotConfig,
  PILOT_BOT_PRESETS,
  PILOT_CHEST_STYLE_OPTIONS,
  PILOT_COLOR_CHANNELS,
  PILOT_COLOR_NAMES,
  PILOT_EYELID_OPTIONS,
  PILOT_HEADGEAR_OPTIONS,
  PILOT_INK_OPTIONS,
  PILOT_PALETTE,
  PILOT_PATTERN_OPTIONS,
  PILOT_PLATE_OPTIONS,
  PILOT_RELIC_OPTIONS,
  PILOT_TILE_OPTIONS,
  PILOT_TOGGLEABLE_PARTS,
  PILOT_VISOR_OPTIONS,
  stripUnownedItems,
  surprisePilotConfig,
  varyPilotConfig,
  type HighbotShopItem
} from '../lib/pilotAvatar';
import type { PilotConfig } from '../types/sgx';
import { HighbotArButton } from './HighbotArButton';
import { SgxPilot3D } from './SgxPilot3D';
import { SgxPilotGlyph } from './SgxPilotGlyph';

type BuilderTab = 'bots' | 'parts' | 'face' | 'plates' | 'colors' | 'texture';

const BUILDER_TABS: BuilderTab[] = ['bots', 'parts', 'face', 'plates', 'colors', 'texture'];

const TAB_LABELS: Record<BuilderTab, string> = {
  bots: 'Bots',
  parts: 'Piezas',
  face: 'Cara',
  plates: 'Pilares',
  colors: 'Colores',
  texture: 'Textura'
};

interface PilotBuilderProps {
  value: PilotConfig;
  onChange: (next: PilotConfig) => void;
  accent?: string;
  callsign?: string;
  compact?: boolean;
  liteMode?: boolean;
  availableXp?: number;
  ownedUpgrades?: string[];
  onUnlockUpgrade?: (item: HighbotShopItem) => boolean;
  onSound?: (freq?: number) => void;
}

export function PilotBuilder({
  value,
  onChange,
  accent = '#FDCC0D',
  callsign,
  compact = false,
  liteMode = false,
  availableXp = 0,
  ownedUpgrades = [],
  onUnlockUpgrade,
  onSound
}: PilotBuilderProps) {
  const config = useMemo(() => normalizePilotConfig(value, accent), [value, accent]);
  const [activeTab, setActiveTab] = useState<BuilderTab>('bots');
  const historyRef = useRef<PilotConfig[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [view3D, setView3D] = useState(!liteMode);
  const [selectedBotId, setSelectedBotId] = useState<string | null>(null);
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const [isNarrow, setIsNarrow] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth <= 860
  );
  const [pendingUnlock, setPendingUnlock] = useState<{
    item: HighbotShopItem;
    nextConfig: PilotConfig;
  } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 860px)');
    const sync = () => setIsNarrow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!liteMode) {
      void preloadHighbot();
    }
  }, [liteMode]);

  const checkLockedItem = (
    kind: HighbotShopItem['kind'],
    val: number | string
  ): HighbotShopItem | null => {
    const item = findShopItem(kind, val);
    return item && !ownedUpgrades.includes(item.id) ? item : null;
  };

  const lockBadgeText = (kind: HighbotShopItem['kind'], val: number | string): string => {
    const item = checkLockedItem(kind, val);
    return item ? ` 🔒 ${item.price} XP` : '';
  };

  const commitChange = (next: PilotConfig, freq = 760, allowOwnedList = ownedUpgrades) => {
    historyRef.current = [...historyRef.current.slice(-24), config];
    setCanUndo(true);
    onSound?.(freq);
    onChange(stripUnownedItems(next, allowOwnedList));
  };

  const handleSelectWithShopCheck = (
    kind: HighbotShopItem['kind'],
    val: number | string,
    nextConfig: PilotConfig
  ) => {
    const locked = checkLockedItem(kind, val);
    if (!locked) {
      setPendingUnlock(null);
      commitChange(nextConfig);
      return;
    }

    if (availableXp < locked.price) {
      setPendingUnlock(null);
      setShopNotice(
        `Esta mejora cuesta ${locked.price} XP y tienes ${availableXp} XP disponibles. ¡Desbloquea más reliquias AR o misiones para obtener XP!`
      );
      onSound?.(320);
      return;
    }

    setPendingUnlock({ item: locked, nextConfig });
    setShopNotice(null);
    onSound?.(640);
  };

  const confirmPendingUnlock = () => {
    if (!pendingUnlock) return;
    const { item, nextConfig } = pendingUnlock;
    const ok = onUnlockUpgrade ? onUnlockUpgrade(item) : true;
    if (!ok) {
      setShopNotice(`No se pudo desbloquear (${item.price} XP requeridos).`);
      setPendingUnlock(null);
      return;
    }
    const nextOwned = [...ownedUpgrades, item.id];
    setPendingUnlock(null);
    setShopNotice('¡Mejora desbloqueada para siempre en tu Highbot!');
    commitChange(nextConfig, 1200, nextOwned);
  };

  const handleUndo = () => {
    const prev = historyRef.current.pop();
    setCanUndo(historyRef.current.length > 0);
    if (prev) {
      onSound?.(420);
      onChange(prev);
    }
  };

  const handleSurprise = () => {
    setIsRolling(true);
    window.setTimeout(() => setIsRolling(false), 420);
    setSelectedBotId(null);
    commitChange(surprisePilotConfig(accent), 980);
  };

  const handleVary = () => {
    setSelectedBotId(null);
    commitChange(varyPilotConfig(config), 860);
  };

  const thumbSize = compact ? 52 : 60;

  const renderGridOptionCard = (
    id: string,
    isSelected: boolean,
    label: string,
    previewCfg: PilotConfig,
    onSelect: () => void
  ) => (
    <button
      key={id}
      type="button"
      role="option"
      aria-selected={isSelected}
      title={label}
      className={isSelected ? 'is-on' : ''}
      onClick={onSelect}
    >
      <SgxPilotGlyph config={previewCfg} size={thumbSize} vector />
      <span>{label}</span>
    </button>
  );

  const aboveHeadgearIndices = PILOT_HEADGEAR_OPTIONS.map((_, idx) => idx).filter(
    (idx) => idx > 0 && !HEADGEAR_SOCKETS.includes(idx) && !HEADGEAR_TOP_BUTTON.includes(idx)
  );

  return (
    <div
      className={`sgx-pilotb ${compact ? 'sgx-pilotb--compact' : ''}`}
      style={{ '--pilot-accent': config.colors.iris } as React.CSSProperties}
    >
      {/* Left Stage (Desktop) / Compact Split Header (Mobile): Preview + 2D/3D Controls */}
      <div className="sgx-pilotb__stage">
        {view3D ? (
          <div className="sgx-pilotb__preview sgx-pilotb__preview--3d w-full">
            <Suspense
              fallback={<SgxPilotGlyph config={config} size={isNarrow ? 110 : compact ? 130 : 175} />}
            >
              <SgxPilot3D
                config={config}
                height={isNarrow ? 132 : compact ? 210 : 240}
                liteMode={liteMode}
                showEmotes={!compact && !isNarrow}
                showWrenchToggle={!compact && !isNarrow}
                label="Tu Highbot en 3D. Arrastra para girarlo."
              />
            </Suspense>
          </div>
        ) : (
          <div className={`sgx-pilotb__preview ${isRolling ? 'is-rolling' : ''}`}>
            <SgxPilotGlyph
              config={config}
              size={isNarrow ? 112 : compact ? 135 : 180}
              animate
              liteMode={liteMode}
            />
            <span className="sgx-pilotb__floor" aria-hidden="true" />
          </div>
        )}

        <div className="sgx-pilotb__stage-controls">
          <div className="sgx-pilotb__view" role="group" aria-label="Vista">
            <button
              type="button"
              aria-pressed={!view3D}
              className={view3D ? '' : 'is-on'}
              onClick={() => setView3D(false)}
            >
              2D
            </button>
            <button
              type="button"
              aria-pressed={view3D}
              className={view3D ? 'is-on' : ''}
              onClick={() => {
                onSound?.(700);
                setView3D(true);
              }}
            >
              3D
            </button>
          </div>

          {callsign && <p className="sgx-pilotb__callsign">{callsign}</p>}

          <div className="sgx-pilotb__rolls">
            <button
              type="button"
              className="sgx-btn sgx-btn--sm"
              onClick={handleSurprise}
            >
              ⚄ Sorpresa
            </button>
            <button
              type="button"
              className="sgx-btn sgx-btn--sm sgx-btn--ground"
              onClick={handleVary}
            >
              ↻ Variar
            </button>
            <button
              type="button"
              className="sgx-btn sgx-btn--sm sgx-btn--ground"
              onClick={handleUndo}
              disabled={!canUndo}
            >
              ↶ Deshacer
            </button>
          </div>

          {!compact && (
            <HighbotArButton
              config={config}
              name={callsign || 'sgx'}
              onSound={() => onSound?.(820)}
            />
          )}
        </div>
      </div>

      {/* Right Panel: 6 Official Tabs (Bots · Piezas · Cara · Pilares · Colores · Textura) */}
      <div className="sgx-pilotb__panel">
        <div
          className="sgx-pilotb__tabs no-scrollbar"
          role="tablist"
          aria-label="Partes del Highbot"
        >
          {BUILDER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={activeTab === tab ? 'is-on' : ''}
              onClick={() => {
                onSound?.(640);
                setActiveTab(tab);
              }}
            >
              {TAB_LABELS[tab]}
            </button>
          ))}
        </div>

        {pendingUnlock ? (
          <div
            className="p-3 bg-[#1a1605] border border-[#FDCC0D] flex flex-wrap items-center justify-between gap-2"
            role="alert"
          >
            <p className="text-xs font-mono text-[#FDCC0D]">
              ¿Desbloquear mejora por <strong>{pendingUnlock.item.price} XP</strong>? Te quedan{' '}
              {availableXp - pendingUnlock.item.price} XP. Es tuya para siempre.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={confirmPendingUnlock}
                className="sgx-btn sgx-btn--sm"
              >
                Desbloquear ({pendingUnlock.item.price} XP)
              </button>
              <button
                type="button"
                onClick={() => setPendingUnlock(null)}
                className="sgx-btn sgx-btn--sm sgx-btn--ground"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <p className="sgx-pilotb__hint" role="status">
            {shopNotice ||
              `Mejoras 🔒: se desbloquean con XP. Tienes ${availableXp} XP para gastar.`}
          </p>
        )}

        {/* TAB 1: BOTS */}
        {activeTab === 'bots' && (
          <div className="sgx-pilotb__part">
            <p className="sgx-pilotb__hint">
              Empieza con un bot y hazlo tuyo en las otras pestañas.
            </p>
            <div className="sgx-pilotb__grid" role="listbox" aria-label="Bots">
              {PILOT_BOT_PRESETS.map((preset) =>
                renderGridOptionCard(
                  preset.id,
                  selectedBotId === preset.id,
                  preset.es,
                  preset.config,
                  () => {
                    setSelectedBotId(preset.id);
                    commitChange(
                      {
                        ...preset.config,
                        colors: { ...preset.config.colors },
                        parts: { ...preset.config.parts }
                      },
                      900
                    );
                  }
                )
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PIEZAS */}
        {activeTab === 'parts' && (
          <div className="sgx-pilotb__part grid grid-cols-1 lg:grid-cols-2 gap-3 content-start">
            <div className="space-y-2">
              <div className="sgx-pilotb__colorrow">
                <span className="sgx-pilotb__colorlabel">Piezas del modelo</span>
                <div className="sgx-pilotb__chips" role="group" aria-label="Piezas del modelo">
                  {PILOT_TOGGLEABLE_PARTS.map((part) => {
                    const isOn = config.parts[part.id];
                    return (
                      <button
                        key={part.id}
                        type="button"
                        aria-pressed={isOn}
                        className={isOn ? 'is-on' : ''}
                        onClick={() =>
                          commitChange({
                            ...config,
                            parts: { ...config.parts, [part.id]: !isOn }
                          })
                        }
                      >
                        {isOn ? '✓ ' : ''}
                        {part.es}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sgx-pilotb__colorrow">
                <span className="sgx-pilotb__colorlabel">Visor (en los sockets)</span>
                <div className="sgx-pilotb__chips" role="listbox" aria-label="Visor">
                  {PILOT_VISOR_OPTIONS.map((vs, idx) => {
                    const isSelected = config.visor === idx;
                    return (
                      <button
                        key={vs.en}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={isSelected ? 'is-on' : ''}
                        onClick={() =>
                          handleSelectWithShopCheck('visor', idx, {
                            ...config,
                            visor: idx
                          })
                        }
                      >
                        {vs.es}
                        {lockBadgeText('visor', idx)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {(
                [
                  ['sockets', 'Sockets laterales', HEADGEAR_SOCKETS],
                  ['top', 'Botón superior', HEADGEAR_TOP_BUTTON],
                  ['above', 'Sobre y detrás de la cabeza', aboveHeadgearIndices]
                ] as [string, string, number[]][]
              ).map(([groupKey, groupLabel, indices]) => (
                <div key={groupKey} className="sgx-pilotb__colorrow">
                  <span className="sgx-pilotb__colorlabel">{groupLabel}</span>
                  <div className="sgx-pilotb__chips" role="listbox" aria-label={groupLabel}>
                    {indices.map((hgIdx) => {
                      const isSelected = config.headgear === hgIdx;
                      return (
                        <button
                          key={hgIdx}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          className={isSelected ? 'is-on' : ''}
                          onClick={() =>
                            isSelected
                              ? commitChange({ ...config, headgear: 0 })
                              : handleSelectWithShopCheck('headgear', hgIdx, {
                                  ...config,
                                  headgear: hgIdx
                                })
                          }
                        >
                          {PILOT_HEADGEAR_OPTIONS[hgIdx].es}
                          {lockBadgeText('headgear', hgIdx)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: CARA */}
        {activeTab === 'face' && (
          <div className="sgx-pilotb__part">
            <span className="sgx-pilotb__colorlabel">Párpados</span>
            <div className="sgx-pilotb__grid" role="listbox" aria-label="Párpados">
              {PILOT_EYELID_OPTIONS.map((ey) =>
                renderGridOptionCard(
                  ey.id,
                  config.eyelid === ey.id,
                  ey.es,
                  { ...config, eyelid: ey.id },
                  () => commitChange({ ...config, eyelid: ey.id })
                )
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PILARES (PLACAS & EMBLEMA 3D EXTRA) */}
        {activeTab === 'plates' && (
          <div className="sgx-pilotb__part grid grid-cols-1 lg:grid-cols-2 gap-3 content-start">
            <div className="space-y-2">
              <div className="sgx-pilotb__colorrow">
                <span className="sgx-pilotb__colorlabel">Tu pilar en el pecho</span>
                <div className="sgx-pilotb__chips" role="listbox" aria-label="Pilar en el pecho">
                  {PILOT_CHEST_STYLE_OPTIONS.map((cs) => {
                    const isSelected = config.chestStyle === cs.id;
                    return (
                      <button
                        key={cs.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={isSelected ? 'is-on' : ''}
                        onClick={() =>
                          handleSelectWithShopCheck('chestStyle', cs.id, {
                            ...config,
                            chestStyle: cs.id
                          })
                        }
                      >
                        {cs.es}
                        {lockBadgeText('chestStyle', cs.id)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sgx-pilotb__colorrow">
                <span className="sgx-pilotb__colorlabel">Emblema 3D extra</span>
                <div className="sgx-pilotb__chips" role="listbox" aria-label="Emblema 3D extra">
                  {PILOT_RELIC_OPTIONS.map((rl) => {
                    const isSelected = config.relic === rl.id;
                    return (
                      <button
                        key={rl.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={isSelected ? 'is-on' : ''}
                        onClick={() =>
                          handleSelectWithShopCheck('relic', rl.id, {
                            ...config,
                            relic: rl.id
                          })
                        }
                      >
                        {rl.es}
                        {lockBadgeText('relic', rl.id)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {(
                [
                  ['chest', 'Placa Pecho'],
                  ['back', 'Placa Espalda']
                ] as const
              ).map(([slotKey, slotLabel]) => (
                <div key={slotKey} className="sgx-pilotb__colorrow">
                  <span className="sgx-pilotb__colorlabel">{slotLabel}</span>
                  <div className="sgx-pilotb__plates" role="listbox" aria-label={slotLabel}>
                    {PILOT_PLATE_OPTIONS.map((plate) => {
                      const isSelected = config[slotKey] === plate.id;
                      return (
                        <button
                          key={plate.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          className={isSelected ? 'is-on' : ''}
                          title={plate.es}
                          onClick={() =>
                            commitChange({ ...config, [slotKey]: plate.id })
                          }
                        >
                          <img src={plate.src} alt="" />
                          <span>{plate.es}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: COLORES */}
        {activeTab === 'colors' && (
          <div className="sgx-pilotb__colors grid grid-cols-1 lg:grid-cols-2 gap-2.5 content-start">
            {PILOT_COLOR_CHANNELS.map((channel) => (
              <div key={channel.id} className="sgx-pilotb__colorrow">
                <span className="sgx-pilotb__colorlabel">{channel.es}</span>
                <div className="sgx-pilotb__swatches">
                  {PILOT_PALETTE.map((hex) => {
                    const isSelected = config.colors[channel.id].toUpperCase() === hex;
                    const colorName = PILOT_COLOR_NAMES[hex]?.[0] || hex;
                    return (
                      <button
                        key={hex}
                        type="button"
                        className={isSelected ? 'is-on' : ''}
                        style={{ background: hex }}
                        aria-label={`${channel.es}: ${colorName}`}
                        aria-pressed={isSelected}
                        onClick={() =>
                          commitChange({
                            ...config,
                            colors: { ...config.colors, [channel.id]: hex }
                          })
                        }
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 6: TEXTURA */}
        {activeTab === 'texture' && (
          <div className="sgx-pilotb__part">
            <p className="sgx-pilotb__hint">
              El patrón va solo en el torso, en los colores de tu bot. Todos los bots son de
              metal cepillado.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
              <div className="sgx-pilotb__colorrow">
                <span className="sgx-pilotb__colorlabel">Acabado</span>
                <div
                  className="sgx-pilotb__chips"
                  role="listbox"
                  aria-label="Acabado del patrón"
                >
                  {PILOT_INK_OPTIONS.map((inkOpt) => (
                    <button
                      key={inkOpt.id}
                      type="button"
                      role="option"
                      aria-selected={config.ink === inkOpt.id}
                      className={config.ink === inkOpt.id ? 'is-on' : ''}
                      onClick={() => commitChange({ ...config, ink: inkOpt.id })}
                    >
                      {inkOpt.es}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sgx-pilotb__colorrow">
                <span className="sgx-pilotb__colorlabel">Tamaño del patrón</span>
                <div
                  className="sgx-pilotb__chips"
                  role="listbox"
                  aria-label="Tamaño del patrón"
                >
                  {PILOT_TILE_OPTIONS.map((tileOpt, idx) => (
                    <button
                      key={tileOpt.en}
                      type="button"
                      role="option"
                      aria-selected={config.tile === idx}
                      className={config.tile === idx ? 'is-on' : ''}
                      onClick={() => commitChange({ ...config, tile: idx })}
                    >
                      {tileOpt.es}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <span className="sgx-pilotb__colorlabel">Patrón del torso</span>
            <div
              className="sgx-pilotb__plates sgx-pilotb__plates--tex"
              role="listbox"
              aria-label="Patrón del torso"
            >
              {PILOT_PATTERN_OPTIONS.map((pat) => {
                const isSelected = config.pattern === pat.id;
                return (
                  <button
                    key={pat.id || 'plain'}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={isSelected ? 'is-on' : ''}
                    title={pat.es}
                    onClick={() => commitChange({ ...config, pattern: pat.id })}
                  >
                    {pat.id ? (
                      <span
                        className="sgx-pilotb__etch"
                        style={
                          {
                            background: config.colors.shell,
                            '--ink': getPilotInkColor(config),
                            '--mask': `url(${getEtchTextureUrl(pat.id)})`,
                            '--mask-size': `${Math.round(16 * (pat.per ?? 4))}px`
                          } as React.CSSProperties
                        }
                      />
                    ) : (
                      <span
                        className="sgx-pilotb__plain"
                        style={{ background: config.colors.shell }}
                      />
                    )}
                    <span>{pat.es}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
