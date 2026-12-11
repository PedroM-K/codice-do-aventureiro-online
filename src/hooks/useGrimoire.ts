import { useState, useEffect, useRef, useCallback } from 'react';
import type {
  AbilityName,
  ActiveTab,
  CharacterSheet,
  RollMode,
  RollResult,
  SkillDefinition,
  ThemeMode,
} from '../types/dnd';
import {
  clearAllLocalData,
  initStorage,
  saveSheetToDB,
  deleteSheetFromDB,
  saveMetaToDB,
  validateImportedSheet,
} from '../db/indexedDb';
import { createNewCharacterSheet } from '../constants/defaultSheet';
import { reconcileAutoFeatures } from '../constants/srd2024Data';
import {
  calcAbilityModifier,
  calcExhaustionD20Penalty,
  calcInitiativeTotal,
  calcProficiencyBonus,
  calcSavingThrowTotal,
  calcSheetD20Options,
  calcSkillTotal,
  rollDiceWithMode,
} from '../utils/dndRules';
import type { GrimoireNotice } from '../components/common/GrimoireNoticeToast';

type LastRollSource =
  | { kind: 'skill'; skill: SkillDefinition }
  | { kind: 'ability'; ability: AbilityName }
  | { kind: 'saving-throw'; ability: AbilityName }
  | { kind: 'initiative' }
  | { kind: 'dice'; dieSides: number };

const ABILITY_FULL_NAMES: Record<AbilityName, string> = {
  FOR: 'Força',
  DES: 'Destreza',
  CON: 'Constituição',
  INT: 'Inteligência',
  SAB: 'Sabedoria',
  CAR: 'Carisma',
};

export interface UseGrimoireOptions {
  onRollCreated?: (roll: RollResult) => void;
}

