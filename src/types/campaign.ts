import type { CharacterSheet, RollResult } from './dnd';

export type AppRoute =
  | { kind: 'portal' }
  | { kind: 'player'; inviteCode?: string }
  | { kind: 'dm'; campaignCode?: string };

export type CampaignBackendMode = 'supabase' | 'local';

export interface DmAccountInfo {
  userId: string;
  email?: string | null;
  isAnonymous: boolean;
}

export interface CombatantEntry {
  id: string;
  name: string;
  initiative: number;
  hpCurrent?: number;
  hpMax?: number;
  ac?: number;
  isPlayer: boolean;
  memberId?: string;
  notes?: string;
}

export interface CombatTrackerState {
  active: boolean;
  round: number;
  turnIndex: number;
  combatants: CombatantEntry[];
}

export interface Campaign {
  id: string;
  code: string;
  name: string;
  dmUserId: string;
  combatState: CombatTrackerState;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignMember {
  id: string;
  campaignId: string;
  userId: string;
  playerName: string;
  sheetId: string;
  sheetData: CharacterSheet;
  lastEditorRole: 'player' | 'dm';
  onlineAt: string;
  updatedAt: string;
}

export interface CampaignRollEntry {
  id: string;
  campaignId: string;
  memberId?: string | null;
  userId: string;
  characterName: string;
  senderRole: 'player' | 'dm';
  rollData: RollResult;
  isSecret: boolean;
  createdAt: string;
}

export interface ActivePlayerCampaignLink {
  campaignId: string;
  campaignCode: string;
  campaignName: string;
  memberId: string;
  sheetId: string;
  playerName: string;
}

export const EMPTY_COMBAT_STATE: CombatTrackerState = {
  active: false,
  round: 1,
  turnIndex: 0,
  combatants: [],
};
