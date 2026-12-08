import { useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gift,
  Lock,
  ShieldCheck,
  Sparkles,
  Ticket
} from 'lucide-react';
import {
  PILLAR_ORDER,
  REACTOR_MISSIONS,
  REACTOR_REWARDS,
  SGX_PILLARS,
  SUMMIT_DEADLINES,
  SUMMIT_EVENT_INFO
} from '../data/sgxCatalog';
import type {
  AppTab,
  HuntRelic,
  ReactorReward,
  RedeemedVoucher
} from '../types/sgx';
import { BrandImage } from './BrandImage';

interface ReactorViewProps {
  relics: HuntRelic[];
  unlockedIds: Set<string>;
  completedMissions: Set<string>;
  totalXp: number;
  spentXp: number;
  availableXp: number;
  vouchers: RedeemedVoucher[];
  onNavigateTab: (tab: AppTab) => void;
  onRedeemReward: (reward: ReactorReward) => void;
}

type ReactorSubTab = 'missions' | 'store' | 'schedule';
const MISSIONS_PER_PAGE = 6;

export function ReactorView({
  relics,
  unlockedIds,
  completedMissions,
  totalXp,
  spentXp,
  availableXp,
  vouchers,
  onNavigateTab,
  onRedeemReward
}: ReactorViewProps) {
  const [subTab, setSubTab] = useState<ReactorSubTab>('missions');
  const [scheduleMobilePane, setScheduleMobilePane] = useState<'seals' | 'dates'>('seals');
  const [missionPage, setMissionPage] = useState(0);
  const [selectedVoucherQr, setSelectedVoucherQr] = useState<{
    title: string;
    code: string;
    dataUrl: string;
  } | null>(null);

  const pillarSeals = PILLAR_ORDER.map((key) => {
    const pillarRelics = relics.filter((r) => r.pillar === key);
    const unlockedCount = pillarRelics.filter((r) => unlockedIds.has(r.id)).length;
    return {
      key,
      meta: SGX_PILLARS[key],
      unlocked: unlockedCount,
      total: pillarRelics.length,
      sealed: unlockedCount > 0
    };
  });

  const sealedCount = pillarSeals.filter((p) => p.sealed).length;
  const totalMissionPages = Math.max(1, Math.ceil(REACTOR_MISSIONS.length / MISSIONS_PER_PAGE));
  const safeMissionPage = Math.min(missionPage, totalMissionPages - 1);
  const visibleMissions = REACTOR_MISSIONS.slice(
    safeMissionPage * MISSIONS_PER_PAGE,
    (safeMissionPage + 1) * MISSIONS_PER_PAGE
  );

  const handleShowVoucherQr = async (voucher: RedeemedVoucher) => {
    const reward = REACTOR_REWARDS.find((r) => r.id === voucher.rewardId);
    const url = await QRCode.toDataURL(
      JSON.stringify({
        voucher: voucher.voucherCode,
        reward: reward?.title || voucher.rewardId,
        issuedAt: voucher.redeemedAt
      }),
      { width: 220, margin: 1 }
    );
    setSelectedVoucherQr({
      title: reward?.title || 'Voucher SGX',
      code: voucher.voucherCode,
      dataUrl: url
    });
  };

  return (
    <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* Compact Top Telemetry + Sub-Tabs Bar */}
      <section className="shrink-0 sgx-panel sgx-visor py-2.5 px-3 sm:py-3 sm:px-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 hidden sm:block">
            <p className="sgx-type-telemetry text-[11px]">SGX REACTOR · PROGRESO Y CANJE</p>
            <h1 className="font-['Orbitron'] font-bold text-base sm:text-xl uppercase text-[var(--ink)] truncate">
              Misiones, Sellos y Tienda XP
            </h1>
          </div>

          <div className="w-full sm:w-auto grid grid-cols-3 sm:flex sm:items-center gap-2 sm:gap-4 text-xs font-mono">
            <div className="bg-[var(--surface-elevated)] sm:bg-transparent border border-[var(--line)] sm:border-0 px-2 py-1 sm:p-0 text-center sm:text-left">
              <span className="text-[var(--ink-muted)] block text-[9px] sm:text-[10px] uppercase">
                Disponible
              </span>
              <strong className="text-sm sm:text-lg text-[#FDCC0D] tabular-nums">
                {availableXp} XP
              </strong>
            </div>
            <span className="h-7 w-px bg-[var(--line)] hidden sm:block" aria-hidden="true" />
            <div className="bg-[var(--surface-elevated)] sm:bg-transparent border border-[var(--line)] sm:border-0 px-2 py-1 sm:p-0 text-center sm:text-left">
              <span className="text-[var(--ink-muted)] block text-[9px] sm:text-[10px] uppercase">
                Histórico
              </span>
              <strong className="text-sm sm:text-lg text-[#00DDFF] tabular-nums">
                {totalXp} XP
              </strong>
            </div>
            <span className="h-7 w-px bg-[var(--line)] hidden md:block" aria-hidden="true" />
            <div className="hidden md:block">
              <span className="text-[var(--ink-muted)] block text-[10px] uppercase">Canjeado</span>
              <strong className="text-lg text-[var(--ink)] tabular-nums">{spentXp} XP</strong>
            </div>
            <span className="h-7 w-px bg-[var(--line)] hidden sm:block" aria-hidden="true" />
            <div className="bg-[var(--surface-elevated)] sm:bg-transparent border border-[var(--line)] sm:border-0 px-2 py-1 sm:p-0 text-center sm:text-left">
              <span className="text-[var(--ink-muted)] block text-[9px] sm:text-[10px] uppercase">
                Sellos
              </span>
              <strong className="text-sm sm:text-lg text-[#FDCC0D] tabular-nums">
                {sealedCount}/6
              </strong>
            </div>
          </div>
        </div>

        <div
          className="grid grid-cols-3 sm:flex items-center gap-1.5"
          role="tablist"
          aria-label="Secciones del Reactor"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'missions'}
            onClick={() => setSubTab('missions')}
            className={`min-h-[36px] px-2 sm:px-3 text-[11px] sm:text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer whitespace-nowrap truncate ${
              subTab === 'missions'
                ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <span className="sm:hidden">Misiones</span>
            <span className="hidden sm:inline">
              01. Misiones ({completedMissions.size}/{REACTOR_MISSIONS.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'store'}
            onClick={() => setSubTab('store')}
            className={`min-h-[36px] px-2 sm:px-3 text-[11px] sm:text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer whitespace-nowrap truncate ${
              subTab === 'store'
                ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <span className="sm:hidden">Tienda XP</span>
            <span className="hidden sm:inline">02. Tienda XP ({REACTOR_REWARDS.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'schedule'}
            onClick={() => setSubTab('schedule')}
            className={`min-h-[36px] px-2 sm:px-3 text-[11px] sm:text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer whitespace-nowrap truncate ${
              subTab === 'schedule'
                ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <span className="sm:hidden">Sellos</span>
            <span className="hidden sm:inline">03. Sellos y Fechas</span>
          </button>
        </div>
      </section>

      {/* Main Pane (Desktop locked grid · Mobile touch-scrollable interior) */}
      <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 overflow-hidden">
        {subTab === 'missions' && (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden overscroll-contain">
              <div className="md:h-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 md:content-stretch pb-1 md:pb-0">
                {visibleMissions.map((mission) => {
                  const done = completedMissions.has(mission.id);
                  const pMeta = SGX_PILLARS[mission.pillar];
                  const isHiddenSecret = mission.secret && !done;

                  return (
                    <article
                      key={mission.id}
                      className="sgx-panel flex flex-col justify-between gap-2 min-h-0"
                      style={{ '--pillar': done ? '#00DDFF' : pMeta.color } as React.CSSProperties}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span style={{ color: pMeta.textColor }} className="truncate">
                            {pMeta.label} · +{mission.xp} XP
                          </span>
                          <span
                            className={
                              done ? 'text-[#FDCC0D] shrink-0' : 'text-[var(--ink-muted)] shrink-0'
                            }
                          >
                            {done ? 'COMPLETADA' : mission.secret ? 'SECRETA' : 'ACTIVA'}
                          </span>
                        </div>
                        <h3 className="font-['Orbitron'] text-xs sm:text-sm font-bold uppercase text-[var(--ink)] truncate">
                          {isHiddenSecret ? '??? · Señal Oculta' : mission.title}
                        </h3>
                        <p className="text-xs text-[var(--ink-muted)] line-clamp-2 leading-relaxed">
                          {mission.hint}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[var(--line)] flex items-center justify-end">
                        {done ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#00DDFF]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>+{mission.xp} XP acreditados</span>
                          </span>
                        ) : (
                          mission.targetTab && (
                            <button
                              type="button"
                              onClick={() => onNavigateTab(mission.targetTab!)}
                              className="sgx-btn sgx-btn--subtle sgx-btn--sm"
                            >
                              <span>Ir a misión</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Clean Pagination Bar */}
            <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 border border-[var(--line)] bg-[var(--panel-solid)] text-xs font-mono">
              <span className="text-[var(--ink-muted)] truncate">
                {safeMissionPage * MISSIONS_PER_PAGE + 1}–
                {Math.min((safeMissionPage + 1) * MISSIONS_PER_PAGE, REACTOR_MISSIONS.length)} de{' '}
                {REACTOR_MISSIONS.length} misiones
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={safeMissionPage === 0}
                  onClick={() => setMissionPage((p) => Math.max(0, p - 1))}
                  className="min-h-[34px] px-2.5 border border-[var(--panel-line)] text-[var(--ink)] disabled:opacity-35 hover:border-[#FDCC0D] cursor-pointer inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>
                <span className="text-[#FDCC0D] tabular-nums">
                  {safeMissionPage + 1}/{totalMissionPages}
                </span>
                <button
                  type="button"
                  disabled={safeMissionPage >= totalMissionPages - 1}
                  onClick={() => setMissionPage((p) => Math.min(totalMissionPages - 1, p + 1))}
                  className="min-h-[34px] px-2.5 border border-[var(--panel-line)] text-[var(--ink)] disabled:opacity-35 hover:border-[#FDCC0D] cursor-pointer inline-flex items-center gap-1"
                >
                  <span className="hidden sm:inline">Siguiente</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}

        {subTab === 'store' && (
          <div className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden overscroll-contain">
            <div className="md:h-full grid grid-cols-1 md:grid-cols-2 gap-2.5 md:content-stretch pb-1 md:pb-0">
              {REACTOR_REWARDS.map((reward) => {
                const pMeta = SGX_PILLARS[reward.pillar];
                const existingVoucher = vouchers.find((v) => v.rewardId === reward.id);
                const canAfford = availableXp >= reward.costXp;

                return (
                  <article
                    key={reward.id}
                    className="sgx-panel flex flex-col justify-between gap-2.5"
                    style={{ '--pillar': pMeta.color } as React.CSSProperties}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-xs truncate" style={{ color: pMeta.textColor }}>
                            {pMeta.label} · {reward.stockLabel}
                          </p>
                          <h3 className="sgx-type-title-sm text-[var(--ink)] mt-0.5 text-sm sm:text-base">
                            {reward.title}
                          </h3>
                        </div>
                        <span className="font-mono text-sm sm:text-base font-bold text-[#FDCC0D] shrink-0 tabular-nums">
                          {reward.costXp} XP
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                        {reward.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[var(--line)]">
                      {existingVoucher ? (
                        <button
                          type="button"
                          onClick={() => void handleShowVoucherQr(existingVoucher)}
                          className="sgx-btn sgx-btn--primary sgx-btn--sm w-full"
                        >
                          <Ticket className="w-4 h-4" />
                          <span>Ver Voucher ({existingVoucher.voucherCode})</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onRedeemReward(reward)}
                          className="sgx-btn sgx-btn--sm w-full"
                        >
                          {canAfford ? (
                            <>
                              <Gift className="w-4 h-4" />
                              <span>Canjear por {reward.costXp} XP</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-4 h-4" />
                              <span>Faltan {reward.costXp - availableXp} XP</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {subTab === 'schedule' && (
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            {/* Mobile Switcher for Seals vs Official Dates */}
            <div className="lg:hidden shrink-0 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setScheduleMobilePane('seals')}
                className={`min-h-[34px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer ${
                  scheduleMobilePane === 'seals'
                    ? 'bg-[#00DDFF]/18 text-[#00DDFF] border-[#00DDFF] font-bold'
                    : 'bg-[var(--panel-solid)] border-[var(--panel-line)] text-[var(--ink-muted)]'
                }`}
              >
                Sellos ({sealedCount}/6)
              </button>
              <button
                type="button"
                onClick={() => setScheduleMobilePane('dates')}
                className={`min-h-[34px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer ${
                  scheduleMobilePane === 'dates'
                    ? 'bg-[#00DDFF]/18 text-[#00DDFF] border-[#00DDFF] font-bold'
                    : 'bg-[var(--panel-solid)] border-[var(--panel-line)] text-[var(--ink-muted)]'
                }`}
              >
                Calendario Summit
              </button>
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-stretch overflow-hidden">
              {/* 6 Pillar Seals */}
              <section
                className={`${
                  scheduleMobilePane === 'seals' ? 'flex' : 'hidden lg:flex'
                } lg:col-span-6 sgx-panel flex-col justify-between gap-2.5 min-h-0 overflow-y-auto lg:overflow-hidden`}
              >
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-2 shrink-0">
                  <h2 className="sgx-type-hud text-[var(--ink)]">Sellos de los 6 Pilares SGX</h2>
                  <span className="sgx-type-telemetry text-xs">{sealedCount}/6 SELLADOS</span>
                </div>
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-2 content-center">
                  {pillarSeals.map(({ key, meta, unlocked, total, sealed }) => (
                    <div
                      key={key}
                      className="border p-2.5 flex flex-col items-center justify-center text-center gap-1"
                      style={{
                        borderColor: sealed ? meta.color : 'var(--panel-line)',
                        backgroundColor: sealed ? 'rgba(0, 221, 255, 0.06)' : 'transparent'
                      }}
                    >
                      <BrandImage
                        src={meta.iconUrl}
                        alt={meta.label}
                        className="w-9 h-9 object-contain"
                        fallbackColor={meta.color}
                      />
                      <p
                        className="font-['Chakra_Petch'] text-xs font-bold uppercase truncate"
                        style={{ color: meta.textColor }}
                      >
                        {meta.label.replace('SGX.', '')}
                      </p>
                      <p className="font-mono text-[11px] text-[#00DDFF]">
                        {unlocked}/{total} {sealed ? '✓' : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Official Summit 2026/2027 Deadlines */}
              <section
                className={`${
                  scheduleMobilePane === 'dates' ? 'flex' : 'hidden lg:flex'
                } lg:col-span-6 sgx-panel flex-col justify-between gap-2.5 min-h-0 overflow-y-auto lg:overflow-hidden`}
              >
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-2 shrink-0">
                  <span className="sgx-type-hud text-xs text-[#FDCC0D] truncate">
                    Calendario · {SUMMIT_EVENT_INFO.title}
                  </span>
                  <ShieldCheck className="w-4 h-4 text-[#00DDFF] shrink-0" />
                </div>

                <div className="space-y-1 text-xs shrink-0">
                  <p className="text-[var(--ink)] font-medium">{SUMMIT_EVENT_INFO.days12}</p>
                  <p className="text-[var(--ink-muted)]">{SUMMIT_EVENT_INFO.day3}</p>
                </div>

                <div className="flex-1 flex flex-col justify-center divide-y divide-[var(--line)] border-t border-[var(--line)]">
                  {SUMMIT_DEADLINES.map((d) => (
                    <div key={d.label} className="py-2 flex items-center justify-between text-xs gap-2">
                      <span className="text-[var(--ink-muted)]">{d.label}</span>
                      <span className="font-mono text-[var(--ink)] shrink-0">{d.date}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>

      {/* Voucher QR Modal */}
      {selectedVoucherQr && (
        <div
          className="fixed inset-0 z-50 bg-[#05080F]/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="sgx-panel sgx-visor max-w-sm w-full text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-[#FDCC0D]">
              <Sparkles className="w-5 h-5" />
              <span className="sgx-type-hud">Voucher Oficial del Reactor</span>
            </div>
            <h3 className="sgx-type-title-sm text-[var(--ink)]">{selectedVoucherQr.title}</h3>
            <div className="bg-white p-4 inline-block mx-auto">
              <img
                src={selectedVoucherQr.dataUrl}
                alt={`QR Voucher ${selectedVoucherQr.code}`}
                className="w-44 h-44 mx-auto"
              />
              <p className="font-mono font-bold text-sm text-[#050505] mt-2">
                {selectedVoucherQr.code}
              </p>
            </div>
            <p className="text-xs text-[var(--ink-muted)]">
              Presenta este código QR ante el staff de Spatialgineers el Día 3 presencial o en Tu
              Estudio.
            </p>
            <button
              type="button"
              onClick={() => setSelectedVoucherQr(null)}
              className="sgx-btn sgx-btn--primary w-full"
            >
              <Award className="w-4 h-4" />
              <span>Cerrar Voucher</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
