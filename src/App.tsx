import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Flame,
  HelpCircle,
  KeyRound,
  Lock,
  Orbit,
  QrCode,
  Radio,
  Shield,
  Sparkles,
  Terminal,
  UserCheck,
  Zap
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { AdminStudioView } from './components/AdminStudioView';
import { ArStageModal } from './components/ArStageModal';
import { BgEnergyGrid } from './components/BgEnergyGrid';
import { BrandImage } from './components/BrandImage';
import { CreatorPassView } from './components/CreatorPassView';
import { EnergyCellChip } from './components/EnergyCellChip';
import { extractSgxCode, QrScannerModal } from './components/QrScannerModal';
import { ReactorView } from './components/ReactorView';
import { SgxCommandTerminal } from './components/SgxCommandTerminal';
import { parseIncomingPassUrl } from './components/SgxHoloStudio';
import { SgxOrbitalCore3D } from './components/SgxOrbitalCore3D';
import { TacticalRadar } from './components/TacticalRadar';
import { XpSparksOverlay } from './components/XpSparksOverlay';
import {
  ENERGY_CELLS,
  ENGINEERING_CODES,
  OFFICIAL_HUNT_RELICS,
  PILLAR_ORDER,
  REACTOR_MISSIONS,
  REACTOR_REWARDS,
  SGX_BRAND_ASSETS,
  SGX_PILLARS,
  SUMMIT_EVENT_INFO
} from './data/sgxCatalog';
import {
  initMobileFriendlyAuth,
  loadLocalState,
  persistUnlockToCloud,
  saveLocalState,
  subscribePublicAssets,
  subscribeUserUnlocks,
  type LocalHuntState
} from './lib/firebase';
import { HIGHBOT_SHOP_ITEMS } from './lib/pilotAvatar';
import { playSgxSound, triggerXpSparks } from './lib/sgxAudio';
import type {
  AppTab,
  CreatorProfile,
  HuntRelic,
  PillarKey,
  ReactorReward
} from './types/sgx';

