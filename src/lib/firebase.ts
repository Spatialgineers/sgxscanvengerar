import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  indexedDBLocalPersistence,
  inMemoryPersistence,
  onAuthStateChanged,
  setPersistence,
  signInAnonymously,
  type User
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import type {
  CreatorProfile,
  HuntRelic,
  PillarKey,
  RedeemedVoucher,
  RolodexContact,
  UnlockedRecord
} from '../types/sgx';
import { PILLAR_ORDER, SGX_PILLARS } from '../data/sgxCatalog';
import { normalizePilotConfig, PILOT_BOT_PRESETS } from './pilotAvatar';

const firebaseConfig = {
  apiKey: 'AIzaSyDc9tMhojxBYIDAbu5GMAqW4vNTc_AqX5Y',
  authDomain: 'sgx-ar-hunt.firebaseapp.com',
  projectId: 'sgx-ar-hunt',
  storageBucket: 'sgx-ar-hunt.firebasestorage.app',
  messagingSenderId: '275961437368',
  appId: '1:275961437368:web:374b6fe7332a49e680284d',
  measurementId: 'G-QV8KZR2V97'
};

export const APP_BASE_URL =
  typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : 'https://spatialgineers.github.io/SGX/';
export const OFFICIAL_QR_BASE_URL = 'https://spatialgineers.github.io/SGX/';
export const APP_ID = 'sgx-ar-hunt';
const LOCAL_STORAGE_KEY = 'sgx_hunt_state_v3';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export interface LocalHuntState {
  unlocked: UnlockedRecord[];
  revealedHints: string[];
  completedMissions: string[];
  collectedCells: string[];
  cellBonusXp: number;
  redeemedCodes: string[];
  overdriveCount: number;
  vouchers: RedeemedVoucher[];
  contacts: RolodexContact[];
  spentShopXp: number;
  guildEggFound: boolean;
  profile: CreatorProfile;
  liteMode: boolean;
  soundMuted: boolean;
  theme: 'dark' | 'light';
}

