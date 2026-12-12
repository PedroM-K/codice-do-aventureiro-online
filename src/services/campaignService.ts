import type { CharacterSheet, RollResult } from '../types/dnd';
import {
  EMPTY_COMBAT_STATE,
  type ActivePlayerCampaignLink,
  type Campaign,
  type CampaignMember,
  type CampaignRollEntry,
  type CombatTrackerState,
  type DmAccountInfo,
} from '../types/campaign';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { normalizeCampaignCode } from '../hooks/useHashRoute';

const LOCAL_DB_KEY = 'codice_online_local_db_v1';
const LOCAL_USER_KEY = 'codice_online_local_user_id_v1';
const PLAYER_LINK_KEY = 'codice_active_player_campaign_v1';
const DM_SECRETS_KEY = 'codice_dm_secret_keys_v1';
const BROADCAST_CHANNEL_NAME = 'codice_online_realtime_v1';

interface LocalOnlineDb {
  campaigns: Array<Campaign & { dmSecretHash: string }>;
  members: CampaignMember[];
  rolls: CampaignRollEntry[];
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function generateDmSecretKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const block = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `MESTRE-${block()}-${block()}`;
}

export async function hashDmSecret(secret: string): Promise<string> {
  const normalized = secret.trim().toUpperCase();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(normalized);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback simples para ambientes sem crypto.subtle
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return `fb_${hash.toString(16)}`;
}

function getLocalUserId(): string {
  try {
    const existing = window.localStorage.getItem(LOCAL_USER_KEY);
    if (existing) return existing;
    const created = generateId('usr');
    window.localStorage.setItem(LOCAL_USER_KEY, created);
    return created;
  } catch {
    return 'local_user_fallback';
  }
}

function readLocalDb(): LocalOnlineDb {
  try {
    const raw = window.localStorage.getItem(LOCAL_DB_KEY);
    if (!raw) return { campaigns: [], members: [], rolls: [] };
    const parsed = JSON.parse(raw) as Partial<LocalOnlineDb>;
    return {
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
      members: Array.isArray(parsed.members) ? parsed.members : [],
      rolls: Array.isArray(parsed.rolls) ? parsed.rolls : [],
    };
  } catch {
    return { campaigns: [], members: [], rolls: [] };
  }
}

function emitLocalBroadcast(campaignId: string, event: string): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    ch.postMessage({ campaignId, event, at: Date.now() });
    ch.close();
  } catch {
    // Ignora caso o navegador restrinja BroadcastChannel
  }
}

function writeLocalDb(db: LocalOnlineDb, notifyCampaignId?: string, event = 'sync'): void {
  try {
    window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignora erro de quota
  }
  if (notifyCampaignId) {
    emitLocalBroadcast(notifyCampaignId, event);
  }
}