export function useGrimoire(options?: UseGrimoireOptions) {
  const onRollCreatedRef = useRef(options?.onRollCreated);
  useEffect(() => {
    onRollCreatedRef.current = options?.onRollCreated;
  }, [options?.onRollCreated]);
  const [sheets, setSheets] = useState<CharacterSheet[]>([]);
  const [activeSheetId, setActiveSheetId] = useState<string>('');
  const [theme, setThemeState] = useState<ThemeMode>('editorial-light');
  const [activeTab, setActiveTabState] = useState<ActiveTab>('profile');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSheetDrawerOpen, setIsSheetDrawerOpen] = useState(false);
  const [notice, setNotice] = useState<GrimoireNotice | null>(null);

  const [diceHistory, setDiceHistory] = useState<RollResult[]>([]);
  const [currentRoll, setCurrentRoll] = useState<RollResult | null>(null);
  const [isDiceModalOpen, setIsDiceModalOpen] = useState(false);

  const debounceTimerRef = useRef<number | null>(null);
  const pendingSheetRef = useRef<CharacterSheet | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const lastRollSourceRef = useRef<LastRollSource | null>(null);

  const showNotice = useCallback((text: string, type: 'error' | 'info' = 'info') => {
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    const id = Date.now();
    setNotice({ id, type, text });
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice((cur) => (cur?.id === id ? null : cur));
    }, 4500);
  }, []);

  const dismissNotice = useCallback(() => {
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    setNotice(null);
  }, []);

  const flushPendingSave = useCallback(async () => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const pending = pendingSheetRef.current;
    if (pending) {
      pendingSheetRef.current = null;
      await saveSheetToDB(pending);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    initStorage().then(({ sheets: loadedSheets, activeSheetId: activeId, theme: loadedTheme, activeTab: loadedTab }) => {
      if (mounted) {
        setSheets(loadedSheets);
        setActiveSheetId(activeId);
        setThemeState(loadedTheme);
        if (loadedTab) {
          setActiveTabState(loadedTab);
        }
        document.documentElement.setAttribute('data-theme', loadedTheme);
        setIsLoaded(true);
      }
    });

    const handlePageHide = () => {
      void flushPendingSave();
    };
    window.addEventListener('beforeunload', handlePageHide);
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingSave();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      mounted = false;
      window.removeEventListener('beforeunload', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibility);
      void flushPendingSave();
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, [flushPendingSave]);

  const activeSheet = sheets.find((s) => s.id === activeSheetId) || sheets[0] || null;

  const setActiveTab = useCallback(
    (newTab: ActiveTab) => {
      setActiveTabState(newTab);
      if (activeSheetId) {
        void saveMetaToDB({ activeSheetId, theme, activeTab: newTab });
      }
    },
    [activeSheetId, theme]
  );

  const setTheme = useCallback(
    (newTheme: ThemeMode) => {
      setThemeState(newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
      if (activeSheetId) {
        void saveMetaToDB({ activeSheetId, theme: newTheme, activeTab });
      }
    },
    [activeSheetId, activeTab]
  );

  const updateActiveSheet = useCallback(
    (updater: (prev: CharacterSheet) => CharacterSheet) => {
      if (!activeSheetId) return;

      setSheets((prevSheets) => {
        let targetSheet: CharacterSheet | undefined;
        const nextSheets = prevSheets.map((s) => {
          if (s.id === activeSheetId) {
            const rawUpdated = updater(s);
            const needsFeatureReconcile =
              rawUpdated.profile.characterClass !== s.profile.characterClass ||
              rawUpdated.profile.subclass !== s.profile.subclass ||
              rawUpdated.profile.classes !== s.profile.classes ||
              rawUpdated.profile.level !== s.profile.level ||
              rawUpdated.profile.race !== s.profile.race ||
              rawUpdated.profile.originFeat !== s.profile.originFeat ||
              rawUpdated.profile.feats !== s.profile.feats ||
              rawUpdated.abilities !== s.abilities ||
              rawUpdated.inventory !== s.inventory ||
              rawUpdated.overrideProficiencyBonus !== s.overrideProficiencyBonus ||
              rawUpdated.dismissedAutoFeatureIds !== s.dismissedAutoFeatureIds;
            const updated = needsFeatureReconcile ? reconcileAutoFeatures(rawUpdated) : rawUpdated;
            targetSheet = {
              ...updated,
              updatedAt: Date.now(),
            };
            return targetSheet;
          }
          return s;
        });

        if (targetSheet) {
          pendingSheetRef.current = targetSheet;
          if (debounceTimerRef.current) {
            window.clearTimeout(debounceTimerRef.current);
          }
          debounceTimerRef.current = window.setTimeout(() => {
            debounceTimerRef.current = null;
            const pending = pendingSheetRef.current;
            if (pending) {
              pendingSheetRef.current = null;
              void saveSheetToDB(pending);
            }
          }, 350);
        }

        return nextSheets;
      });
    },
    [activeSheetId]
  );

  const applyRemoteSheet = useCallback((remoteSheet: CharacterSheet) => {
    setSheets((prevSheets) => {
      const exists = prevSheets.some((s) => s.id === remoteSheet.id);
      if (!exists) return prevSheets;
      return prevSheets.map((s) => (s.id === remoteSheet.id ? { ...remoteSheet, updatedAt: Date.now() } : s));
    });
    void saveSheetToDB(remoteSheet);
  }, []);

  const createSheet = useCallback(async () => {
    await flushPendingSave();
    const newSheet = createNewCharacterSheet('');
    await saveSheetToDB(newSheet);
    setSheets((prev) => [newSheet, ...prev]);
    setActiveSheetId(newSheet.id);
    setActiveTabState('profile');
    await saveMetaToDB({ activeSheetId: newSheet.id, theme, activeTab: 'profile' });
    setIsSheetDrawerOpen(false);
    showNotice('Nova ficha criada no grimório.');
  }, [flushPendingSave, theme, showNotice]);

  const resetActiveSheet = useCallback(() => {
    if (!activeSheetId) return;
    updateActiveSheet((prev) => {
      const blank = createNewCharacterSheet('');
      return {
        ...blank,
        id: prev.id,
        createdAt: prev.createdAt,
        bookTheme: prev.bookTheme || blank.bookTheme,
      };
    });
    showNotice('Campos da ficha atual zerados.');
  }, [activeSheetId, updateActiveSheet, showNotice]);

  const eraseAllLocalData = useCallback(async () => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    pendingSheetRef.current = null;
    await clearAllLocalData();
    const fresh = await initStorage();
    setSheets(fresh.sheets);
    setActiveSheetId(fresh.activeSheetId);
    setThemeState(fresh.theme);
    setActiveTabState(fresh.activeTab);
    document.documentElement.setAttribute('data-theme', fresh.theme);
    setDiceHistory([]);
    setCurrentRoll(null);
    setIsDiceModalOpen(false);
    showNotice('Todos os dados locais foram apagados deste navegador.');
  }, [showNotice]);

  const switchSheet = useCallback(
    async (id: string) => {
      if (id === activeSheetId) return;
      await flushPendingSave();
      setActiveSheetId(id);
      await saveMetaToDB({ activeSheetId: id, theme, activeTab });
      setIsSheetDrawerOpen(false);
    },
    [activeSheetId, flushPendingSave, theme, activeTab]
  );

  const duplicateSheet = useCallback(
    async (id: string) => {
      await flushPendingSave();
      const source = sheets.find((s) => s.id === id);
      if (!source) return;

      const now = Date.now();
      const duplicated: CharacterSheet = {
        ...JSON.parse(JSON.stringify(source)),
        id: `sheet_${now}_${Math.random().toString(36).substring(2, 9)}`,
        createdAt: now,
        updatedAt: now,
        profile: {
          ...source.profile,
          name: source.profile.name ? `${source.profile.name} (Cópia)` : 'Ficha Clonada',
        },
      };

      await saveSheetToDB(duplicated);
      setSheets((prev) => [duplicated, ...prev]);
      setActiveSheetId(duplicated.id);
      await saveMetaToDB({ activeSheetId: duplicated.id, theme, activeTab });
      showNotice('Cópia da ficha registrada.');
    },
    [flushPendingSave, sheets, theme, activeTab, showNotice]
  );

  const deleteSheet = useCallback(
    async (id: string) => {
      if (sheets.length <= 1) {
        showNotice('Não é possível excluir a única ficha restante. Crie outra antes.', 'error');
        return;
      }

      if (pendingSheetRef.current?.id === id) {
        if (debounceTimerRef.current) {
          window.clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        pendingSheetRef.current = null;
      } else {
        await flushPendingSave();
      }

      await deleteSheetFromDB(id);
      const remaining = sheets.filter((s) => s.id !== id);
      setSheets(remaining);

      if (activeSheetId === id) {
        const nextActive = remaining[0].id;
        setActiveSheetId(nextActive);
        await saveMetaToDB({ activeSheetId: nextActive, theme, activeTab });
      }
      showNotice('Ficha removida do armazenamento local.');
    },
    [sheets, activeSheetId, flushPendingSave, theme, activeTab, showNotice]
  );

  const exportActiveSheet = useCallback(async () => {
    await flushPendingSave();
    if (!activeSheet) return;
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(activeSheet, null, 2));
    const downloadAnchor = document.createElement('a');
    const safeName = (activeSheet.profile.name || 'ficha_em_branco').toLowerCase().replace(/[^a-z0-9]/g, '_');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${safeName}_dnd5e.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showNotice('Pergaminho exportado em arquivo JSON.');
  }, [flushPendingSave, activeSheet, showNotice]);

  const importSheetFromJson = useCallback(
    async (jsonContent: string) => {
      try {
        await flushPendingSave();
        const parsed = JSON.parse(jsonContent);
        const validated = reconcileAutoFeatures(validateImportedSheet(parsed));
        await saveSheetToDB(validated);
        setSheets((prev) => [validated, ...prev]);
        setActiveSheetId(validated.id);
        await saveMetaToDB({ activeSheetId: validated.id, theme, activeTab });
        showNotice(`Ficha "${validated.profile.name || 'Sem Nome'}" importada com sucesso.`);
        return { success: true };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Erro desconhecido ao importar JSON.';
        showNotice(`Falha ao importar: ${message}`, 'error');
        return { success: false, error: message };
      }
    },
    [flushPendingSave, theme, activeTab, showNotice]
  );

  const pushRollResult = useCallback(
    (source: LastRollSource, mode: RollMode = 'normal') => {
      if (!activeSheet && source.kind !== 'dice') return;

      lastRollSourceRef.current = source;

      let skillName = 'Dado Livre';
      let abilityName: AbilityName | 'DADO' = 'DADO';
      let modifier = 0;
      let dieSides = 20;

      if (source.kind === 'skill' && activeSheet) {
        const latestSkill = activeSheet.skills.find((s) => s.id === source.skill.id) || source.skill;
        const profBonus = calcProficiencyBonus(activeSheet.profile.level, activeSheet.overrideProficiencyBonus);
        const d20Opts = calcSheetD20Options(activeSheet);
        modifier = calcSkillTotal(latestSkill, activeSheet.abilities, profBonus, d20Opts).total;
        skillName = latestSkill.name;
        abilityName = latestSkill.ability;
      } else if (source.kind === 'ability' && activeSheet) {
        const ab = activeSheet.abilities[source.ability];
        const exhPenalty = calcExhaustionD20Penalty(activeSheet.exhaustionLevel);
        modifier = calcAbilityModifier(ab?.value ?? 0, ab?.overrideModifier) + exhPenalty;
        skillName = `Teste de ${ABILITY_FULL_NAMES[source.ability]}`;
        abilityName = source.ability;
      } else if (source.kind === 'saving-throw' && activeSheet) {
        const profBonus = calcProficiencyBonus(activeSheet.profile.level, activeSheet.overrideProficiencyBonus);
        const ab = activeSheet.abilities[source.ability];
        const saveEntry = activeSheet.savingThrows?.[source.ability];
        const d20Opts = calcSheetD20Options(activeSheet);
        modifier = calcSavingThrowTotal(ab, saveEntry, profBonus, d20Opts).total;
        skillName = `Salvaguarda de ${ABILITY_FULL_NAMES[source.ability]}`;
        abilityName = source.ability;
      } else if (source.kind === 'initiative' && activeSheet) {
        const d20Opts = calcSheetD20Options(activeSheet);
        modifier = calcInitiativeTotal(activeSheet.abilities, activeSheet.initiativeOverride, d20Opts).total;
        skillName = 'Iniciativa';
        abilityName = 'DES';
      } else if (source.kind === 'dice') {
        dieSides = source.dieSides;
        skillName = `Rolagem de d${dieSides}`;
        abilityName = 'DADO';
      }

      const { chosen, rolls } = rollDiceWithMode(dieSides, mode);
      const total = chosen + modifier;

      const rollResult: RollResult = {
        id: `roll_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        skillName,
        abilityName,
        naturalRoll: chosen,
        rolls,
        dieSides,
        mode: dieSides === 20 ? mode : 'normal',
        rollKind: source.kind,
        modifier,
        total,
        isNat20: dieSides === 20 && chosen === 20,
        isNat1: dieSides === 20 && chosen === 1,
        timestamp: Date.now(),
      };

      setCurrentRoll(rollResult);
      setDiceHistory((prev) => [rollResult, ...prev].slice(0, 8));
      setIsDiceModalOpen(true);
      onRollCreatedRef.current?.(rollResult);
    },
    [activeSheet]
  );

  const rollSkill = useCallback(
    (skill: SkillDefinition, mode: RollMode = 'normal') => {
      pushRollResult({ kind: 'skill', skill }, mode);
    },
    [pushRollResult]
  );

  const rollAbility = useCallback(
    (ability: AbilityName, mode: RollMode = 'normal') => {
      pushRollResult({ kind: 'ability', ability }, mode);
    },
    [pushRollResult]
  );

  const rollSavingThrow = useCallback(
    (ability: AbilityName, mode: RollMode = 'normal') => {
      pushRollResult({ kind: 'saving-throw', ability }, mode);
    },
    [pushRollResult]
  );

  const rollInitiative = useCallback(
    (mode: RollMode = 'normal') => {
      pushRollResult({ kind: 'initiative' }, mode);
    },
    [pushRollResult]
  );

  const rollGenericDie = useCallback(
    (dieSides: number) => {
      pushRollResult({ kind: 'dice', dieSides }, 'normal');
    },
    [pushRollResult]
  );

  const openCustomRollResult = useCallback((roll: RollResult) => {
    lastRollSourceRef.current = null;
    setCurrentRoll(roll);
    setDiceHistory((prev) => [roll, ...prev].slice(0, 15));
    setIsDiceModalOpen(true);
    onRollCreatedRef.current?.(roll);
  }, []);

  const rerollCurrent = useCallback(
    (overrideMode?: RollMode) => {
      const src = lastRollSourceRef.current;
      if (!src) return;
      const mode = overrideMode ?? currentRoll?.mode ?? 'normal';
      pushRollResult(src, mode);
    },
    [currentRoll?.mode, pushRollResult]
  );

  return {
    isLoaded,
    sheets,
    activeSheetId,
    activeSheet,
    theme,
    activeTab,
    syncStatus: 'synced' as const,
    isSheetDrawerOpen,
    diceHistory,
    currentRoll,
    isDiceModalOpen,
    notice,
    showNotice,
    dismissNotice,
    setTheme,
    setActiveTab,
    setIsSheetDrawerOpen,
    setIsDiceModalOpen,
    updateActiveSheet,
    applyRemoteSheet,
    createSheet,
    resetActiveSheet,
    eraseAllLocalData,
    switchSheet,
    duplicateSheet,
    deleteSheet,
    exportActiveSheet,
    importSheetFromJson,
    rollSkill,
    rollAbility,
    rollSavingThrow,
    rollInitiative,
    rollGenericDie,
    openCustomRollResult,
    rerollCurrent,
  };
}
