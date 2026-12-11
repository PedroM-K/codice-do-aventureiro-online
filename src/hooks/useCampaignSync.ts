import { useCallback, useEffect, useRef, useState } from 'react';
import type { CharacterSheet, RollResult } from '../types/dnd';
import type { ActivePlayerCampaignLink, CampaignRollEntry } from '../types/campaign';
import {
  clearSavedPlayerLink,
  getCampaignByCode,
  joinCampaignAsPlayer,
  listCampaignMembers,
  listCampaignRolls,
  loadSavedPlayerLink,
  publishCampaignRoll,
  removeCampaignMember,
  subscribeToCampaign,
  syncMemberSheet,
} from '../services/campaignService';

interface UseCampaignSyncOptions {
  activeSheet: CharacterSheet | null;
  onRemoteSheetUpdate: (sheet: CharacterSheet) => void;
  onNotify: (text: string, type?: 'error' | 'info') => void;
}

export function useCampaignSync({
  activeSheet,
  onRemoteSheetUpdate,
  onNotify,
}: UseCampaignSyncOptions) {
  const [activeLink, setActiveLink] = useState<ActivePlayerCampaignLink | null>(() =>
    loadSavedPlayerLink()
  );
  const [tableRolls, setTableRolls] = useState<CampaignRollEntry[]>([]);
  const [secretRollMode, setSecretRollMode] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const lastAppliedDmUpdateRef = useRef<string>('');
  const suppressNextPushRef = useRef<boolean>(false);
  const lastPushedSnapshotRef = useRef<string>('');
  const onRemoteSheetUpdateRef = useRef(onRemoteSheetUpdate);
  const onNotifyRef = useRef(onNotify);

  useEffect(() => {
    onRemoteSheetUpdateRef.current = onRemoteSheetUpdate;
    onNotifyRef.current = onNotify;
  }, [onRemoteSheetUpdate, onNotify]);

  const refreshFromCampaign = useCallback(async (link: ActivePlayerCampaignLink) => {
    try {
      const [campaign, members, rolls] = await Promise.all([
        getCampaignByCode(link.campaignCode),
        listCampaignMembers(link.campaignId),
        listCampaignRolls(link.campaignId, 'player', 60),
      ]);

      if (!campaign) {
        clearSavedPlayerLink();
        setActiveLink(null);
        setTableRolls([]);
        onNotifyRef.current('A campanha foi encerrada pelo Mestre.', 'info');
        return;
      }

      setTableRolls(rolls);

      const mine = members.find((m) => m.id === link.memberId);
      if (
        mine &&
        mine.lastEditorRole === 'dm' &&
        mine.updatedAt &&
        mine.updatedAt !== lastAppliedDmUpdateRef.current
      ) {
        lastAppliedDmUpdateRef.current = mine.updatedAt;
        suppressNextPushRef.current = true;
        lastPushedSnapshotRef.current = JSON.stringify(mine.sheetData);
        onRemoteSheetUpdateRef.current(mine.sheetData);
        onNotifyRef.current('O Mestre atualizou sua ficha em tempo real.', 'info');
      }
    } catch {
      // Silencioso em falhas transitórias de rede
    }
  }, []);

  // Assina atualizações em tempo real da campanha conectada
  useEffect(() => {
    if (!activeLink) {
      return;
    }

    let cancelled = false;
    const syncNow = () => {
      if (!cancelled) {
        void refreshFromCampaign(activeLink);
      }
    };
    syncNow();
    const unsubscribe = subscribeToCampaign(activeLink.campaignId, syncNow);

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeLink, refreshFromCampaign]);

  // Envia edições locais da ficha vinculada para a campanha (com debounce)
  useEffect(() => {
    if (!activeLink || !activeSheet || activeSheet.id !== activeLink.sheetId) return;

    const snapshot = JSON.stringify(activeSheet);
    if (suppressNextPushRef.current) {
      suppressNextPushRef.current = false;
      lastPushedSnapshotRef.current = snapshot;
      return;
    }
    if (snapshot === lastPushedSnapshotRef.current) return;

    const timer = window.setTimeout(() => {
      lastPushedSnapshotRef.current = snapshot;
      void syncMemberSheet(activeLink.memberId, activeSheet, 'player').catch(() => {
        // Próxima alteração tentará sincronizar novamente
      });
    }, 550);

    return () => window.clearTimeout(timer);
  }, [activeLink, activeSheet]);

  const joinCampaign = useCallback(
    async (code: string, playerName: string, sheet: CharacterSheet) => {
      setIsBusy(true);
      try {
        const { campaign, link } = await joinCampaignAsPlayer(code, playerName, sheet);
        lastPushedSnapshotRef.current = JSON.stringify(sheet);
        setActiveLink(link);
        onNotifyRef.current(`Conectado à campanha "${campaign.name}" (${campaign.code}).`);
        return link;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Não foi possível entrar na campanha.';
        onNotifyRef.current(msg, 'error');
        throw err;
      } finally {
        setIsBusy(false);
      }
    },
    []
  );

  const leaveCampaign = useCallback(async () => {
    if (!activeLink) return;
    setIsBusy(true);
    try {
      await removeCampaignMember(activeLink.memberId).catch(() => undefined);
      clearSavedPlayerLink();
      setActiveLink(null);
      setTableRolls([]);
      onNotifyRef.current('Você saiu da campanha online. Sua ficha continua salva localmente.');
    } finally {
      setIsBusy(false);
    }
  }, [activeLink]);

  const sendRollToCampaign = useCallback(
    async (roll: RollResult, overrideSecret?: boolean) => {
      if (!activeLink) return;
      const isSecret = overrideSecret ?? secretRollMode;
      const charName =
        activeSheet?.profile.name.trim() || activeLink.playerName || 'Aventureiro';
      try {
        await publishCampaignRoll({
          campaignId: activeLink.campaignId,
          memberId: activeLink.memberId,
          characterName: charName,
          senderRole: 'player',
          rollData: roll,
          isSecret,
        });
      } catch {
        // Não interrompe a rolagem local se falhar o envio
      }
    },
    [activeLink, activeSheet, secretRollMode]
  );

  return {
    activeLink,
    tableRolls: activeLink ? tableRolls : [],
    secretRollMode,
    isBusy,
    setSecretRollMode,
    joinCampaign,
    leaveCampaign,
    sendRollToCampaign,
  };
}