export function App() {
  const [localState, setLocalState] = useState<LocalHuntState>(() => loadLocalState());
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [cloudAssets, setCloudAssets] = useState<HuntRelic[]>([]);
  const [cloudUnlocks, setCloudUnlocks] = useState<{ assetId: string; unlockedAt: number }[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('core');
  const [pillarFilter, setPillarFilter] = useState<PillarKey | 'all'>('all');
  const [vaultPage, setVaultPage] = useState(0);
  const [radarPage, setRadarPage] = useState(0);
  const [radarMobilePane, setRadarMobilePane] = useState<'radar' | 'clues'>('radar');
  const [coreActivePillar, setCoreActivePillar] = useState<PillarKey>('showcase');
  const [selectedRadarId, setSelectedRadarId] = useState<string | null>(
    OFFICIAL_HUNT_RELICS[1].id
  );
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.location.hash === '#admin' : false
  );

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerInitialCode, setScannerInitialCode] = useState('');
  const [activeArRelic, setActiveArRelic] = useState<HuntRelic | null>(null);
  const [unlockToast, setUnlockToast] = useState<string | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);

  // Energy Bar & 12-second Overdrive state (2x XP on Energy Cells)
  const [energy, setEnergy] = useState<number>(28);
  const [overdriveEndsAt, setOverdriveEndsAt] = useState<number>(0);
  const [overdriveRemainingSec, setOverdriveRemainingSec] = useState<number>(0);
  const overdriveActive = overdriveRemainingSec > 0;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', localState.theme);
  }, [localState.theme]);

  useEffect(() => {
    saveLocalState(localState);
  }, [localState]);

  useEffect(() => {
    const handleHash = () => {
      setIsAdminRoute(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  useEffect(() => {
    const unsubAssets = subscribePublicAssets(
      (assets) => setCloudAssets(assets),
      () => {
        // Offline fallback keeps official 12 relics active
      }
    );

    let unsubAuth: (() => void) | undefined;
    void initMobileFriendlyAuth((user) => {
      setCurrentUser(user);
    }).then((unsub) => {
      unsubAuth = unsub;
    });

    return () => {
      unsubAssets();
      if (unsubAuth) unsubAuth();
    };
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = subscribeUserUnlocks(currentUser.uid, (records) => {
      setCloudUnlocks(records);
    });
    return () => unsub();
  }, [currentUser]);

  // Merge official 12 relics + custom Firestore relics
  const allRelics = useMemo(() => {
    const map = new Map<string, HuntRelic>();
    for (const r of OFFICIAL_HUNT_RELICS) {
      map.set(r.id.toUpperCase(), r);
    }
    for (const c of cloudAssets) {
      map.set(c.id.toUpperCase(), c);
    }
    return Array.from(map.values());
  }, [cloudAssets]);

  const unlockedMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const u of localState.unlocked) {
      map.set(u.assetId.toUpperCase(), u.unlockedAt);
    }
    for (const c of cloudUnlocks) {
      const key = c.assetId.toUpperCase();
      if (!map.has(key)) {
        map.set(key, c.unlockedAt);
      }
    }
    return map;
  }, [localState.unlocked, cloudUnlocks]);

  const unlockedIds = useMemo(() => new Set(unlockedMap.keys()), [unlockedMap]);

  const unlockedRelics = useMemo(
    () => allRelics.filter((r) => unlockedIds.has(r.id.toUpperCase())),
    [allRelics, unlockedIds]
  );

  const filteredUnlockedRelics = useMemo(() => {
    if (pillarFilter === 'all') return unlockedRelics;
    return unlockedRelics.filter((r) => r.pillar === pillarFilter);
  }, [unlockedRelics, pillarFilter]);

  const filteredAllRelics = useMemo(() => {
    if (pillarFilter === 'all') return allRelics;
    return allRelics.filter((r) => r.pillar === pillarFilter);
  }, [allRelics, pillarFilter]);

  const activeNetworkPillars = useMemo(() => {
    const set = new Set<PillarKey>([localState.profile.affinity]);
    for (const c of localState.contacts) {
      if (c.pillar && PILLAR_ORDER.includes(c.pillar)) {
        set.add(c.pillar);
      }
    }
    return set;
  }, [localState.profile.affinity, localState.contacts]);

  const completedMissionSet = useMemo(() => {
    const set = new Set(localState.completedMissions);
    if (unlockedIds.has('SGX001')) set.add('mission_starter');
    if (localState.guildEggFound) set.add('mission_guild_orbiter');
    if (localState.collectedCells.length >= ENERGY_CELLS.length) set.add('mission_energy_cells');
    if (localState.overdriveCount > 0) set.add('mission_overdrive');
    if (activeNetworkPillars.size >= 6) set.add('mission_constellation');
    return set;
  }, [
    localState.completedMissions,
    unlockedIds,
    localState.guildEggFound,
    localState.collectedCells.length,
    localState.overdriveCount,
    activeNetworkPillars.size
  ]);

  const completeMission = useCallback(
    (missionId: string) => {
      setLocalState((prev) => {
        if (prev.completedMissions.includes(missionId)) return prev;
        return {
          ...prev,
          completedMissions: [...prev.completedMissions, missionId]
        };
      });
    },
    []
  );

  const relicsXp = useMemo(
    () => unlockedRelics.reduce((sum, relic) => sum + relic.xp, 0),
    [unlockedRelics]
  );

  const missionsXp = useMemo(
    () =>
      REACTOR_MISSIONS.filter((m) => completedMissionSet.has(m.id)).reduce(
        (sum, m) => sum + m.xp,
        0
      ),
    [completedMissionSet]
  );

  const guildEggBonusXp = localState.guildEggFound ? 50 : 0;
  const contactsXp = localState.contacts.length * 50;
  const cellsXp =
    localState.cellBonusXp > 0
      ? localState.cellBonusXp
      : localState.collectedCells.length * 40;
  const codesXp = useMemo(
    () =>
      ENGINEERING_CODES.filter((c) => localState.redeemedCodes.includes(c.code)).reduce(
        (sum, c) => sum + c.xp,
        0
      ),
    [localState.redeemedCodes]
  );
  const totalXp = relicsXp + missionsXp + guildEggBonusXp + contactsXp + cellsXp + codesXp;

  const spentXp = useMemo(
    () =>
      localState.vouchers.reduce((sum, v) => {
        const reward = REACTOR_REWARDS.find((r) => r.id === v.rewardId);
        return sum + (reward?.costXp || 0);
      }, 0) + (localState.spentShopXp || 0),
    [localState.vouchers, localState.spentShopXp]
  );

  const availableXp = Math.max(0, totalXp - spentXp);

  const completionPct = allRelics.length
    ? Math.round((unlockedRelics.length / allRelics.length) * 100)
    : 0;

  const hasStarterUnlocked = unlockedIds.has('SGX001');

  const showToast = useCallback((msg: string) => {
    setUnlockToast(msg);
    setTimeout(() => setUnlockToast(null), 5000);
  }, []);

  // Countdown tick for 12s Overdrive
  useEffect(() => {
    if (!overdriveEndsAt) {
      setOverdriveRemainingSec(0);
      return;
    }
    const updateTick = () => {
      const rem = Math.max(0, Math.ceil((overdriveEndsAt - Date.now()) / 1000));
      setOverdriveRemainingSec(rem);
      if (rem <= 0) {
        setOverdriveEndsAt(0);
        setEnergy(24);
      }
    };
    updateTick();
    const id = window.setInterval(updateTick, 250);
    return () => window.clearInterval(id);
  }, [overdriveEndsAt]);

  const triggerOverdrive = useCallback(() => {
    const endsAt = Date.now() + 12000;
    setOverdriveEndsAt(endsAt);
    setOverdriveRemainingSec(12);
    setEnergy(100);
    setLocalState((prev) => ({
      ...prev,
      overdriveCount: (prev.overdriveCount || 0) + 1,
      completedMissions: prev.completedMissions.includes('mission_overdrive')
        ? prev.completedMissions
        : [...prev.completedMissions, 'mission_overdrive']
    }));
    playSgxSound('guild', localState.soundMuted);
    triggerXpSparks(undefined, undefined, '#FDCC0D');
    window.dispatchEvent(new CustomEvent('sgx:pulse', { detail: { color: '#FDCC0D' } }));
    showToast('OVERDRIVE ACTIVADO (12s) · Las Celdas de Energía otorgan 2× XP.');
  }, [localState.soundMuted, showToast]);

  const chargeEnergy = useCallback(
    (delta: number) => {
      if (overdriveEndsAt > Date.now()) return;
      setEnergy((prev) => {
        const next = Math.min(100, prev + delta);
        if (next >= 100) {
          window.setTimeout(() => triggerOverdrive(), 0);
          return 100;
        }
        return next;
      });
    },
    [overdriveEndsAt, triggerOverdrive]
  );

  const triggerSgxPulse = useCallback(() => {
    playSgxSound('ping', localState.soundMuted);
    const pulseColor = overdriveActive ? '#FDCC0D' : '#00DDFF';
    window.dispatchEvent(new CustomEvent('sgx:pulse', { detail: { color: pulseColor } }));
    triggerXpSparks(undefined, undefined, pulseColor);
    chargeEnergy(15);
  }, [localState.soundMuted, overdriveActive, chargeEnergy]);

  const handleCollectEnergyCell = useCallback(
    (cellId: string, x: number, y: number) => {
      const def = ENERGY_CELLS.find((c) => c.id === cellId);
      if (!def) return;
      if (localState.collectedCells.includes(cellId)) return;
      const earned = overdriveActive ? def.xp * 2 : def.xp;
      const nextCount = localState.collectedCells.length + 1;
      setLocalState((prev) => {
        if (prev.collectedCells.includes(cellId)) return prev;
        const nextCells = [...prev.collectedCells, cellId];
        const nextMissions =
          nextCells.length >= ENERGY_CELLS.length &&
          !prev.completedMissions.includes('mission_energy_cells')
            ? [...prev.completedMissions, 'mission_energy_cells']
            : prev.completedMissions;
        return {
          ...prev,
          collectedCells: nextCells,
          cellBonusXp: (prev.cellBonusXp || 0) + earned,
          completedMissions: nextMissions
        };
      });
      playSgxSound('unlock', localState.soundMuted);
      triggerXpSparks(x, y, overdriveActive ? '#FDCC0D' : '#00DDFF');
      chargeEnergy(24);
      showToast(
        `${def.label} capturada (+${earned} XP${overdriveActive ? ' · Overdrive 2×' : ''}) · ${nextCount}/${ENERGY_CELLS.length}`
      );
    },
    [localState.collectedCells, localState.soundMuted, overdriveActive, chargeEnergy, showToast]
  );

  const handleRedeemEngineeringCode = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const code = rawCode.trim().toUpperCase();
      completeMission('mission_terminal');
      const found = ENGINEERING_CODES.find((c) => c.code === code);
      if (!found) {
        playSgxSound('error', localState.soundMuted);
        return {
          ok: false,
          message: `Código "${code}" no reconocido. Prueba HIGHBOT, SPATIAL, GUILD u OVERDRIVE.`
        };
      }
      if (localState.redeemedCodes.includes(found.code)) {
        playSgxSound('ping', localState.soundMuted);
        if (found.code === 'OVERDRIVE') {
          triggerOverdrive();
        }
        return {
          ok: true,
          message: `${found.title} ya estaba validado · ${found.response}`
        };
      }
      setLocalState((prev) => ({
        ...prev,
        redeemedCodes: prev.redeemedCodes.includes(found.code)
          ? prev.redeemedCodes
          : [...prev.redeemedCodes, found.code],
        completedMissions: prev.completedMissions.includes('mission_terminal')
          ? prev.completedMissions
          : [...prev.completedMissions, 'mission_terminal']
      }));
      playSgxSound('unlock', localState.soundMuted);
      triggerXpSparks(undefined, undefined, '#FDCC0D');
      if (found.code === 'OVERDRIVE') {
        triggerOverdrive();
      } else {
        chargeEnergy(25);
      }
      showToast(`Código ${found.code} validado (+${found.xp} XP) · ${found.title}`);
      return { ok: true, message: `${found.response} (+${found.xp} XP)` };
    },
    [
      completeMission,
      localState.redeemedCodes,
      localState.soundMuted,
      chargeEnergy,
      triggerOverdrive,
      showToast
    ]
  );

  // Global keyboard shortcuts: Ctrl+K / / -> Terminal, P -> SGX Pulse
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTerminalOpen((prev) => {
          const next = !prev;
          if (next) completeMission('mission_terminal');
          return next;
        });
        return;
      }

      if (isTyping || isAdminRoute || scannerOpen || activeArRelic) return;

      if (e.key === '/' && !terminalOpen) {
        e.preventDefault();
        completeMission('mission_terminal');
        setTerminalOpen(true);
      } else if ((e.key === 'p' || e.key === 'P') && !terminalOpen) {
        e.preventDefault();
        triggerSgxPulse();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAdminRoute, scannerOpen, activeArRelic, terminalOpen, completeMission, triggerSgxPulse]);

  const unlockRelicByCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; error?: string }> => {
      // Check if rawCode is a Creator Pass QR (?pase=<base64url>)
      const parsedContact = parseIncomingPassUrl(rawCode);
      if (parsedContact) {
        const lowerPillar = parsedContact.pillar?.toLowerCase() as PillarKey | undefined;
        const contact = {
          code: parsedContact.code,
          name: parsedContact.name,
          callsign: parsedContact.callsign,
          pillar: lowerPillar && PILLAR_ORDER.includes(lowerPillar) ? lowerPillar : 'showcase',
          roleTitle: parsedContact.roleTitle,
          organization: parsedContact.organization,
          addedAt: Date.now()
        };
        setLocalState((prev) => {
          const exists = prev.contacts.some((c) => c.code === contact.code);
          if (exists) return prev;
          return {
            ...prev,
            contacts: [contact, ...prev.contacts]
          };
        });
        playSgxSound('unlock', localState.soundMuted);
        triggerXpSparks(undefined, undefined, '#00DDFF');
        showToast(`Pase SGX conectado: ${contact.name} (+50 XP en tu Rolodex)`);
        setScannerOpen(false);
        setScannerInitialCode('');
        setActiveTab('pass');
        return { ok: true };
      }

      const normalized = extractSgxCode(rawCode);
      if (!normalized) {
        playSgxSound('error', localState.soundMuted);
        return { ok: false, error: 'Ingresa un código alfanumérico válido.' };
      }

      const found = allRelics.find((r) => r.id.toUpperCase() === normalized);
      if (!found) {
        playSgxSound('error', localState.soundMuted);
        return {
          ok: false,
          error: `Código "${normalized}" no encontrado. Verifica el marcador QR.`
        };
      }

      const alreadyUnlocked = unlockedIds.has(found.id.toUpperCase());

      if (!alreadyUnlocked) {
        const now = Date.now();
        setLocalState((prev) => {
          const nextMissions = prev.completedMissions.includes('mission_starter')
            ? prev.completedMissions
            : [...prev.completedMissions, 'mission_starter'];
          if (prev.unlocked.some((u) => u.assetId.toUpperCase() === found.id.toUpperCase())) {
            return prev;
          }
          return {
            ...prev,
            completedMissions: nextMissions,
            unlocked: [...prev.unlocked, { assetId: found.id.toUpperCase(), unlockedAt: now }]
          };
        });

        if (currentUser) {
          void persistUnlockToCloud(currentUser.uid, found.id.toUpperCase()).catch(() => {
            // Local-first state already saved
          });
        }

        playSgxSound('unlock', localState.soundMuted);
        triggerXpSparks(undefined, undefined, SGX_PILLARS[found.pillar].color);
        chargeEnergy(28);
        showToast(`Reliquia desbloqueada: ${found.title} (+${found.xp} XP)`);
      }

      setScannerOpen(false);
      setScannerInitialCode('');
      completeMission('mission_ar_inspect');
      setActiveArRelic(found);
      return { ok: true };
    },
    [allRelics, unlockedIds, currentUser, localState.soundMuted, showToast, completeMission, chargeEnergy]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paseParam = params.get('pase');
    if (paseParam && window.location.hash !== '#admin') {
      const parsedContact = parseIncomingPassUrl(window.location.href);
      if (parsedContact) {
        const lowerPillar = parsedContact.pillar?.toLowerCase() as PillarKey | undefined;
        const contact = {
          code: parsedContact.code,
          name: parsedContact.name,
          callsign: parsedContact.callsign,
          pillar: lowerPillar && PILLAR_ORDER.includes(lowerPillar) ? lowerPillar : 'showcase',
          roleTitle: parsedContact.roleTitle,
          organization: parsedContact.organization,
          addedAt: Date.now()
        };
        setLocalState((prev) => {
          if (prev.contacts.some((c) => c.code === contact.code)) return prev;
          return { ...prev, contacts: [contact, ...prev.contacts] };
        });
        setActiveTab('pass');
        showToast(`Pase SGX conectado: ${contact.name} (+50 XP en tu Rolodex)`);
      }
      return;
    }
    const codeParam = params.get('code');
    if (codeParam && window.location.hash !== '#admin') {
      setScannerInitialCode(codeParam.toUpperCase());
      setScannerOpen(true);
    }
  }, [showToast]);

  const handleTriggerGuildEgg = useCallback(
    (x: number, y: number) => {
      triggerXpSparks(x, y, '#FDCC0D');
      if (!localState.guildEggFound) {
        playSgxSound('guild', localState.soundMuted);
        setLocalState((prev) => ({
          ...prev,
          guildEggFound: true,
          completedMissions: prev.completedMissions.includes('mission_guild_orbiter')
            ? prev.completedMissions
            : [...prev.completedMissions, 'mission_guild_orbiter']
        }));
        showToast('Satélite SGX Guild descubierto en órbita alta (+50 XP + Misión Secreta)');
      } else {
        playSgxSound('ping', localState.soundMuted);
        showToast('Satélite SGX Guild en órbita activa · Usa el código GLD009 para su reliquia 3D.');
      }
    },
    [localState.guildEggFound, localState.soundMuted, showToast]
  );

  const handleRedeemReward = (reward: ReactorReward) => {
    if (availableXp < reward.costXp) return;
    const code = `VCH-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    setLocalState((prev) => ({
      ...prev,
      vouchers: [
        ...prev.vouchers,
        { rewardId: reward.id, voucherCode: code, redeemedAt: Date.now() }
      ]
    }));
    playSgxSound('voucher', localState.soundMuted);
    triggerXpSparks(undefined, undefined, '#00DDFF');
    showToast(`Voucher canjeado: ${reward.title} (${code})`);
  };

  const revealHint = (id: string) => {
    playSgxSound('ping', localState.soundMuted);
    completeMission('mission_radar_ping');
    setLocalState((prev) => {
      if (prev.revealedHints.includes(id)) return prev;
      return { ...prev, revealedHints: [...prev.revealedHints, id] };
    });
  };

  const handleUpdateProfile = (next: CreatorProfile, isHighbotEdit = false) => {
    playSgxSound('tap', localState.soundMuted);
    if (isHighbotEdit) {
      completeMission('mission_highbot_custom');
    }
    setLocalState((prev) => ({ ...prev, profile: next }));
  };

  const handleUnlockUpgrade = useCallback(
    (itemOrId: import('./lib/pilotAvatar').HighbotShopItem | string): boolean => {
      const itemId = typeof itemOrId === 'string' ? itemOrId : itemOrId.id;
      const item = HIGHBOT_SHOP_ITEMS.find((i) => i.id === itemId);
      if (!item) return false;
      if (localState.profile.ownedUpgrades.includes(itemId)) return true;
      if (availableXp < item.price) {
        playSgxSound('error', localState.soundMuted);
        showToast(`Necesitas ${item.price} XP disponibles para desbloquear esta mejora (${item.id.toUpperCase()}).`);
        return false;
      }
      setLocalState((prev) => ({
        ...prev,
        spentShopXp: (prev.spentShopXp || 0) + item.price,
        profile: {
          ...prev.profile,
          ownedUpgrades: [...prev.profile.ownedUpgrades, itemId]
        }
      }));
      playSgxSound('unlock', localState.soundMuted);
      triggerXpSparks(undefined, undefined, '#FDCC0D');
      completeMission('mission_highbot_custom');
      showToast(`Mejora Highbot desbloqueada (${item.id.toUpperCase()} · -${item.price} XP)`);
      return true;
    },
    [availableXp, localState.profile.ownedUpgrades, localState.soundMuted, showToast, completeMission]
  );

  const selectedRadarRelic =
    allRelics.find((r) => r.id === selectedRadarId) || allRelics[0] || null;

  const VAULT_PER_PAGE = 6;
  const totalVaultPages = Math.max(1, Math.ceil(filteredUnlockedRelics.length / VAULT_PER_PAGE));
  const safeVaultPage = Math.min(vaultPage, totalVaultPages - 1);
  const visibleVaultRelics = filteredUnlockedRelics.slice(
    safeVaultPage * VAULT_PER_PAGE,
    (safeVaultPage + 1) * VAULT_PER_PAGE
  );

  const RADAR_PER_PAGE = 4;
  const totalRadarPages = Math.max(1, Math.ceil(filteredAllRelics.length / RADAR_PER_PAGE));
  const safeRadarPage = Math.min(radarPage, totalRadarPages - 1);
  const visibleRadarRelics = filteredAllRelics.slice(
    safeRadarPage * RADAR_PER_PAGE,
    (safeRadarPage + 1) * RADAR_PER_PAGE
  );

  const handleSetPillarFilter = (next: PillarKey | 'all') => {
    setPillarFilter(next);
    setVaultPage(0);
    setRadarPage(0);
  };

  return (
    <div className={`sgx-stage flex flex-col${overdriveActive ? ' sgx-overdrive' : ''}`}>
      <BgEnergyGrid liteMode={localState.liteMode} />
      <XpSparksOverlay liteMode={localState.liteMode} />

      {/* ==========================================
          TOP BAR CONTRACT (3 ZONES: Brand — 5 Nav Links — 1 Primary Action)
         ========================================== */}
      <header className="shrink-0 z-30 border-b border-[var(--panel-line)] bg-[var(--panel-solid)] relative">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-12 md:h-13 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Single brand wordmark */}
          <button
            type="button"
            onClick={() => {
              if (isAdminRoute) window.location.hash = '';
              setActiveTab('core');
            }}
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src={SGX_BRAND_ASSETS.gearSvg}
              alt=""
              className="w-6 h-6 object-contain"
              aria-hidden="true"
            />
            <span className="font-['Orbitron'] font-bold text-sm sm:text-base tracking-wider text-[var(--ink)]">
              SGX <span className="text-[#FDCC0D]">AR</span>
            </span>
          </button>

          {/* Zone 2: Clean single-line typography nav links (Desktop) */}
          {!isAdminRoute && (
            <nav
              aria-label="Navegación principal"
              className="hidden md:flex items-center gap-6"
            >
              {[
                { id: 'core' as AppTab, label: 'Núcleo 3D' },
                { id: 'vault' as AppTab, label: 'Bóveda' },
                { id: 'radar' as AppTab, label: 'Radar' },
                { id: 'reactor' as AppTab, label: 'Reactor' },
                { id: 'pass' as AppTab, label: 'Mi Pase' }
              ].map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playSgxSound('tap', localState.soundMuted);
                      setActiveTab(item.id);
                    }}
                    className={`h-13 px-1 font-['Chakra_Petch'] text-sm font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#FDCC0D] text-[#FDCC0D]'
                        : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Single Primary Action (+ compact mobile XP/Terminal telemetry) */}
          <div className="flex items-center gap-2 shrink-0">
            {!isAdminRoute && (
              <button
                type="button"
                onClick={() => {
                  completeMission('mission_terminal');
                  setTerminalOpen(true);
                }}
                className="md:hidden min-h-[36px] px-2 border border-[var(--panel-line)] bg-[var(--surface-elevated)] font-mono text-[11px] text-[#00DDFF] inline-flex items-center gap-1.5 cursor-pointer"
                aria-label="Abrir Terminal SGX y telemetría"
              >
                <Terminal className="w-3.5 h-3.5 text-[#FDCC0D]" />
                <span className="tabular-nums">{totalXp} XP</span>
              </button>
            )}

            <span className="sgx-glow">
              <button
                type="button"
                onClick={() => {
                  playSgxSound('tap', localState.soundMuted);
                  setScannerInitialCode('');
                  setScannerOpen(true);
                }}
                className="sgx-btn sgx-btn--primary sgx-btn--sm"
              >
                <QrCode className="w-4 h-4" />
                <span className="hidden sm:inline">Escanear QR</span>
                <span className="sm:hidden">QR</span>
              </button>
            </span>
          </div>
        </div>

        {/* Mobile 2px Live Energy / Overdrive Hairline Bar (zero wasted vertical space) */}
        {!isAdminRoute && (
          <div className="md:hidden absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--surface)] overflow-hidden">
            <div
              className="sgx-energy-bar-fill h-full transition-all duration-300"
              style={{
                width: `${overdriveActive ? (overdriveRemainingSec / 12) * 100 : energy}%`,
                backgroundColor: overdriveActive ? '#FDCC0D' : '#00DDFF'
              }}
            />
          </div>
        )}
      </header>

      {/* Floating HUD Toast (never pushes viewport height) */}
      {unlockToast && (
        <div
          className="fixed top-14 sm:top-16 left-3 right-3 sm:left-auto sm:right-4 z-40 sm:max-w-md sgx-alert shadow-2xl"
          role="status"
        >
          <span className="sgx-alert__tag">SGX</span>
          <span className="text-xs sm:text-sm font-medium text-[var(--ink)]">{unlockToast}</span>
        </div>
      )}

      {/* ==========================================
          MAIN LOCKED VIEWPORT STAGE
         ========================================== */}
      <main className="relative z-10 flex-1 min-h-0 w-full max-w-7xl mx-auto px-2.5 sm:px-6 py-2 md:py-2.5 flex flex-col gap-2 md:gap-2.5 overflow-hidden">
        {/* Desktop Energy Reactor & Command Terminal Strip */}
        {!isAdminRoute && (
          <div className="hidden md:flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-1.5 border border-[var(--panel-line)] bg-[var(--panel-solid)]">
            <div className="flex items-center gap-2.5 min-w-[170px] flex-1 max-w-sm">
              <Zap
                className={`w-4 h-4 shrink-0 ${
                  overdriveActive ? 'text-[#FDCC0D]' : 'text-[#00DDFF]'
                }`}
              />
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span
                    className={
                      overdriveActive ? 'text-[#FDCC0D] font-bold' : 'text-[var(--ink-muted)]'
                    }
                  >
                    {overdriveActive
                      ? `OVERDRIVE 2× (${overdriveRemainingSec}s)`
                      : `Energía · ${Math.round(energy)}%`}
                  </span>
                  <span className="text-[var(--ink-muted)]">
                    {unlockedRelics.length}/{allRelics.length} AR ·{' '}
                    <strong className="text-[#00DDFF]">{totalXp} XP</strong>
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[var(--surface)] border border-[var(--line)] overflow-hidden">
                  <div
                    className="sgx-energy-bar-fill h-full transition-all duration-300"
                    style={{
                      width: `${overdriveActive ? (overdriveRemainingSec / 12) * 100 : energy}%`,
                      backgroundColor: overdriveActive ? '#FDCC0D' : '#00DDFF'
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <EnergyCellChip
                tab={activeTab}
                collectedCells={localState.collectedCells}
                overdriveActive={overdriveActive}
                onCollect={handleCollectEnergyCell}
              />

              <button
                type="button"
                onClick={triggerSgxPulse}
                className="min-h-[34px] px-2.5 border border-[var(--panel-line)] bg-[var(--surface-elevated)] text-[11px] font-mono uppercase text-[#00DDFF] hover:border-[#FDCC0D] hover:text-[#FDCC0D] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Emitir Pulso SGX (Tecla P)"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Pulso</span>
                <kbd className="hidden sm:inline text-[10px] opacity-70">[P]</kbd>
              </button>

              <button
                type="button"
                onClick={() => {
                  completeMission('mission_terminal');
                  setTerminalOpen(true);
                }}
                className="min-h-[34px] px-2.5 border border-[var(--panel-line)] bg-[var(--surface-elevated)] text-[11px] font-mono uppercase text-[var(--ink)] hover:border-[#FDCC0D] hover:text-[#FDCC0D] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Abrir Terminal de Mando SGX (Ctrl+K)"
              >
                <Terminal className="w-3.5 h-3.5 text-[#FDCC0D]" />
                <span>Terminal</span>
                <kbd className="hidden sm:inline text-[10px] opacity-70">[Ctrl+K]</kbd>
              </button>
            </div>
          </div>
        )}

        {isAdminRoute ? (
          <div className="flex-1 min-h-0 overflow-y-auto">
            <AdminStudioView
              cloudAssets={cloudAssets}
              onExit={() => {
                window.location.hash = '';
                setIsAdminRoute(false);
              }}
            />
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* ---------------- 3D ORBITAL CORE VIEW (FULL VIEWPORT) ---------------- */}
            {activeTab === 'core' && (
              <SgxOrbitalCore3D
                relics={allRelics}
                unlockedIds={unlockedIds}
                activePillar={coreActivePillar}
                onSelectPillar={(pillar) => {
                  playSgxSound('ping', localState.soundMuted);
                  setCoreActivePillar(pillar);
                  completeMission('mission_core_dock');
                  chargeEnergy(12);
                }}
                onOpenRelicAr={(relic) => {
                  completeMission('mission_ar_inspect');
                  setActiveArRelic(relic);
                }}
                onOpenScanner={() => {
                  setScannerInitialCode('');
                  setScannerOpen(true);
                }}
                onClaimStarter={() => void unlockRelicByCode('SGX001')}
                hasStarterUnlocked={hasStarterUnlocked}
                guildEggFound={localState.guildEggFound}
                onTriggerGuildEgg={handleTriggerGuildEgg}
                liteMode={localState.liteMode}
                overdriveActive={overdriveActive}
                onPulse={triggerSgxPulse}
              />
            )}

            {/* ---------------- VAULT VIEW (DESKTOP 3×2 ZERO SCROLL · MOBILE SWIPEABLE & REACHABLE) ---------------- */}
            {activeTab === 'vault' && (
              <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
                {/* Compact Vault Header + Actions */}
                <section className="shrink-0 sgx-panel sgx-visor py-2.5 px-3 sm:py-3 sm:px-4 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="sgx-type-telemetry text-[10px] sm:text-[11px] truncate">
                      BÓVEDA AR · {completionPct}% COMPLETADO
                    </p>
                    <h1 className="font-['Orbitron'] font-bold text-sm sm:text-xl uppercase text-[var(--ink)] truncate">
                      Reliquias 3D ({unlockedRelics.length}/{allRelics.length})
                    </h1>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!hasStarterUnlocked ? (
                      <span className="sgx-glow">
                        <button
                          type="button"
                          onClick={() => void unlockRelicByCode('SGX001')}
                          className="sgx-btn sgx-btn--primary sgx-btn--sm"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Reclamar SGX001</span>
                          <span className="sm:hidden">SGX001</span>
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setScannerInitialCode('');
                          setScannerOpen(true);
                        }}
                        className="sgx-btn sgx-btn--subtle sgx-btn--sm"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Código</span>
                      </button>
                    )}
                  </div>
                </section>

                {/* Single-Row Horizontal Pillar Filter Rail */}
                <div
                  className="shrink-0 flex items-center justify-between gap-2"
                  role="group"
                  aria-label="Filtrar por pilar SGX"
                >
                  <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-1.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => handleSetPillarFilter('all')}
                      className={`min-h-[34px] px-3 text-xs font-['Chakra_Petch'] uppercase tracking-wider border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        pillarFilter === 'all'
                          ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                          : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      Todos ({unlockedRelics.length})
                    </button>
                    {PILLAR_ORDER.map((key) => {
                      const meta = SGX_PILLARS[key];
                      const active = pillarFilter === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleSetPillarFilter(key)}
                          className={`min-h-[34px] px-2.5 text-xs font-['Chakra_Petch'] uppercase tracking-wider border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                              : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {meta.label.replace('SGX.', '')}
                        </button>
                      );
                    })}
                  </div>

                  {totalVaultPages > 1 && (
                    <div className="flex items-center gap-1.5 text-xs font-mono shrink-0">
                      <button
                        type="button"
                        disabled={safeVaultPage === 0}
                        onClick={() => setVaultPage((p) => Math.max(0, p - 1))}
                        className="w-8 h-8 flex items-center justify-center border border-[var(--panel-line)] text-[var(--ink)] disabled:opacity-35 cursor-pointer"
                        aria-label="Página anterior"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-[#FDCC0D] tabular-nums">
                        {safeVaultPage + 1}/{totalVaultPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeVaultPage >= totalVaultPages - 1}
                        onClick={() => setVaultPage((p) => Math.min(totalVaultPages - 1, p + 1))}
                        className="w-8 h-8 flex items-center justify-center border border-[var(--panel-line)] text-[var(--ink)] disabled:opacity-35 cursor-pointer"
                        aria-label="Página siguiente"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Self-Fitting Vault Cards Grid (Mobile touch-scroll safety + Desktop 3×2 zero scroll) */}
                <div className="flex-1 min-h-0 flex flex-col overflow-y-auto md:overflow-hidden overscroll-contain">
                  {filteredUnlockedRelics.length === 0 ? (
                    <div className="sgx-panel flex-1 flex flex-col items-center justify-center text-center gap-3.5 p-5">
                      <Box className="w-10 h-10 text-[var(--ink-muted)]" />
                      <div className="space-y-1 max-w-md">
                        <h3 className="sgx-type-title-sm text-[var(--ink)]">
                          {unlockedRelics.length === 0
                            ? 'Bóveda lista para tu primera reliquia'
                            : 'Sin reliquias en este pilar'}
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--ink-muted)]">
                          {unlockedRelics.length === 0
                            ? 'Reclama el Núcleo Inicial SGX001 o revisa el Radar de Pistas.'
                            : 'Cambia el filtro de pilar o consulta el Radar para ubicar los marcadores.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap justify-center gap-2.5">
                        {!hasStarterUnlocked && (
                          <button
                            type="button"
                            onClick={() => void unlockRelicByCode('SGX001')}
                            className="sgx-btn sgx-btn--primary sgx-btn--sm"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>Desbloquear SGX001</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveTab('radar')}
                          className="sgx-btn sgx-btn--subtle sgx-btn--sm"
                        >
                          <Compass className="w-4 h-4" />
                          <span>Ver Radar</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="md:flex-1 md:min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 md:content-stretch pb-1 md:pb-0">
                      {visibleVaultRelics.map((relic) => {
                        const pMeta = SGX_PILLARS[relic.pillar];
                        return (
                          <article
                            key={relic.id}
                            className="sgx-panel flex flex-col justify-between gap-2 min-h-0"
                            style={{ '--pillar': pMeta.color } as React.CSSProperties}
                          >
                            <div className="flex items-start gap-3 min-h-0">
                              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-[#05080F] border border-[var(--panel-line)] p-1.5 shrink-0 flex items-center justify-center">
                                <BrandImage
                                  src={relic.thumbnailUrl}
                                  alt={relic.title}
                                  className="w-full h-full object-contain"
                                  fallbackColor={pMeta.color}
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-mono text-[var(--ink-muted)] truncate">
                                  <span style={{ color: pMeta.textColor }}>{pMeta.label}</span> · +
                                  {relic.xp} XP
                                </p>
                                <h3 className="font-['Orbitron'] font-bold text-xs sm:text-sm uppercase text-[var(--ink)] mt-0.5 truncate">
                                  {relic.title}
                                </h3>
                                <p className="text-xs text-[var(--ink-muted)] mt-0.5 line-clamp-2">
                                  {relic.description}
                                </p>
                              </div>
                            </div>

                            <div className="border-t border-[var(--line)] pt-2 flex items-center justify-between gap-2">
                              <span className="sgx-type-telemetry text-xs truncate">
                                ID: {relic.id}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  completeMission('mission_ar_inspect');
                                  setActiveArRelic(relic);
                                }}
                                className="sgx-btn sgx-btn--primary sgx-btn--sm"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Proyectar AR</span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ---------------- RADAR & CLUES VIEW (DESKTOP SPLIT · MOBILE 2-TAB SWITCHER) ---------------- */}
            {activeTab === 'radar' && (
              <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
                {/* Mobile Pane Switcher (Radar Visual vs Pistas) */}
                <div className="lg:hidden shrink-0 grid grid-cols-2 gap-1.5" role="tablist" aria-label="Vista de Radar">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={radarMobilePane === 'radar'}
                    onClick={() => setRadarMobilePane('radar')}
                    className={`min-h-[38px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer ${
                      radarMobilePane === 'radar'
                        ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                        : 'bg-[var(--panel-solid)] border-[var(--panel-line)] text-[var(--ink-muted)]'
                    }`}
                  >
                    01. Radar Visual
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={radarMobilePane === 'clues'}
                    onClick={() => setRadarMobilePane('clues')}
                    className={`min-h-[38px] text-xs font-['Chakra_Petch'] uppercase tracking-wider border cursor-pointer ${
                      radarMobilePane === 'clues'
                        ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                        : 'bg-[var(--panel-solid)] border-[var(--panel-line)] text-[var(--ink-muted)]'
                    }`}
                  >
                    02. Pistas ({filteredAllRelics.length})
                  </button>
                </div>

                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-stretch overflow-hidden">
                  {/* Left: Radar + Selected Signal */}
                  <section
                    className={`${
                      radarMobilePane === 'radar' ? 'flex' : 'hidden lg:flex'
                    } lg:col-span-5 sgx-panel sgx-visor flex-col justify-between gap-2 min-h-0 overflow-hidden`}
                  >
                    <div className="shrink-0 flex items-center justify-between">
                      <h2 className="sgx-type-hud text-[var(--ink)]">Radar Sectorial SGX</h2>
                      <span className="sgx-type-telemetry text-xs">
                        {unlockedRelics.length}/{allRelics.length} CAPTADAS
                      </span>
                    </div>

                    <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden">
                      <TacticalRadar
                        relics={allRelics}
                        unlockedIds={unlockedIds}
                        selectedId={selectedRadarRelic?.id || null}
                        onSelectRelic={(relic) => {
                          playSgxSound('ping', localState.soundMuted);
                          completeMission('mission_radar_ping');
                          setSelectedRadarId(relic.id);
                        }}
                        liteMode={localState.liteMode}
                      />
                    </div>

                    {selectedRadarRelic && (
                      <div className="shrink-0 border-t border-[var(--line)] pt-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono">
                          <span
                            className="font-bold truncate"
                            style={{ color: SGX_PILLARS[selectedRadarRelic.pillar].textColor }}
                          >
                            {SGX_PILLARS[selectedRadarRelic.pillar].label} · +{selectedRadarRelic.xp}{' '}
                            XP
                          </span>
                          <span className="sgx-type-telemetry shrink-0">
                            {unlockedIds.has(selectedRadarRelic.id) ? 'DESBLOQUEADA' : 'ACTIVA'}
                          </span>
                        </div>
                        <h3 className="font-['Orbitron'] font-bold text-sm uppercase text-[var(--ink)] truncate">
                          {selectedRadarRelic.title}
                        </h3>
                        <p className="text-xs text-[var(--ink-muted)] line-clamp-2">
                          {selectedRadarRelic.zone} · {selectedRadarRelic.clue}
                        </p>

                        {unlockedIds.has(selectedRadarRelic.id) ? (
                          <button
                            type="button"
                            onClick={() => {
                              completeMission('mission_ar_inspect');
                              setActiveArRelic(selectedRadarRelic);
                            }}
                            className="sgx-btn sgx-btn--primary sgx-btn--sm w-full"
                          >
                            <Eye className="w-4 h-4" />
                            <span>Abrir en Visor AR</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setScannerInitialCode('');
                              setScannerOpen(true);
                            }}
                            className="sgx-btn sgx-btn--primary sgx-btn--sm w-full"
                          >
                            <QrCode className="w-4 h-4" />
                            <span>Escanear / Ingresar Código</span>
                          </button>
                        )}
                      </div>
                    )}
                  </section>

                  {/* Right: Filter + Paginated 4-Item Clue Deck */}
                  <section
                    className={`${
                      radarMobilePane === 'clues' ? 'flex' : 'hidden lg:flex'
                    } lg:col-span-7 flex-col justify-between gap-2 min-h-0 overflow-hidden`}
                  >
                    <div
                      className="shrink-0 flex flex-nowrap overflow-x-auto no-scrollbar gap-1.5"
                      role="group"
                      aria-label="Filtrar pistas"
                    >
                      <button
                        type="button"
                        onClick={() => handleSetPillarFilter('all')}
                        className={`min-h-[34px] px-2.5 text-xs font-['Chakra_Petch'] uppercase tracking-wider border whitespace-nowrap shrink-0 cursor-pointer ${
                          pillarFilter === 'all'
                            ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                            : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        Todas ({allRelics.length})
                      </button>
                      {PILLAR_ORDER.map((key) => {
                        const meta = SGX_PILLARS[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handleSetPillarFilter(key)}
                            className={`min-h-[34px] px-2.5 text-xs font-['Chakra_Petch'] uppercase tracking-wider border whitespace-nowrap shrink-0 cursor-pointer ${
                              pillarFilter === key
                                ? 'bg-[#FDCC0D] text-[#050505] border-[#FDCC0D] font-bold'
                                : 'border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                            }`}
                          >
                            {meta.label.replace('SGX.', '')}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-rows-4 gap-2 overflow-y-auto lg:overflow-hidden overscroll-contain">
                      {visibleRadarRelics.map((relic) => {
                        const pMeta = SGX_PILLARS[relic.pillar];
                        const isUnlocked = unlockedIds.has(relic.id.toUpperCase());
                        const hintRevealed = localState.revealedHints.includes(relic.id);

                        return (
                          <div
                            key={relic.id}
                            onClick={() => {
                              completeMission('mission_radar_ping');
                              setSelectedRadarId(relic.id);
                            }}
                            className={`sgx-panel py-2.5 px-3 cursor-pointer flex items-center justify-between gap-2.5 shrink-0 lg:min-h-0 overflow-hidden ${
                              selectedRadarRelic?.id === relic.id ? 'border-[#FDCC0D]' : ''
                            }`}
                            style={
                              {
                                '--pillar': isUnlocked ? '#00DDFF' : pMeta.color
                              } as React.CSSProperties
                            }
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-mono">
                                <span style={{ color: pMeta.textColor }} className="shrink-0">
                                  {pMeta.label.replace('SGX.', '')}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#00DDFF] shrink-0">+{relic.xp} XP</span>
                                <span aria-hidden="true" className="hidden sm:inline">·</span>
                                <span className="text-[var(--ink-muted)] truncate hidden sm:inline">
                                  {relic.zone}
                                </span>
                              </div>
                              <h3 className="font-['Orbitron'] font-bold text-xs sm:text-sm uppercase text-[var(--ink)] truncate">
                                {relic.title}
                              </h3>
                              <p className="text-xs text-[var(--ink-muted)] truncate">
                                {!isUnlocked && hintRevealed ? (
                                  <span className="font-mono text-[#FDCC0D]">
                                    Pista: {relic.extraHint}
                                  </span>
                                ) : (
                                  relic.clue
                                )}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {isUnlocked ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    completeMission('mission_ar_inspect');
                                    setActiveArRelic(relic);
                                  }}
                                  className="sgx-btn sgx-btn--primary sgx-btn--sm"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>AR</span>
                                </button>
                              ) : (
                                <>
                                  {!hintRevealed && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        revealHint(relic.id);
                                      }}
                                      className="sgx-btn sgx-btn--subtle sgx-btn--sm"
                                      title="Mostrar pista adicional"
                                    >
                                      <HelpCircle className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Pista</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setScannerInitialCode('');
                                      setScannerOpen(true);
                                    }}
                                    className="sgx-btn sgx-btn--sm"
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                    <span>Canjear</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Radar Pagination Bar */}
                    <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 border border-[var(--line)] bg-[var(--panel-solid)] text-xs font-mono">
                      <span className="text-[var(--ink-muted)] truncate">
                        {safeRadarPage * RADAR_PER_PAGE + 1}–
                        {Math.min((safeRadarPage + 1) * RADAR_PER_PAGE, filteredAllRelics.length)} de{' '}
                        {filteredAllRelics.length}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={safeRadarPage === 0}
                          onClick={() => setRadarPage((p) => Math.max(0, p - 1))}
                          className="min-h-[34px] px-2.5 border border-[var(--panel-line)] text-[var(--ink)] disabled:opacity-35 hover:border-[#FDCC0D] cursor-pointer inline-flex items-center gap-1"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Anterior</span>
                        </button>
                        <span className="text-[#FDCC0D] tabular-nums">
                          {safeRadarPage + 1}/{totalRadarPages}
                        </span>
                        <button
                          type="button"
                          disabled={safeRadarPage >= totalRadarPages - 1}
                          onClick={() => setRadarPage((p) => Math.min(totalRadarPages - 1, p + 1))}
                          className="min-h-[34px] px-2.5 border border-[var(--panel-line)] text-[var(--ink)] disabled:opacity-35 hover:border-[#FDCC0D] cursor-pointer inline-flex items-center gap-1"
                        >
                          <span className="hidden sm:inline">Siguiente</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* ---------------- REACTOR & STORE VIEW ---------------- */}
            {activeTab === 'reactor' && (
              <ReactorView
                relics={allRelics}
                unlockedIds={unlockedIds}
                completedMissions={completedMissionSet}
                totalXp={totalXp}
                spentXp={spentXp}
                availableXp={availableXp}
                vouchers={localState.vouchers}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onRedeemReward={handleRedeemReward}
              />
            )}

            {/* ---------------- CREATOR PASS & HIGHBOT VIEW ---------------- */}
            {activeTab === 'pass' && (
              <CreatorPassView
                profile={localState.profile}
                onUpdateProfile={handleUpdateProfile}
                onUnlockUpgrade={handleUnlockUpgrade}
                onHoloExported={() => {
                  playSgxSound('unlock', localState.soundMuted);
                  triggerXpSparks(undefined, undefined, '#FDCC0D');
                  completeMission('mission_holo_export');
                }}
                relics={allRelics}
                unlockedIds={unlockedIds}
                totalXp={totalXp}
                availableXp={availableXp}
                contacts={localState.contacts}
                onOpenScanner={() => {
                  setScannerInitialCode('');
                  setScannerOpen(true);
                }}
                liteMode={localState.liteMode}
                onToggleLiteMode={() =>
                  setLocalState((prev) => ({ ...prev, liteMode: !prev.liteMode }))
                }
                soundMuted={localState.soundMuted}
                onToggleSound={() =>
                  setLocalState((prev) => ({ ...prev, soundMuted: !prev.soundMuted }))
                }
                theme={localState.theme}
                onToggleTheme={() =>
                  setLocalState((prev) => ({
                    ...prev,
                    theme: prev.theme === 'dark' ? 'light' : 'dark'
                  }))
                }
              />
            )}
          </div>
        )}
      </main>

      {/* Ultra-slim Desktop Footer */}
      {!isAdminRoute && (
        <footer className="hidden md:flex shrink-0 relative z-10 border-t border-[var(--line)] h-8 px-6 items-center bg-[var(--panel-solid)]">
          <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-4 text-[11px] text-[var(--ink-muted)]">
            <span>
              Spatialgineers LLC · {SUMMIT_EVENT_INFO.dates} · {SUMMIT_EVENT_INFO.tagline}
            </span>
            <button
              type="button"
              onClick={() => {
                window.location.hash = '#admin';
                setIsAdminRoute(true);
              }}
              className="inline-flex items-center gap-1.5 hover:text-[#FDCC0D] transition-colors font-mono cursor-pointer"
            >
              <Shield className="w-3 h-3" />
              <span>Estudio SGX</span>
            </button>
          </div>
        </footer>
      )}

      {/* ==========================================
          SGX MOBILE DOCK (THUMB-ZONE 5-TAB BAR · ALL 5 DESTINATIONS)
         ========================================== */}
      {!isAdminRoute && (
        <nav
          aria-label="Navegación móvil"
          className="md:hidden shrink-0 z-30 bg-[var(--panel-solid)] border-t border-[var(--panel-line)] pb-safe"
        >
          <div className="grid grid-cols-5 h-14">
            {[
              { id: 'core' as AppTab, label: 'Núcleo', icon: Orbit },
              { id: 'vault' as AppTab, label: 'Bóveda', icon: Box },
              { id: 'radar' as AppTab, label: 'Radar', icon: Compass },
              { id: 'reactor' as AppTab, label: 'Reactor', icon: Flame },
              { id: 'pass' as AppTab, label: 'Mi Pase', icon: UserCheck }
            ].map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    playSgxSound('tap', localState.soundMuted);
                    setActiveTab(id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-['Chakra_Petch'] uppercase tracking-tight transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#FDCC0D] font-bold bg-[#FDCC0D]/8'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {isActive && (
                    <span
                      className="absolute top-0 inset-x-2 h-[2px] bg-[#FDCC0D]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="w-[18px] h-[18px]" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* ==========================================
          MODALS (QR SCANNER & AR VIEWPORT)
         ========================================== */}
      {scannerOpen && (
        <QrScannerModal
          initialCode={scannerInitialCode}
          onClose={() => {
            setScannerOpen(false);
            setScannerInitialCode('');
          }}
          onUnlockCode={unlockRelicByCode}
          hasStarterUnlocked={hasStarterUnlocked}
        />
      )}

      {activeArRelic && (
        <ArStageModal
          relic={activeArRelic}
          unlockedAt={unlockedMap.get(activeArRelic.id.toUpperCase())}
          onClose={() => setActiveArRelic(null)}
        />
      )}

      <SgxCommandTerminal
        open={terminalOpen}
        onClose={() => setTerminalOpen(false)}
        activeTab={activeTab}
        onNavigateTab={(tab) => {
          playSgxSound('tap', localState.soundMuted);
          setActiveTab(tab);
        }}
        onOpenScanner={() => {
          setScannerInitialCode('');
          setScannerOpen(true);
        }}
        onTriggerPulse={triggerSgxPulse}
        onRedeemCode={handleRedeemEngineeringCode}
        redeemedCodes={localState.redeemedCodes}
        collectedCellsCount={localState.collectedCells.length}
        energy={energy}
        overdriveActive={overdriveActive}
        liteMode={localState.liteMode}
        onToggleLiteMode={() =>
          setLocalState((prev) => ({ ...prev, liteMode: !prev.liteMode }))
        }
        soundMuted={localState.soundMuted}
        onToggleSound={() =>
          setLocalState((prev) => ({ ...prev, soundMuted: !prev.soundMuted }))
        }
        theme={localState.theme}
        onToggleTheme={() =>
          setLocalState((prev) => ({
            ...prev,
            theme: prev.theme === 'dark' ? 'light' : 'dark'
          }))
        }
      />
    </div>
  );
}

export default App;