export function loadSavedPlayerLink(): ActivePlayerCampaignLink | null {
  try {
    const raw = window.localStorage.getItem(PLAYER_LINK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActivePlayerCampaignLink;
    if (!parsed?.campaignId || !parsed?.memberId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePlayerLink(link: ActivePlayerCampaignLink): void {
  try {
    window.localStorage.setItem(PLAYER_LINK_KEY, JSON.stringify(link));
  } catch {
    // Ignora
  }
}

export function clearSavedPlayerLink(): void {
  try {
    window.localStorage.removeItem(PLAYER_LINK_KEY);
  } catch {
    // Ignora
  }
}

export function saveLocalDmSecret(code: string, secret: string): void {
  try {
    const raw = window.localStorage.getItem(DM_SECRETS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[normalizeCampaignCode(code)] = secret;
    window.localStorage.setItem(DM_SECRETS_KEY, JSON.stringify(map));
  } catch {
    // Ignora
  }
}

export function getLocalDmSecret(code: string): string | null {
  try {
    const raw = window.localStorage.getItem(DM_SECRETS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[normalizeCampaignCode(code)] || null;
  } catch {
    return null;
  }
}

function mapCampaignRow(row: Record<string, unknown>): Campaign {
  const combat = (row.combat_state as CombatTrackerState | undefined) || EMPTY_COMBAT_STATE;
  return {
    id: String(row.id),
    code: String(row.code),
    name: String(row.name),
    dmUserId: String(row.dm_user_id),
    combatState: {
      active: Boolean(combat.active),
      round: typeof combat.round === 'number' ? Math.max(1, combat.round) : 1,
      turnIndex: typeof combat.turnIndex === 'number' ? Math.max(0, combat.turnIndex) : 0,
      combatants: Array.isArray(combat.combatants) ? combat.combatants : [],
    },
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapMemberRow(row: Record<string, unknown>): CampaignMember {
  return {
    id: String(row.id),
    campaignId: String(row.campaign_id),
    userId: String(row.user_id),
    playerName: String(row.player_name || ''),
    sheetId: String(row.sheet_id || ''),
    sheetData: row.sheet_data as CharacterSheet,
    lastEditorRole: row.last_editor_role === 'dm' ? 'dm' : 'player',
    onlineAt: String(row.online_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapRollRow(row: Record<string, unknown>): CampaignRollEntry {
  return {
    id: String(row.id),
    campaignId: String(row.campaign_id),
    memberId: row.member_id ? String(row.member_id) : null,
    userId: String(row.user_id),
    characterName: String(row.character_name || 'Aventureiro'),
    senderRole: row.sender_role === 'dm' ? 'dm' : 'player',
    rollData: row.roll_data as RollResult,
    isSecret: Boolean(row.is_secret),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

const OAUTH_RETURN_KEY = 'codice_oauth_return_route_v1';

export function consumeOAuthReturnRoute(): 'dm' | null {
  try {
    const val = window.sessionStorage.getItem(OAUTH_RETURN_KEY);
    if (val === 'dm') {
      window.sessionStorage.removeItem(OAUTH_RETURN_KEY);
      return 'dm';
    }
    return null;
  } catch {
    return null;
  }
}

export async function getExistingAuthSession(): Promise<DmAccountInfo | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      userId: getLocalUserId(),
      email: null,
      isAnonymous: true,
    };
  }
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) return null;
  return {
    userId: data.session.user.id,
    email: data.session.user.email ?? null,
    isAnonymous: Boolean(data.session.user.is_anonymous),
  };
}

export function subscribeToAuthChanges(
  onChange: (account: DmAccountInfo | null) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (!session?.user) {
      onChange(null);
      return;
    }
    onChange({
      userId: session.user.id,
      email: session.user.email ?? null,
      isAnonymous: Boolean(session.user.is_anonymous),
    });
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

export async function ensureAuthSession(): Promise<DmAccountInfo> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      userId: getLocalUserId(),
      email: null,
      isAnonymous: true,
    };
  }

  const { data: existing } = await supabase.auth.getSession();
  if (existing.session?.user) {
    return {
      userId: existing.session.user.id,
      email: existing.session.user.email ?? null,
      isAnonymous: Boolean(existing.session.user.is_anonymous),
    };
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    throw new Error(
      error?.message ||
        'Não foi possível iniciar sessão anônima no Supabase. Habilite Anonymous Sign-Ins no painel do Supabase.'
    );
  }

  return {
    userId: data.user.id,
    email: data.user.email ?? null,
    isAnonymous: Boolean(data.user.is_anonymous),
  };
}

export async function signInDmWithEmail(email: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Configure o Supabase (.env) para ativar login por e-mail.');
  }
  const clean = email.trim();
  if (!clean) throw new Error('Informe um e-mail válido.');
  try {
    window.sessionStorage.setItem(OAUTH_RETURN_KEY, 'dm');
  } catch {
    // Ignora
  }
  const redirectTo = `${window.location.origin}${window.location.pathname}#/mestre`;
  const { error } = await supabase.auth.signInWithOtp({
    email: clean,
    options: { emailRedirectTo: redirectTo },
  });
  if (error) throw new Error(error.message);
}

export async function signInDmWithGoogle(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Configure o Supabase (.env) para ativar login com Google.');
  }
  try {
    window.sessionStorage.setItem(OAUTH_RETURN_KEY, 'dm');
  } catch {
    // Ignora
  }
  const redirectTo = `${window.location.origin}${window.location.pathname}#/mestre`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  if (error) throw new Error(error.message);
}

export async function signOutDm(): Promise<DmAccountInfo | null> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  return getExistingAuthSession();
}

export async function createCampaign(
  name: string
): Promise<{ campaign: Campaign; dmSecretKey: string }> {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Informe um nome para a campanha.');

  const account = await ensureAuthSession();
  const code = generateRoomCode();
  const dmSecretKey = generateDmSecretKey();
  const dmSecretHash = await hashDmSecret(dmSecretKey);
  const supabase = getSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    const now = new Date().toISOString();
    const campaign: Campaign = {
      id: generateId('camp'),
      code,
      name: cleanName,
      dmUserId: account.userId,
      combatState: { ...EMPTY_COMBAT_STATE, combatants: [] },
      createdAt: now,
      updatedAt: now,
    };
    db.campaigns.unshift({ ...campaign, dmSecretHash });
    writeLocalDb(db, campaign.id, 'campaign_created');
    saveLocalDmSecret(code, dmSecretKey);
    return { campaign, dmSecretKey };
  }

  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      code,
      name: cleanName,
      dm_user_id: account.userId,
      dm_secret_hash: dmSecretHash,
      combat_state: EMPTY_COMBAT_STATE,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Erro ao criar campanha no Supabase.');
  }

  const campaign = mapCampaignRow(data as Record<string, unknown>);
  saveLocalDmSecret(campaign.code, dmSecretKey);
  return { campaign, dmSecretKey };
}

export async function listDmCampaigns(): Promise<Campaign[]> {
  const account = await ensureAuthSession();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    return db.campaigns
      .filter((c) => c.dmUserId === account.userId)
      .map(({ dmSecretHash: _ignored, ...rest }) => rest);
  }

  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('dm_user_id', account.userId)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map((row) => mapCampaignRow(row as Record<string, unknown>));
}

export async function getCampaignByCode(code: string): Promise<Campaign | null> {
  const cleanCode = normalizeCampaignCode(code);
  if (!cleanCode) return null;
  await ensureAuthSession();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    const found = db.campaigns.find((c) => normalizeCampaignCode(c.code) === cleanCode);
    if (!found) return null;
    const { dmSecretHash: _ignored, ...rest } = found;
    return rest;
  }

  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('code', cleanCode)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapCampaignRow(data as Record<string, unknown>) : null;
}