function generatePassCode(): string {
  const part = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SGX26-${part()}-${part()}`;
}

export function loadLocalState(): LocalHuntState {
  const defaultPilot = normalizePilotConfig(PILOT_BOT_PRESETS[2].config);
  const defaults: LocalHuntState = {
    unlocked: [],
    revealedHints: [],
    completedMissions: [],
    collectedCells: [],
    cellBonusXp: 0,
    redeemedCodes: [],
    overdriveCount: 0,
    vouchers: [],
    contacts: [],
    spentShopXp: 0,
    guildEggFound: false,
    profile: {
      fullName: 'Creador SGX',
      callsign: 'CREADOR_SGX',
      email: 'creador@spatialgineers.com',
      organization: 'Spatialgineers Summit',
      roleTitle: 'Creador XR',
      affinity: 'showcase',
      passCode: generatePassCode(),
      serial: '001',
      tier: 'DIGITAL',
      passStatus: 'CONFIRMED',
      role: 'visitor',
      credStatus: 'official',
      pilot: defaultPilot,
      ownedUpgrades: []
    },
    liteMode: false,
    soundMuted: false,
    theme: 'dark'
  };

  if (typeof window === 'undefined') return defaults;

  try {
    const raw =
      window.localStorage.getItem(LOCAL_STORAGE_KEY) ||
      window.localStorage.getItem('sgx_hunt_state_v2') ||
      window.localStorage.getItem('sgx_hunt_state_v1');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<LocalHuntState>;
    const affinity =
      parsed.profile?.affinity && PILLAR_ORDER.includes(parsed.profile.affinity)
        ? parsed.profile.affinity
        : defaults.profile.affinity;
    const presetForAffinity =
      PILOT_BOT_PRESETS.find((p) => p.config.chest === SGX_PILLARS[affinity].upperKey)?.config ||
      defaultPilot;
    const validRoles = ['visitor', 'speaker', 'initiate', 'press', 'sponsor'] as const;
    const role =
      parsed.profile?.role &&
      (validRoles as readonly string[]).includes(parsed.profile.role as string)
        ? parsed.profile.role
        : 'visitor';

    return {
      unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked : [],
      revealedHints: Array.isArray(parsed.revealedHints) ? parsed.revealedHints : [],
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
      collectedCells: Array.isArray(parsed.collectedCells) ? parsed.collectedCells : [],
      cellBonusXp: typeof parsed.cellBonusXp === 'number' ? parsed.cellBonusXp : 0,
      redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
      overdriveCount: typeof parsed.overdriveCount === 'number' ? parsed.overdriveCount : 0,
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      spentShopXp: typeof parsed.spentShopXp === 'number' ? parsed.spentShopXp : 0,
      guildEggFound: Boolean(parsed.guildEggFound),
      profile: {
        fullName:
          parsed.profile?.fullName ||
          parsed.profile?.callsign ||
          defaults.profile.fullName,
        callsign: parsed.profile?.callsign || defaults.profile.callsign,
        email: parsed.profile?.email || defaults.profile.email,
        organization: parsed.profile?.organization || defaults.profile.organization,
        roleTitle: parsed.profile?.roleTitle || defaults.profile.roleTitle,
        topic: parsed.profile?.topic,
        affinity,
        passCode: parsed.profile?.passCode || defaults.profile.passCode,
        serial: parsed.profile?.serial || defaults.profile.serial,
        tier: parsed.profile?.tier || defaults.profile.tier,
        passStatus: parsed.profile?.passStatus || defaults.profile.passStatus,
        role,
        credStatus: parsed.profile?.credStatus || defaults.profile.credStatus,
        pilot: normalizePilotConfig(parsed.profile?.pilot || presetForAffinity),
        ownedUpgrades: Array.isArray(parsed.profile?.ownedUpgrades)
          ? parsed.profile.ownedUpgrades
          : []
      },
      liteMode: Boolean(parsed.liteMode),
      soundMuted: Boolean(parsed.soundMuted),
      theme: parsed.theme === 'light' ? 'light' : 'dark'
    };
  } catch {
    return defaults;
  }
}

export function saveLocalState(state: LocalHuntState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted iframes
  }
}

export async function initMobileFriendlyAuth(
  onUser: (user: User | null) => void
): Promise<() => void> {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    onUser(user);
  });

  const attemptSignIn = async () => {
    try {
      await setPersistence(auth, indexedDBLocalPersistence);
      await signInAnonymously(auth);
    } catch {
      try {
        await setPersistence(auth, browserLocalPersistence);
        await signInAnonymously(auth);
      } catch {
        try {
          await setPersistence(auth, inMemoryPersistence);
          await signInAnonymously(auth);
        } catch {
          onUser(null);
        }
      }
    }
  };

  if (!auth.currentUser) {
    void attemptSignIn();
  }

  return unsubscribe;
}

export function subscribePublicAssets(
  onUpdate: (assets: HuntRelic[]) => void,
  onError?: (err: Error) => void
): () => void {
  const assetsRef = collection(db, 'artifacts', APP_ID, 'public', 'data', 'ar_assets');
  return onSnapshot(
    assetsRef,
    (snapshot) => {
      const mapped: HuntRelic[] = snapshot.docs.map((d, idx) => {
        const data = d.data() as Record<string, unknown>;
        const rawPillar = typeof data.pillar === 'string' ? data.pillar : '';
        const pillar: PillarKey = PILLAR_ORDER.includes(rawPillar as PillarKey)
          ? (rawPillar as PillarKey)
          : PILLAR_ORDER[idx % PILLAR_ORDER.length];
        const pillarMeta = SGX_PILLARS[pillar];

        return {
          id: d.id,
          title: typeof data.title === 'string' && data.title ? data.title : `Reliquia ${d.id}`,
          description:
            typeof data.description === 'string' && data.description
              ? data.description
              : 'Activo 3D optimizado para proyección WebXR en el ecosistema Spatialgineers.',
          pillar,
          xp: typeof data.xp === 'number' && data.xp > 0 ? data.xp : 250,
          zone: typeof data.zone === 'string' && data.zone ? data.zone : 'Estación de Campo SGX',
          clue:
            typeof data.clue === 'string' && data.clue
              ? data.clue
              : 'Escanea el código QR físico desplegado por el equipo Spatialgineers.',
          extraHint:
            typeof data.extraHint === 'string' && data.extraHint
              ? data.extraHint
              : `Código asignado al módulo ${pillarMeta.label}.`,
          modelUrl:
            typeof data.modelUrl === 'string' && data.modelUrl
              ? data.modelUrl
              : pillarMeta.modelUrl,
          thumbnailUrl:
            typeof data.thumbnailUrl === 'string' && data.thumbnailUrl
              ? data.thumbnailUrl
              : pillarMeta.iconUrl,
          radarAngle: typeof data.radarAngle === 'number' ? data.radarAngle : (idx * 67 + 25) % 360,
          radarDistance:
            typeof data.radarDistance === 'number' ? data.radarDistance : 0.45 + (idx % 4) * 0.1,
          isOfficial: false
        };
      });
      onUpdate(mapped);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeUserUnlocks(
  uid: string,
  onUpdate: (records: UnlockedRecord[]) => void
): () => void {
  const unlockedRef = collection(db, 'artifacts', APP_ID, 'users', uid, 'unlocked');
  return onSnapshot(
    unlockedRef,
    (snapshot) => {
      const list: UnlockedRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as { assetId?: string; unlockedAt?: { toMillis?: () => number } };
        return {
          assetId: data.assetId || d.id,
          unlockedAt: data.unlockedAt?.toMillis ? data.unlockedAt.toMillis() : Date.now()
        };
      });
      onUpdate(list);
    },
    () => {
      // Ignore silent read failures when offline; localStorage keeps progress intact
    }
  );
}

export async function persistUnlockToCloud(uid: string, assetId: string): Promise<void> {
  await setDoc(doc(db, 'artifacts', APP_ID, 'users', uid, 'unlocked', assetId), {
    assetId,
    unlockedAt: serverTimestamp()
  });
}

export async function createPublicAsset(payload: {
  title: string;
  description: string;
  modelUrl: string;
  thumbnailUrl: string;
  pillar: PillarKey;
  xp: number;
  zone: string;
  clue: string;
}): Promise<string> {
  const shortId = Math.random().toString(36).substring(2, 8).toUpperCase();
  const newDocRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'ar_assets', shortId);
  await setDoc(newDocRef, {
    ...payload,
    createdAt: serverTimestamp()
  });
  return shortId;
}

export async function deletePublicAsset(id: string): Promise<void> {
  await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'ar_assets', id));
}
