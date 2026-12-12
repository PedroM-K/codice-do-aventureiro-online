import { useCallback, useEffect, useState } from 'react';
import type { CharacterSheet, RollResult } from '../types/dnd';
import type {
  Campaign,
  CampaignMember,
  CampaignRollEntry,
  CombatTrackerState,
  DmAccountInfo,
} from '../types/campaign';
import {
  claimCampaignWithSecret,
  createCampaign,
  deleteCampaign,
  getCampaignByCode,
  getExistingAuthSession,
  listCampaignMembers,
  listCampaignRolls,
  listDmCampaigns,
  publishCampaignRoll,
  removeCampaignMember,
  signInDmWithEmail,
  signInDmWithGoogle,
  signOutDm,
  subscribeToAuthChanges,
  subscribeToCampaign,
  syncMemberSheet,
  updateCampaignCombatState,
} from '../services/campaignService';
import { executeLongRest, executeShortRest, rollDiceWithMode } from '../utils/dndRules';

interface UseDmCampaignOptions {
  campaignCode?: string;
  onNotify: (text: string, type?: 'error' | 'info') => void;
}

export function useDmCampaign({ campaignCode, onNotify }: UseDmCampaignOptions) {
  const [account, setAccount] = useState<DmAccountInfo | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);
  const [members, setMembers] = useState<CampaignMember[]>([]);
  const [rolls, setRolls] = useState<CampaignRollEntry[]>([]);
  const [secretRollMode, setSecretRollMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const acc = await getExistingAuthSession();
      setAccount(acc);
      if (acc) {
        const list = await listDmCampaigns();
        setCampaigns(list);
      } else {
        setCampaigns([]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao carregar painel do Mestre.';
      onNotify(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [onNotify]);

  const loadActiveCampaignData = useCallback(
    async (code: string) => {
      try {
        const camp = await getCampaignByCode(code);
        setActiveCampaign(camp);
        if (!camp) {
          setMembers([]);
          setRolls([]);
          return;
        }
        const [memList, rollList] = await Promise.all([
          listCampaignMembers(camp.id),
          listCampaignRolls(camp.id, 'dm', 80),
        ]);
        setMembers(memList);
        setRolls(rollList);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao atualizar dados da campanha.';
        onNotify(msg, 'error');
      } finally {
        setIsLoading(false);
      }
    },
    [onNotify]
  );

  useEffect(() => {
    let active = true;
    const syncAuth = async () => {
      try {
        const acc = await getExistingAuthSession();
        if (!active) return;
        setAccount(acc);
        if (acc) {
          const list = await listDmCampaigns();
          if (!active) return;
          setCampaigns(list);
        } else {
          setCampaigns([]);
        }
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Erro ao carregar painel do Mestre.';
        onNotify(msg, 'error');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void syncAuth();

    const unsubscribeAuth = subscribeToAuthChanges((nextAccount) => {
      if (!active) return;
      setAccount(nextAccount);
      if (nextAccount) {
        void listDmCampaigns().then((list) => {
          if (active) setCampaigns(list);
        });
      } else {
        setCampaigns([]);
      }
    });

    return () => {
      active = false;
      unsubscribeAuth();
    };
  }, [onNotify]);

  useEffect(() => {
    if (!campaignCode) {
      return;
    }
    let active = true;
    void (async () => {
      try {
        const camp = await getCampaignByCode(campaignCode);
        if (!active) return;
        setActiveCampaign(camp);
        if (!camp) {
          setMembers([]);
          setRolls([]);
          return;
        }
        const [memList, rollList] = await Promise.all([
          listCampaignMembers(camp.id),
          listCampaignRolls(camp.id, 'dm', 80),
        ]);
        if (!active) return;
        setMembers(memList);
        setRolls(rollList);
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Erro ao atualizar dados da campanha.';
        onNotify(msg, 'error');
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [campaignCode, onNotify]);

  // Assinatura Realtime da campanha aberta
  useEffect(() => {
    if (!activeCampaign) return;
    const unsubscribe = subscribeToCampaign(activeCampaign.id, () => {
      void loadActiveCampaignData(activeCampaign.code);
    });
    return () => {
      unsubscribe();
    };
  }, [activeCampaign, loadActiveCampaignData]);

  const handleCreateCampaign = useCallback(
    async (name: string) => {
      setIsBusy(true);
      try {
        const result = await createCampaign(name);
        setCampaigns((prev) => [result.campaign, ...prev]);
        onNotify(`Campanha "${result.campaign.name}" criada! Código: ${result.campaign.code}`);
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao criar campanha.';
        onNotify(msg, 'error');
        throw err;
      } finally {
        setIsBusy(false);
      }
    },
    [onNotify]
  );

  const handleRecoverCampaign = useCallback(
    async (code: string, secretKey: string) => {
      setIsBusy(true);
      try {
        const camp = await claimCampaignWithSecret(code, secretKey);
        await loadDashboard();
        onNotify(`Campanha "${camp.name}" recuperada com sucesso!`);
        return camp;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Chave ou código inválido.';
        onNotify(msg, 'error');
        throw err;
      } finally {
        setIsBusy(false);
      }
    },
    [loadDashboard, onNotify]
  );

  const handleDeleteCampaign = useCallback(
    async (campaignId: string) => {
      setIsBusy(true);
      try {
        await deleteCampaign(campaignId);
        setCampaigns((prev) => prev.filter((c) => c.id !== campaignId));
        setActiveCampaign((prev) => (prev?.id === campaignId ? null : prev));
        onNotify('Campanha excluída.');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao excluir campanha.';
        onNotify(msg, 'error');
      } finally {
        setIsBusy(false);
      }
    },
    [onNotify]
  );

  const updateMemberSheet = useCallback(
    async (memberId: string, updater: (prev: CharacterSheet) => CharacterSheet) => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return;
      const nextSheet: CharacterSheet = {
        ...updater(target.sheetData),
        updatedAt: Date.now(),
      };
      // Atualização otimista imediata na tela do Mestre
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? {
                ...m,
                sheetData: nextSheet,
                lastEditorRole: 'dm',
                updatedAt: new Date().toISOString(),
              }
            : m
        )
      );
      try {
        await syncMemberSheet(memberId, nextSheet, 'dm');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao salvar alteração na ficha.';
        onNotify(msg, 'error');
      }
    },
    [members, onNotify]
  );

  const applyGroupRest = useCallback(
    async (kind: 'short' | 'long') => {
      if (members.length === 0) return;
      setIsBusy(true);
      try {
        await Promise.all(
          members.map((m) => {
            const next =
              kind === 'long'
                ? executeLongRest(m.sheetData)
                : executeShortRest(m.sheetData).updatedSheet;
            return syncMemberSheet(m.id, next, 'dm');
          })
        );
        if (activeCampaign) {
          await loadActiveCampaignData(activeCampaign.code);
        }
        onNotify(
          kind === 'long'
            ? 'Descanso Longo aplicado a todos os jogadores da campanha!'
            : 'Descanso Curto aplicado a todos os jogadores da campanha!'
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao aplicar descanso em grupo.';
        onNotify(msg, 'error');
      } finally {
        setIsBusy(false);
      }
    },
    [activeCampaign, loadActiveCampaignData, members, onNotify]
  );

  const kickMember = useCallback(
    async (memberId: string) => {
      try {
        await removeCampaignMember(memberId);
        setMembers((prev) => prev.filter((m) => m.id !== memberId));
        onNotify('Jogador removido da campanha.');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao remover jogador.';
        onNotify(msg, 'error');
      }
    },
    [onNotify]
  );

  const rollDmDie = useCallback(
    async (sides: number, isSecret: boolean) => {
      if (!activeCampaign) return;
      const { chosen, rolls: rolled } = rollDiceWithMode(sides, 'normal');
      const rollResult: RollResult = {
        id: `dmroll_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        skillName: `Rolagem do Mestre (d${sides})`,
        abilityName: 'DADO',
        naturalRoll: chosen,
        rolls: rolled,
        dieSides: sides,
        mode: 'normal',
        rollKind: 'dice',
        modifier: 0,
        total: chosen,
        isNat20: sides === 20 && chosen === 20,
        isNat1: sides === 20 && chosen === 1,
        timestamp: Date.now(),
      };
      try {
        const entry = await publishCampaignRoll({
          campaignId: activeCampaign.id,
          characterName: 'Mestre',
          senderRole: 'dm',
          rollData: rollResult,
          isSecret,
        });
        setRolls((prev) => [entry, ...prev.filter((r) => r.id !== entry.id)]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao registrar rolagem.';
        onNotify(msg, 'error');
      }
    },
    [activeCampaign, onNotify]
  );

  const updateCombatState = useCallback(
    async (updater: (prev: CombatTrackerState) => CombatTrackerState) => {
      if (!activeCampaign) return;
      const next = updater(activeCampaign.combatState);
      setActiveCampaign((prev) => (prev ? { ...prev, combatState: next } : prev));
      try {
        await updateCampaignCombatState(activeCampaign.id, next);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao atualizar combate.';
        onNotify(msg, 'error');
      }
    },
    [activeCampaign, onNotify]
  );

  const handleSignInEmail = useCallback(
    async (email: string) => {
      setIsBusy(true);
      try {
        await signInDmWithEmail(email);
        onNotify('Link mágico enviado para o seu e-mail! Abra-o para vincular sua conta.');
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Erro ao enviar e-mail.', 'error');
      } finally {
        setIsBusy(false);
      }
    },
    [onNotify]
  );

  const handleSignInGoogle = useCallback(async () => {
    setIsBusy(true);
    try {
      await signInDmWithGoogle();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao entrar com Google.', 'error');
      setIsBusy(false);
    }
  }, [onNotify]);

  const handleSignOut = useCallback(async () => {
    setIsBusy(true);
    try {
      const nextAcc = await signOutDm();
      setAccount(nextAcc);
      await loadDashboard();
      onNotify('Sessão encerrada.');
    } finally {
      setIsBusy(false);
    }
  }, [loadDashboard, onNotify]);

  return {
    account,
    campaigns,
    activeCampaign: campaignCode ? activeCampaign : null,
    members: campaignCode ? members : [],
    rolls: campaignCode ? rolls : [],
    secretRollMode,
    isLoading,
    isBusy,
    setSecretRollMode,
    handleCreateCampaign,
    handleRecoverCampaign,
    handleDeleteCampaign,
    updateMemberSheet,
    applyGroupRest,
    kickMember,
    rollDmDie,
    updateCombatState,
    handleSignInEmail,
    handleSignInGoogle,
    handleSignOut,
    refreshDashboard: loadDashboard,
  };
}