export async function claimCampaignWithSecret(
  code: string,
  secretKey: string
): Promise<Campaign> {
  const cleanCode = normalizeCampaignCode(code);
  if (!cleanCode || !secretKey.trim()) {
    throw new Error('Informe o código da campanha e a Chave do Mestre.');
  }
  const account = await ensureAuthSession();
  const secretHash = await hashDmSecret(secretKey);
  const supabase = getSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    const idx = db.campaigns.findIndex(
      (c) => normalizeCampaignCode(c.code) === cleanCode && c.dmSecretHash === secretHash
    );
    if (idx === -1) {
      throw new Error('Código da campanha ou Chave do Mestre inválidos.');
    }
    db.campaigns[idx] = {
      ...db.campaigns[idx],
      dmUserId: account.userId,
      updatedAt: new Date().toISOString(),
    };
    const { dmSecretHash: _ignored, ...rest } = db.campaigns[idx];
    writeLocalDb(db, rest.id, 'campaign_claimed');
    saveLocalDmSecret(rest.code, secretKey.trim().toUpperCase());
    return rest;
  }

  const { data, error } = await supabase.rpc('claim_campaign_as_dm', {
    p_code: cleanCode,
    p_secret_hash: secretHash,
  });
  if (error || !data) {
    throw new Error(error?.message || 'Não foi possível recuperar a campanha com essa chave.');
  }
  const campaign = mapCampaignRow(data as Record<string, unknown>);
  saveLocalDmSecret(campaign.code, secretKey.trim().toUpperCase());
  return campaign;
}

