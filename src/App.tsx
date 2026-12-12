import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { MotionConfig } from 'framer-motion';
import type { ActiveTab, RollResult } from './types/dnd';
import type { CampaignBackendMode } from './types/campaign';
import { DEFAULT_BOOK_THEME } from './constants/defaultSheet';
import { useGrimoire } from './hooks/useGrimoire';
import { useHashRoute } from './hooks/useHashRoute';
import { useCampaignSync } from './hooks/useCampaignSync';
import { getSupabaseClient, isSupabaseConfigured } from './services/supabaseClient';
import { consumeOAuthReturnRoute } from './services/campaignService';
import { RoleSelectionScreen } from './components/portal/RoleSelectionScreen';
import { PlayerCampaignModal } from './components/online/PlayerCampaignModal';
import { DmDashboardView } from './components/dm/DmDashboardView';
import { GrimoireFrame } from './components/layout/GrimoireFrame';
import { GrimoireTurnEngine, type TurningState } from './components/layout/GrimoireTurnEngine';
import type { GrimoireBookActions } from './components/common/GrimoireColophonControls';
import { GrimoireNoticeToast } from './components/common/GrimoireNoticeToast';
import { BaroqueCornerSvgDefs } from './components/common/GrimoireIcons';
import { ProfileTab } from './components/tabs/ProfileTab';
import { AttributesAndSkillsTab } from './components/tabs/AttributesAndSkillsTab';
import { FeaturesAndActionsTab } from './components/tabs/FeaturesAndActionsTab';
import { SpellsTab } from './components/tabs/SpellsTab';
import { InventoryTab } from './components/tabs/InventoryTab';
import { SheetManagerDrawer, type DrawerTabId } from './components/sheets/SheetManagerDrawer';
import { SkillDiceRollerModal } from './components/dice/SkillDiceRollerModal';
import { QuickBuilderModal } from './components/builder/QuickBuilderModal';
import { LegalInfoModal, type LegalTabId } from './components/legal/LegalInfoModal';
import { PrintableSheet } from './components/print/PrintableSheet';

const TAB_ORDER: ActiveTab[] = [
  'profile',
  'attributes-skills',
  'features',
  'spells',
  'inventory',
];

