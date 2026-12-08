import type React from 'react';

export type PillarKey =
  | 'story'
  | 'showcase'
  | 'spark'
  | 'stage'
  | 'system'
  | 'synthesize';

export type PillarUpperKey =
  | 'STORY'
  | 'SHOWCASE'
  | 'SPARK'
  | 'STAGE'
  | 'SYSTEM'
  | 'SYNTHESIZE';

export type PilotPlateId = PillarUpperKey | 'SGX';

export type PilotEyelidId = 'high' | 'mid' | 'low' | 'sus' | 'chill';

export type PilotInkId = 'tone' | 'trim' | 'glow';

export type PilotRelicId = 'none' | 'back' | 'orbit' | 'antenna';

export type PilotChestStyle = 'gear' | 'big';

export interface PilotColors {
  shell: string;
  trim: string;
  joints: string;
  mask: string;
  iris: string;
  shoes: string;
}

export interface PilotParts {
  ears: boolean;
  mask: boolean;
  nose: boolean;
  headDecor: boolean;
  sideDiscs: boolean;
  chestDecor: boolean;
}

export interface PilotConfig {
  v: 2;
  eyelid: PilotEyelidId;
  chest: PilotPlateId;
  back: PilotPlateId;
  colors: PilotColors;
  pattern: string;
  ink: PilotInkId;
  tile: number;
  parts: PilotParts;
  headgear: number;
  visor: number;
  chestStyle: PilotChestStyle;
  relic: PilotRelicId;
}

export interface PillarMeta {
  key: PillarKey;
  upperKey: PillarUpperKey;
  index: string;
  label: string;
  guildRole: string;
  color: string;
  textColor: string;
  textOnColor: string;
  description: string;
  lineEs: string;
  iconUrl: string;
  holoIconUrl: string;
  modelUrl: string;
}

export interface HuntRelic {
  id: string;
  title: string;
  description: string;
  pillar: PillarKey;
  xp: number;
  zone: string;
  clue: string;
  extraHint: string;
  modelUrl: string;
  thumbnailUrl: string;
  radarAngle: number;
  radarDistance: number;
  isOfficial?: boolean;
  isStarter?: boolean;
  createdAt?: number;
}

export interface UnlockedRecord {
  assetId: string;
  unlockedAt: number;
}

export type CreatorRoleId = 'visitor' | 'speaker' | 'initiate' | 'sponsor' | 'press';

export type PassTier = 'DIGITAL' | 'SHOWCASE';

export type PassStatus = 'CONFIRMED' | 'REQUESTED';

export type CredentialStatus = 'official' | 'review';

export interface CreatorProfile {
  fullName: string;
  callsign: string;
  email: string;
  organization: string;
  roleTitle: string;
  topic?: string;
  affinity: PillarKey;
  passCode: string;
  serial: string;
  tier: PassTier;
  passStatus: PassStatus;
  role: CreatorRoleId;
  credStatus: CredentialStatus;
  pilot: PilotConfig;
  ownedUpgrades: string[];
}

export interface RolodexContact {
  code: string;
  name: string;
  callsign: string;
  pillar?: PillarKey;
  roleTitle?: string;
  organization?: string;
  addedAt: number;
}

export interface ReactorMission {
  id: string;
  pillar: PillarKey;
  title: string;
  hint: string;
  xp: number;
  secret?: boolean;
  targetTab?: AppTab;
}

export interface ReactorReward {
  id: string;
  title: string;
  description: string;
  pillar: PillarKey;
  costXp: number;
  stockLabel: string;
}

export interface RedeemedVoucher {
  rewardId: string;
  voucherCode: string;
  redeemedAt: number;
}

export type AppTab = 'core' | 'vault' | 'radar' | 'reactor' | 'pass';

export interface ModelPreset {
  label: string;
  pillar: PillarKey;
  modelUrl: string;
  thumbnailUrl: string;
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          'ios-src'?: string;
          alt?: string;
          ar?: boolean | string;
          'ar-modes'?: string;
          'ar-scale'?: string;
          'camera-controls'?: boolean | string;
          'auto-rotate'?: boolean | string;
          'shadow-intensity'?: string | number;
          exposure?: string | number;
          'environment-image'?: string;
          poster?: string;
          loading?: string;
          'interaction-prompt'?: string;
        },
        HTMLElement
      >;
    }
  }
}