export async function deleteCampaign(campaignId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    db.campaigns = db.campaigns.filter((c) => c.id !== campaignId);
    db.members = db.members.filter((m) => m.campaignId !== campaignId);
    db.rolls = db.rolls.filter((r) => r.campaignId !== campaignId);
    writeLocalDb(db, campaignId, 'campaign_deleted');
    return;
  }

  const { error } = await supabase.from('campaigns').delete().eq('id', campaignId);
  if (error) throw new Error(error.message);
}

export async function updateCampaignCombatState(
  campaignId: string,
  combatState: CombatTrackerState
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    db.campaigns = db.campaigns.map((c) =>
      c.id === campaignId ? { ...c, combatState, updatedAt: new Date().toISOString() } : c
    );
    writeLocalDb(db, campaignId, 'combat_updated');
    return;
  }

  const { error } = await supabase
    .from('campaigns')
    .update({ combat_state: combatState })
    .eq('id', campaignId);
  if (error) throw new Error(error.message);
}

export async function joinCampaignAsPlayer(
  code: string,
  playerName: string,
  sheet: CharacterSheet
): Promise<{ campaign: Campaign; member: CampaignMember; link: ActivePlayerCampaignLink }> {
  const campaign = await getCampaignByCode(code);
  if (!campaign) {
    throw new Error(`Nenhuma campanha encontrada com o código "${normalizeCampaignCode(code)}".`);
  }

  const account = await ensureAuthSession();
  const cleanPlayerName = playerName.trim() || sheet.profile.name.trim() || 'Jogador';
  const now = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    const existingIdx = db.members.findIndex(
      (m) =>
        m.campaignId === campaign.id &&
        m.userId === account.userId &&
        m.sheetId === sheet.id
    );
    let member: CampaignMember;
    if (existingIdx >= 0) {
      member = {
        ...db.members[existingIdx],
        playerName: cleanPlayerName,
        sheetData: sheet,
        lastEditorRole: 'player',
        onlineAt: now,
        updatedAt: now,
      };
      db.members[existingIdx] = member;
    } else {
      member = {
        id: generateId('mem'),
        campaignId: campaign.id,
        userId: account.userId,
        playerName: cleanPlayerName,
        sheetId: sheet.id,
        sheetData: sheet,
        lastEditorRole: 'player',
        onlineAt: now,
        updatedAt: now,
      };
      db.members.push(member);
    }
    writeLocalDb(db, campaign.id, 'member_joined');
    const link: ActivePlayerCampaignLink = {
      campaignId: campaign.id,
      campaignCode: campaign.code,
      campaignName: campaign.name,
      memberId: member.id,
      sheetId: sheet.id,
      playerName: cleanPlayerName,
    };
    savePlayerLink(link);
    return { campaign, member, link };
  }

  const { data, error } = await supabase
    .from('campaign_members')
    .upsert(
      {
        campaign_id: campaign.id,
        user_id: account.userId,
        player_name: cleanPlayerName,
        sheet_id: sheet.id,
        sheet_data: sheet,
        last_editor_role: 'player',
        online_at: now,
      },
      { onConflict: 'campaign_id,user_id,sheet_id' }
    )
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Não foi possível entrar na campanha.');
  }

  const member = mapMemberRow(data as Record<string, unknown>);
  const link: ActivePlayerCampaignLink = {
    campaignId: campaign.id,
    campaignCode: campaign.code,
    campaignName: campaign.name,
    memberId: member.id,
    sheetId: sheet.id,
    playerName: cleanPlayerName,
  };
  savePlayerLink(link);
  return { campaign, member, link };
}

export async function syncMemberSheet(
  memberId: string,
  sheet: CharacterSheet,
  editorRole: 'player' | 'dm'
): Promise<void> {
  const now = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    let targetCampaignId: string | undefined;
    db.members = db.members.map((m) => {
      if (m.id === memberId) {
        targetCampaignId = m.campaignId;
        return {
          ...m,
          sheetData: sheet,
          lastEditorRole: editorRole,
          onlineAt: editorRole === 'player' ? now : m.onlineAt,
          updatedAt: now,
        };
      }
      return m;
    });
    if (targetCampaignId) {
      writeLocalDb(db, targetCampaignId, 'member_updated');
    }
    return;
  }

  const payload: Record<string, unknown> = {
    sheet_data: sheet,
    last_editor_role: editorRole,
  };
  if (editorRole === 'player') {
    payload.online_at = now;
  }

  const { error } = await supabase
    .from('campaign_members')
    .update(payload)
    .eq('id', memberId);

  if (error) throw new Error(error.message);
}