export const App: React.FC = () => {
  const { route, navigate } = useHashRoute();
  const backendMode: CampaignBackendMode = isSupabaseConfigured() ? 'supabase' : 'local';
  const sendRollRef = useRef<((roll: RollResult, overrideSecret?: boolean) => Promise<void>) | null>(
    null
  );

  const {
    isLoaded,
    sheets,
    activeSheetId,
    activeSheet,
    theme,
    activeTab,
    syncStatus,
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
  } = useGrimoire({
    onRollCreated: (roll) => {
      void sendRollRef.current?.(roll);
    },
  });

  const {
    activeLink,
    tableRolls,
    secretRollMode,
    isBusy: isOnlineBusy,
    setSecretRollMode,
    joinCampaign,
    leaveCampaign,
    sendRollToCampaign,
  } = useCampaignSync({
    activeSheet,
    onRemoteSheetUpdate: (remoteSheet) => {
      updateActiveSheet(() => remoteSheet);
    },
    onNotify: showNotice,
  });

  useEffect(() => {
    sendRollRef.current = sendRollToCampaign;
  }, [sendRollToCampaign]);

  // Inicializa o cliente Supabase imediatamente quando há callback OAuth (?code= ou #access_token=)
  // e redireciona uma única vez de volta ao Escudo do Mestre sem perder a sessão.
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const hasOAuthParams =
      window.location.search.includes('code=') ||
      window.location.hash.includes('access_token=');
    if (!hasOAuthParams) return;

    const returnTarget = consumeOAuthReturnRoute();
    let handled = false;
    let subscription: { unsubscribe: () => void } | null = null;

    const finalizeOAuthReturn = () => {
      if (handled) return;
      handled = true;
      subscription?.unsubscribe();
      subscription = null;

      if (window.location.search.includes('code=')) {
        const cleanUrl = `${window.location.pathname}${
          returnTarget === 'dm' ? '#/mestre' : window.location.hash || '#/mestre'
        }`;
        window.history.replaceState({}, document.title, cleanUrl);
      }
      if (returnTarget === 'dm') {
        navigate({ kind: 'dm' });
      }
    };

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        finalizeOAuthReturn();
      }
    });
    subscription = data.subscription;

    void supabase.auth.getSession().then(({ data: sessionData }) => {
      if (sessionData.session?.user) {
        finalizeOAuthReturn();
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [navigate]);

  const [isOnlineModalOpen, setIsOnlineModalOpen] = useState(
    () => route.kind === 'player' && Boolean(route.inviteCode)
  );
  const [onlineModalInitialCode, setOnlineModalInitialCode] = useState(
    () => (route.kind === 'player' && route.inviteCode ? route.inviteCode : '')
  );

  const [turningState, setTurningState] = useState<TurningState | null>(null);
  const [turnSeq, setTurnSeq] = useState(0);
  const [lastTurnDirection, setLastTurnDirection] = useState(1);
  const [openingKey, setOpeningKey] = useState(0);
  const [coverState, setCoverState] = useState<'closed' | 'opening' | 'open'>(() =>
    route.kind === 'player' && route.inviteCode ? 'open' : 'closed'
  );
  const [isQuickBuilderOpen, setIsQuickBuilderOpen] = useState(false);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalInitialTab, setLegalInitialTab] = useState<LegalTabId>('license');
  const [drawerInitialTab, setDrawerInitialTab] = useState<DrawerTabId>('sheets');
  const [isPrintMounted, setIsPrintMounted] = useState(false);
  const [mobileSubPage, setMobileSubPage] = useState<'left' | 'right'>('left');

  const routeInviteCode = route.kind === 'player' ? route.inviteCode : undefined;
  const effectiveOnlineModalOpen = isOnlineModalOpen || Boolean(routeInviteCode);
  const effectiveOnlineInitialCode = routeInviteCode || onlineModalInitialCode;

  const handleQuickOnlineRoll = useCallback(
    (sides: number, isSecret: boolean) => {
      if (isSecret !== secretRollMode) {
        setSecretRollMode(isSecret);
      }
      rollGenericDie(sides);
    },
    [rollGenericDie, secretRollMode, setSecretRollMode]
  );

  useEffect(() => {
    const onBeforePrint = () => {
      flushSync(() => setIsPrintMounted(true));
    };
    const onAfterPrint = () => {
      setIsPrintMounted(false);
    };
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, []);

  const handlePrintSheet = useCallback(() => {
    flushSync(() => setIsPrintMounted(true));
    window.print();
  }, []);

  const openDrawer = useCallback(
    (tab: DrawerTabId) => {
      setDrawerInitialTab(tab);
      setIsSheetDrawerOpen(true);
    },
    [setIsSheetDrawerOpen]
  );

  const openLegalModal = useCallback((tab: LegalTabId = 'license') => {
    setLegalInitialTab(tab);
    setIsLegalModalOpen(true);
  }, []);

  const turningStateRef = useRef<TurningState | null>(null);
  const setActiveTabRef = useRef(setActiveTab);

  useEffect(() => {
    turningStateRef.current = turningState;
  }, [turningState]);

  useEffect(() => {
    setActiveTabRef.current = setActiveTab;
  }, [setActiveTab]);

  const handleOpenCover = useCallback(() => {
    setActiveTabRef.current('profile');
    setMobileSubPage('left');
    setOpeningKey((k) => k + 1);
    setCoverState('opening');
  }, []);

  const handleCompleteOpening = useCallback(() => {
    setCoverState('open');
  }, []);

  const handleReturnToCover = useCallback(() => {
    turningStateRef.current = null;
    setTurningState(null);
    setCoverState('closed');
  }, []);

  const handleTurnComplete = useCallback(() => {
    const finished = turningStateRef.current;
    turningStateRef.current = null;
    if (finished) {
      setActiveTabRef.current(finished.toTab);
    }
    setTurningState(null);
  }, []);

  const handleTabChange = useCallback(
    (newTab: ActiveTab) => {
      if (coverState !== 'open') {
        setCoverState('open');
      }

      const currentTurn = turningStateRef.current;
      const currentOrigin = currentTurn ? currentTurn.toTab : activeTab;
      if (newTab === currentOrigin) return;

      const fromIndex = TAB_ORDER.indexOf(currentOrigin);
      const toIndex = TAB_ORDER.indexOf(newTab);
      const direction = toIndex >= fromIndex ? 1 : -1;
      const nextSeq = turnSeq + 1;

      setTurnSeq(nextSeq);
      setLastTurnDirection(direction);

      // No mobile (< 1024px) não há folha dupla 3D: aplica troca imediata mantendo animação suave de fólio
      if (typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches) {
        turningStateRef.current = null;
        setTurningState(null);
        setMobileSubPage('left');
        setActiveTab(newTab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (currentTurn) {
        setActiveTab(currentTurn.toTab);
      }

      const nextTurn: TurningState = {
        fromTab: currentOrigin,
        toTab: newTab,
        direction,
        id: nextSeq,
      };
      turningStateRef.current = nextTurn;
      setTurningState(nextTurn);
    },
    [activeTab, coverState, setActiveTab, turnSeq]
  );

  const bookActions: GrimoireBookActions = useMemo(
    () => ({
      syncStatus,
      sheetCount: sheets.length,
      isOnlineConnected: Boolean(activeLink),
      onlineCampaignCode: activeLink?.campaignCode,
      onReturnToPortal: () => navigate({ kind: 'portal' }),
      onOpenSheetDrawer: () => openDrawer('sheets'),
      onOpenColors: () => openDrawer('appearance'),
      onOpenOnlineModal: () => {
        setOnlineModalInitialCode('');
        setIsOnlineModalOpen(true);
      },
      onOpenLegal: () => openLegalModal('license'),
      onExportJson: () => {
        void exportActiveSheet();
      },
      onImportJson: async (json) => {
        await importSheetFromJson(json);
      },
    }),
    [
      syncStatus,
      sheets.length,
      activeLink,
      navigate,
      openDrawer,
      openLegalModal,
      exportActiveSheet,
      importSheetFromJson,
    ]
  );

  if (!isLoaded || !activeSheet) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0b0806]">
        <p className="font-serif italic text-xl tracking-wider text-[#e8ddc9]">
          Carregando...
        </p>
      </div>
    );
  }

  const bookTheme = activeSheet.bookTheme || DEFAULT_BOOK_THEME;

  const renderPage = (tab: ActiveTab, page: 'left' | 'right' | 'both') => {
    switch (tab) {
      case 'profile':
        return (
          <ProfileTab
            sheet={activeSheet}
            page={page}
            bookActions={bookActions}
            onUpdate={updateActiveSheet}
            onNotify={showNotice}
            onOpenBuilder={() => setIsQuickBuilderOpen(true)}
          />
        );
      case 'attributes-skills':
        return (
          <AttributesAndSkillsTab
            sheet={activeSheet}
            page={page}
            bookActions={bookActions}
            onUpdate={updateActiveSheet}
            onRollSkill={rollSkill}
            onRollAbility={rollAbility}
            onRollSavingThrow={rollSavingThrow}
            onRollInitiative={rollInitiative}
            onNotify={showNotice}
          />
        );
      case 'features':
        return (
          <FeaturesAndActionsTab
            sheet={activeSheet}
            page={page}
            selectedFeatureId={selectedFeatureId}
            onSelectFeature={setSelectedFeatureId}
            onEditFeatureMobile={() => setMobileSubPage('right')}
            bookActions={bookActions}
            onUpdate={updateActiveSheet}
            onNotify={showNotice}
            onShowRollResult={openCustomRollResult}
          />
        );
      case 'spells':
        return (
          <SpellsTab
            sheet={activeSheet}
            page={page}
            bookActions={bookActions}
            onUpdate={updateActiveSheet}
            onNotify={showNotice}
            onShowRollResult={openCustomRollResult}
          />
        );
      case 'inventory':
        return (
          <InventoryTab
            sheet={activeSheet}
            page={page}
            bookActions={bookActions}
            onUpdate={updateActiveSheet}
          />
        );
    }
  };

  const accentColor = bookTheme.accentColor || DEFAULT_BOOK_THEME.accentColor;

  const rootStyle = {
    '--ink-accent': accentColor,
    '--ink-accent-soft': `color-mix(in srgb, ${accentColor} 14%, transparent)`,
    '--ink-border': `color-mix(in srgb, ${accentColor} 72%, #1e140c)`,
    '--ink-border-soft': `color-mix(in srgb, ${accentColor} 44%, rgba(58, 40, 25, 0.44))`,
    '--balloon-border': `color-mix(in srgb, ${accentColor} 44%, rgba(58, 40, 25, 0.44))`,
  } as React.CSSProperties;

  const characterSubtitle = [
    activeSheet.profile.level > 0 ? `Nv ${activeSheet.profile.level}` : '',
    activeSheet.profile.characterClass,
    activeSheet.profile.race,
  ]
    .filter(Boolean)
    .join(' · ');

  if (route.kind === 'portal') {
    return (
      <MotionConfig reducedMotion="user">
        <div
          style={rootStyle}
          className="min-h-screen bg-[#0b0806] text-[#1e160f] relative selection:bg-[#7a1818]/20"
        >
          <BaroqueCornerSvgDefs />
          <RoleSelectionScreen
            backendMode={backendMode}
            activeCampaignName={activeLink?.campaignName}
            activeCampaignCode={activeLink?.campaignCode}
            onSelectPlayer={(inviteCode) => {
              if (inviteCode) {
                setCoverState('open');
                setOnlineModalInitialCode(inviteCode);
                setIsOnlineModalOpen(true);
                navigate({ kind: 'player', inviteCode });
              } else {
                handleOpenCover();
                navigate({ kind: 'player' });
              }
            }}
            onSelectDm={() => navigate({ kind: 'dm' })}
            onOpenLegal={openLegalModal}
          />
          <LegalInfoModal
            isOpen={isLegalModalOpen}
            initialTab={legalInitialTab}
            onClose={() => setIsLegalModalOpen(false)}
            onExportJson={() => {
              void exportActiveSheet();
            }}
            onEraseAllLocalData={eraseAllLocalData}
          />
          <GrimoireNoticeToast notice={notice} onDismiss={dismissNotice} />
        </div>
      </MotionConfig>
    );
  }

  if (route.kind === 'dm') {
    return (
      <MotionConfig reducedMotion="user">
        <div
          style={rootStyle}
          className="min-h-screen bg-[#0b0806] text-[#1e160f] relative selection:bg-[#7a1818]/20"
        >
          <BaroqueCornerSvgDefs />
          <DmDashboardView
            campaignCode={route.campaignCode}
            onOpenCampaign={(code) => navigate({ kind: 'dm', campaignCode: code })}
            onBackToLobby={() => navigate({ kind: 'dm' })}
            onBackToPortal={() => navigate({ kind: 'portal' })}
            onNotify={showNotice}
          />
          <GrimoireNoticeToast notice={notice} onDismiss={dismissNotice} />
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={rootStyle}
        className="min-h-screen bg-[#0b0806] text-[#1e160f] relative selection:bg-[#7a1818]/20"
      >
      <BaroqueCornerSvgDefs />
      <div className="no-print">
        <GrimoireFrame
          activeTab={turningState ? turningState.toTab : activeTab}
          theme={theme}
          pageTone="classic"
          turnSeq={turnSeq}
          turnDirection={lastTurnDirection}
          openingKey={openingKey}
          coverState={coverState}
          characterName={activeSheet.profile.name}
          characterSubtitle={characterSubtitle}
          bookActions={bookActions}
          onOpenCover={handleOpenCover}
          onReturnToCover={handleReturnToCover}
          onCompleteOpening={handleCompleteOpening}
          onTabChange={handleTabChange}
          onOpenLegal={openLegalModal}
        >
          <GrimoireTurnEngine
            activeTab={activeTab}
            sheet={activeSheet}
            turningState={turningState}
            lastDirection={lastTurnDirection}
            mobileSubPage={mobileSubPage}
            onMobileSubPageChange={setMobileSubPage}
            onTurnComplete={handleTurnComplete}
            renderPage={renderPage}
          />
        </GrimoireFrame>
      </div>

      {/* Gaveta do Gerenciador de Múltiplas Fichas & Ações do Tomo */}
      <SheetManagerDrawer
        isOpen={isSheetDrawerOpen}
        initialTab={drawerInitialTab}
        sheets={sheets}
        activeSheetId={activeSheetId}
        theme={theme}
        bookTheme={bookTheme}
        syncStatus={syncStatus}
        onClose={() => setIsSheetDrawerOpen(false)}
        onSwitchSheet={switchSheet}
        onCreateSheet={createSheet}
        onDuplicateSheet={duplicateSheet}
        onDeleteSheet={deleteSheet}
        onResetActiveSheet={resetActiveSheet}
        onExportJson={() => {
          void exportActiveSheet();
        }}
        onImportJson={async (json) => {
          await importSheetFromJson(json);
        }}
        onPrint={handlePrintSheet}
        onToggleTheme={setTheme}
        onUpdateBookTheme={(nextBookTheme) => {
          updateActiveSheet((prev) => ({
            ...prev,
            bookTheme: nextBookTheme,
          }));
        }}
        onReplayOpening={handleReturnToCover}
        onOpenLegal={openLegalModal}
      />

      {/* Modal de Rolagem de Perícias, Atributos, Salvaguardas e Dados */}
      <SkillDiceRollerModal
        isOpen={isDiceModalOpen}
        roll={currentRoll}
        history={diceHistory}
        heroicInspiration={activeSheet.heroicInspiration}
        exhaustionLevel={activeSheet.exhaustionLevel}
        onUseHeroicInspiration={() => {
          updateActiveSheet((prev) => ({ ...prev, heroicInspiration: false }));
          rerollCurrent();
          showNotice('Inspiração Heroica gasta para rolar novamente!');
        }}
        onClose={() => setIsDiceModalOpen(false)}
        onReroll={rerollCurrent}
        onRollDie={rollGenericDie}
      />

      {/* Modal de Assistente de Criação e Evolução (SRD 5.2) */}
      {isQuickBuilderOpen && (
        <QuickBuilderModal
          key={`${activeSheet.id}-builder`}
          isOpen={isQuickBuilderOpen}
          sheet={activeSheet}
          onClose={() => setIsQuickBuilderOpen(false)}
          onApply={(updater, msg) => {
            updateActiveSheet(updater);
            showNotice(msg);
          }}
        />
      )}

      {/* Modal de Licença (MIT / SRD 5.2 CC-BY-4.0), Privacidade (LGPD) e Termos de Uso */}
      <LegalInfoModal
        isOpen={isLegalModalOpen}
        initialTab={legalInitialTab}
        onClose={() => setIsLegalModalOpen(false)}
        onExportJson={() => {
          void exportActiveSheet();
        }}
        onEraseAllLocalData={eraseAllLocalData}
      />

      {/* Modal de Mesa Online (Entrar em Campanha & Feed de Rolagens) */}
      <PlayerCampaignModal
        key={`${effectiveOnlineModalOpen ? 'open' : 'closed'}-${effectiveOnlineInitialCode}`}
        isOpen={effectiveOnlineModalOpen}
        initialCode={effectiveOnlineInitialCode}
        backendMode={backendMode}
        activeSheet={activeSheet}
        activeLink={activeLink}
        tableRolls={tableRolls}
        secretRollMode={secretRollMode}
        isBusy={isOnlineBusy}
        onClose={() => {
          setIsOnlineModalOpen(false);
          if (route.kind === 'player' && route.inviteCode) {
            navigate({ kind: 'player' });
          }
        }}
        onJoin={async (code, playerName, sheet) => {
          await joinCampaign(code, playerName, sheet);
          if (route.kind === 'player' && route.inviteCode) {
            navigate({ kind: 'player' });
          }
        }}
        onLeave={leaveCampaign}
        onToggleSecretMode={setSecretRollMode}
        onQuickRollDie={handleQuickOnlineRoll}
        onGoToPortal={() => {
          setIsOnlineModalOpen(false);
          navigate({ kind: 'portal' });
        }}
      />

      {/* Aviso discreto em estilo pergaminho */}
      <GrimoireNoticeToast notice={notice} onDismiss={dismissNotice} />

      {/* Visão de Impressão A4 (@media print) — montada sob demanda para não re-renderizar a cada clique */}
      {isPrintMounted && <PrintableSheet sheet={activeSheet} />}
      </div>
    </MotionConfig>
  );
};

export default App;