export async function removeCampaignMember(memberId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    const target = db.members.find((m) => m.id === memberId);
    db.members = db.members.filter((m) => m.id !== memberId);
    writeLocalDb(db, target?.campaignId, 'member_removed');
    return;
  }
  const { error } = await supabase.from('campaign_members').delete().eq('id', memberId);
  if (error) throw new Error(error.message);
}

export async function listCampaignMembers(campaignId: string): Promise<CampaignMember[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    return db.members
      .filter((m) => m.campaignId === campaignId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  const { data, error } = await supabase
    .from('campaign_members')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map((row) => mapMemberRow(row as Record<string, unknown>));
}

export async function publishCampaignRoll(params: {
  campaignId: string;
  memberId?: string | null;
  characterName: string;
  senderRole: 'player' | 'dm';
  rollData: RollResult;
  isSecret?: boolean;
}): Promise<CampaignRollEntry> {
  const account = await ensureAuthSession();
  const now = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    const entry: CampaignRollEntry = {
      id: generateId('roll'),
      campaignId: params.campaignId,
      memberId: params.memberId ?? null,
      userId: account.userId,
      characterName: params.characterName || (params.senderRole === 'dm' ? 'Mestre' : 'Aventureiro'),
      senderRole: params.senderRole,
      rollData: params.rollData,
      isSecret: Boolean(params.isSecret),
      createdAt: now,
    };
    db.rolls.unshift(entry);
    // Mantém histórico local leve (últimas 120 rolagens por campanha)
    db.rolls = db.rolls.slice(0, 240);
    writeLocalDb(db, params.campaignId, 'roll_added');
    return entry;
  }

  const { data, error } = await supabase
    .from('campaign_rolls')
    .insert({
      campaign_id: params.campaignId,
      member_id: params.memberId ?? null,
      user_id: account.userId,
      character_name: params.characterName || (params.senderRole === 'dm' ? 'Mestre' : 'Aventureiro'),
      sender_role: params.senderRole,
      roll_data: params.rollData,
      is_secret: Boolean(params.isSecret),
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Erro ao registrar rolagem na campanha.');
  }
  return mapRollRow(data as Record<string, unknown>);
}

export async function listCampaignRolls(
  campaignId: string,
  viewerRole: 'dm' | 'player',
  limit = 60
): Promise<CampaignRollEntry[]> {
  const account = await ensureAuthSession();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    return db.rolls
      .filter((r) => {
        if (r.campaignId !== campaignId) return false;
        if (!r.isSecret) return true;
        return viewerRole === 'dm' || r.userId === account.userId;
      })
      .slice(0, limit);
  }

  const { data, error } = await supabase
    .from('campaign_rolls')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data || [])
    .map((row) => mapRollRow(row as Record<string, unknown>))
    .filter((r) => !r.isSecret || viewerRole === 'dm' || r.userId === account.userId);
}

export function subscribeToCampaign(
  campaignId: string,
  onSyncNeeded: () => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        channel.onmessage = (ev: MessageEvent) => {
          if (ev.data?.campaignId === campaignId) {
            onSyncNeeded();
          }
        };
      } catch {
        channel = null;
      }
    }
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === LOCAL_DB_KEY) {
        onSyncNeeded();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      channel?.close();
      window.removeEventListener('storage', onStorage);
    };
  }

  const realtimeChannel = supabase
    .channel(`campaign_live_${campaignId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'campaigns',
        filter: `id=eq.${campaignId}`,
      },
      () => onSyncNeeded()
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'campaign_members',
        filter: `campaign_id=eq.${campaignId}`,
      },
      () => onSyncNeeded()
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'campaign_rolls',
        filter: `campaign_id=eq.${campaignId}`,
      },
      () => onSyncNeeded()
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(realtimeChannel);
  };
}

export function isOnlineCloudEnabled(): boolean {
  return isSupabaseConfigured();
}
