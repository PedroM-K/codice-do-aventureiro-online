import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Crown,
  Dices,
  ExternalLink,
  KeyRound,
  Link2,
  LogOut,
  Mail,
  Moon,
  Plus,
  Shield,
  Sun,
  Swords,
  Trash2,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useDmCampaign } from '../../hooks/useDmCampaign';
import { buildCampaignInviteUrl } from '../../hooks/useHashRoute';
import { getLocalDmSecret } from '../../services/campaignService';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { BaroqueCorner, RightPageBaroqueFrame } from '../common/GrimoireIcons';
import { DmPlayerCard } from './DmPlayerCard';
import { DmSheetInspectorModal } from './DmSheetInspectorModal';
import { DmCombatTracker } from './DmCombatTracker';
import { TableRollFeed } from '../online/TableRollFeed';

interface DmDashboardViewProps {
  campaignCode?: string;
  onOpenCampaign: (code: string) => void;
  onBackToLobby: () => void;
  onBackToPortal: () => void;
  onNotify: (text: string, type?: 'error' | 'info') => void;
}

type DmBookTab = 'mesa' | 'combat' | 'party';
type MobileLobbyTab = 'campaigns' | 'access';

const BOOK_TAB_STYLE: React.CSSProperties = {
  backgroundColor: '#ead8b7',
  backgroundImage: 'url(./textures/tab-vellum.jpg)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
};

export const DmDashboardView: React.FC<DmDashboardViewProps> = ({
  campaignCode,
  onOpenCampaign,
  onBackToLobby,
  onBackToPortal,
  onNotify,
}) => {
  const {
    account,
    campaigns,
    activeCampaign,
    members,
    rolls,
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
  } = useDmCampaign({ campaignCode, onNotify });

  const [newCampaignName, setNewCampaignName] = useState('');
  const [recoverCode, setRecoverCode] = useState('');
  const [recoverSecret, setRecoverSecret] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [freshSecretBanner, setFreshSecretBanner] = useState<{
    code: string;
    secret: string;
  } | null>(null);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [dmTab, setDmTab] = useState<DmBookTab>('mesa');
  const [mobileLobbyTab, setMobileLobbyTab] = useState<MobileLobbyTab>('campaigns');
  const [mobileCampaignTab, setMobileCampaignTab] = useState<'players' | 'rolls' | 'combat'>(
    'players'
  );
  const [inspectedMemberId, setInspectedMemberId] = useState<string | null>(null);

  const supabaseEnabled = isSupabaseConfigured();

  const copyText = async (text: string, id: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify(`${label} copiado!`);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      onNotify('Não foi possível copiar automaticamente.', 'error');
    }
  };

  const onSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCampaignName.trim();
    if (!trimmed) return;
    try {
      const created = await handleCreateCampaign(trimmed);
      setNewCampaignName('');
      setFreshSecretBanner({
        code: created.campaign.code,
        secret: created.dmSecretKey,
      });
      onOpenCampaign(created.campaign.code);
    } catch {
      // erro já notificado pelo hook
    }
  };

  const onSubmitRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoverCode.trim() || !recoverSecret.trim()) return;
    try {
      const recovered = await handleRecoverCampaign(recoverCode, recoverSecret);
      setRecoverCode('');
      setRecoverSecret('');
      onOpenCampaign(recovered.code);
    } catch {
      // erro já notificado pelo hook
    }
  };

  const onSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    await handleSignInEmail(emailInput.trim());
    setEmailInput('');
  };

  const inspectedMember = inspectedMemberId
    ? members.find((m) => m.id === inspectedMemberId) || null
    : null;

  const currentSavedSecret = activeCampaign
    ? freshSecretBanner?.code === activeCampaign.code
      ? freshSecretBanner.secret
      : getLocalDmSecret(activeCampaign.code)
    : null;

  const halfMembers = Math.ceil(members.length / 2);
  const leftMembers = members.slice(0, halfMembers);
  const rightMembers = members.slice(halfMembers);

  const renderCampaignHeaderBar = () => {
    if (!activeCampaign) return null;
    return (
      <div className="mb-3.5 border-b border-[var(--ink-border-soft)]/80 pb-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-calligraphy text-[26px] sm:text-[30px] leading-none text-[var(--ink-accent)]">
            {activeCampaign.name}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void copyText(activeCampaign.code, 'code', 'Código')}
              className="inline-flex items-center gap-1 border border-[var(--ink-border)] bg-[#f4e8cd]/65 px-2 py-0.5 font-ink-num text-[11px] font-bold tracking-[0.14em] text-[var(--ink-accent)] hover:bg-[#efe0c0] cursor-pointer"
              title="Copiar código da campanha"
            >
              {copiedId === 'code' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {activeCampaign.code}
            </button>
            <button
              type="button"
              onClick={() =>
                void copyText(
                  buildCampaignInviteUrl(activeCampaign.code),
                  'invite',
                  'Link de convite'
                )
              }
              className="inline-flex items-center gap-1 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-2.5 py-0.5 font-serif italic text-[11px] font-semibold text-[#f7ecd7] hover:opacity-90 cursor-pointer"
            >
              {copiedId === 'invite' ? (
                <Check className="h-3 w-3" />
              ) : (
                <Link2 className="h-3 w-3" />
              )}
              Convite
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2 font-serif italic text-[#5c462e]">
            <span>
              {members.length} {members.length === 1 ? 'jogador' : 'jogadores'}
            </span>
            {currentSavedSecret && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <KeyRound className="h-3 w-3 text-[var(--ink-accent)]" />
                  <span className="font-ink-num not-italic font-bold text-[#1c1209]">
                    {showSecretKey ? currentSavedSecret : 'MESTRE-••••'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSecretKey((v) => !v)}
                    className="underline text-[var(--ink-accent)] cursor-pointer"
                  >
                    {showSecretKey ? 'ocultar' : 'ver'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(currentSavedSecret, 'secret', 'Chave Secreta')
                    }
                    className="text-[#5c462e] hover:text-[var(--ink-accent)] cursor-pointer"
                    title="Copiar chave"
                  >
                    {copiedId === 'secret' ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void applyGroupRest('short')}
              disabled={isBusy || members.length === 0}
              className="inline-flex items-center gap-1 border border-[var(--ink-border-soft)] bg-[#f4e8cd]/55 px-2 py-0.5 font-serif italic text-[11px] font-semibold text-[#5a3c12] hover:border-[var(--ink-border)] disabled:opacity-40 cursor-pointer"
              title="Aplicar Descanso Curto a todo o grupo"
            >
              <Sun className="h-3 w-3" />
              Curto (Grupo)
            </button>
            <button
              type="button"
              onClick={() => void applyGroupRest('long')}
              disabled={isBusy || members.length === 0}
              className="inline-flex items-center gap-1 border border-[#5f4378]/50 bg-[#efe6f7]/60 px-2 py-0.5 font-serif italic text-[11px] font-semibold text-[#472b61] hover:border-[#472b61] disabled:opacity-40 cursor-pointer"
              title="Aplicar Descanso Longo a todo o grupo"
            >
              <Moon className="h-3 w-3" />
              Longo (Grupo)
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderEmptyParty = () => (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <Users className="h-8 w-8 text-[var(--ink-accent)]/70 mb-2.5" />
      <p className="font-calligraphy text-2xl text-[var(--ink-accent)]">
        Aguardando aventureiros
      </p>
      <p className="mt-1.5 max-w-xs font-serif italic text-xs leading-relaxed text-[#5c462e]">
        Compartilhe o código{' '}
        <strong className="font-ink-num not-italic text-[var(--ink-accent)]">
          {activeCampaign?.code}
        </strong>{' '}
        ou o link de convite para os jogadores entrarem.
      </p>
      {activeCampaign && (
        <button
          type="button"
          onClick={() =>
            void copyText(
              buildCampaignInviteUrl(activeCampaign.code),
              'invite-empty',
              'Link de convite'
            )
          }
          className="mt-4 inline-flex items-center gap-1.5 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-3.5 py-1.5 font-serif italic text-xs font-semibold text-[#f7ecd7] hover:opacity-90 cursor-pointer"
        >
          <Link2 className="h-3.5 w-3.5" />
          Copiar Link de Convite
        </button>
      )}
    </div>
  );

  const renderLobbyLeftPage = () => (
    <div className="flex h-full flex-col justify-between ink-multiply">
      <div className="space-y-5">
        {/* Cabeçalho da Página */}
        <div className="text-center border-b border-[var(--ink-border-soft)]/80 pb-2.5">
          <div className="inline-flex items-center gap-2 text-[var(--ink-accent)]">
            <Crown className="h-5 w-5 stroke-[1.7]" />
            <h1 className="font-calligraphy text-3xl sm:text-[34px] leading-none">
              Escudo do Mestre
            </h1>
          </div>
          <p className="mt-1 font-serif italic text-xs text-[#5c462e]">
            {supabaseEnabled ? (
              <span className="inline-flex items-center gap-1 text-[#1c5937]">
                <Wifi className="h-3 w-3" /> Online em tempo real
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#7a4b14]">
                <WifiOff className="h-3 w-3" /> Modo local
              </span>
            )}
          </p>
        </div>

        {/* Nova Campanha */}
        <div className="relative p-4 border border-[var(--ink-border-soft)]/70 bg-[#f4e8cd]/30">
          <RightPageBaroqueFrame cornerSize={16} insetPx={3} />
          <div className="relative z-10">
            <h2 className="font-calligraphy text-xl text-[var(--ink-accent)] mb-2 flex items-center gap-1.5">
              <Plus className="h-4 w-4" />
              Nova Campanha
            </h2>
            <form onSubmit={onSubmitCreate} className="flex flex-col sm:flex-row gap-2 sm:items-end">
              <input
                type="text"
                value={newCampaignName}
                onChange={(e) => setNewCampaignName(e.target.value)}
                placeholder="Nome da mesa..."
                maxLength={80}
                className="flex-1 border-0 border-b border-[var(--ink-border-soft)] bg-transparent px-1 py-1 font-serif text-sm text-[#1c1209] placeholder:italic placeholder:text-[#7c6549]/75 outline-none focus:border-[var(--ink-accent)]"
              />
              <button
                type="submit"
                disabled={isBusy || !newCampaignName.trim()}
                className="inline-flex items-center justify-center gap-1 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-3.5 py-1.5 font-serif italic text-xs font-semibold text-[#f7ecd7] hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                Criar Mesa
              </button>
            </form>
          </div>
        </div>

        {/* Minhas Campanhas */}
        <div>
          <div className="mb-2 flex items-baseline justify-between border-b border-[var(--ink-border-soft)]/70 pb-1">
            <h2 className="font-calligraphy text-2xl text-[var(--ink-accent)] flex items-center gap-1.5">
              <Shield className="h-4 w-4" />
              Minhas Campanhas
            </h2>
            <span className="font-serif italic text-xs text-[#5c462e]">
              {campaigns.length} {campaigns.length === 1 ? 'mesa' : 'mesas'}
            </span>
          </div>

          {isLoading ? (
            <p className="py-6 text-center font-serif italic text-sm text-[#5c462e]">
              Carregando...
            </p>
          ) : campaigns.length === 0 ? (
            <p className="py-6 text-center font-serif italic text-xs text-[#5c462e]">
              Nenhuma campanha criada ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ink-border-soft)]/60 py-2"
                >
                  <div className="min-w-0">
                    <h3 className="truncate font-serif text-base font-bold text-[#1c1209]">
                      {camp.name}
                    </h3>
                    <span className="font-ink-num text-[11px] font-bold tracking-[0.14em] text-[var(--ink-accent)]">
                      {camp.code}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenCampaign(camp.code)}
                      className="inline-flex items-center gap-1 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-2.5 py-1 font-serif italic text-xs font-semibold text-[#f7ecd7] hover:opacity-90 cursor-pointer"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Abrir
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          buildCampaignInviteUrl(camp.code),
                          `inv-${camp.id}`,
                          'Link de convite'
                        )
                      }
                      className="border border-[var(--ink-border-soft)] bg-[#f4e8cd]/60 p-1 text-[#3b2514] hover:border-[var(--ink-border)] hover:text-[var(--ink-accent)] cursor-pointer"
                      title="Copiar convite"
                    >
                      {copiedId === `inv-${camp.id}` ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Excluir a campanha "${camp.name}"?`)) {
                          void handleDeleteCampaign(camp.id);
                        }
                      }}
                      className="border border-[var(--ink-border-soft)] bg-[#f4e8cd]/60 p-1 text-[#7a1818] hover:border-[#7a1818] cursor-pointer"
                      title="Excluir campanha"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Colofão da página esquerda */}
      <div className="mt-5 flex items-center justify-between border-t border-[var(--ink-border-soft)]/60 pt-2 text-[11px] font-serif italic text-[#5c462e]">
        <button
          type="button"
          onClick={onBackToPortal}
          className="inline-flex items-center gap-1 hover:text-[var(--ink-accent)] cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" />
          Voltar aos Tomos
        </button>
        <span>Fólio I</span>
      </div>
    </div>
  );

  const renderLobbyRightPage = () => (
    <div className="flex h-full flex-col justify-between ink-multiply">
      <div className="space-y-6">
        {/* Recuperar Mesa */}
        <div className="relative p-4 border border-[var(--ink-border-soft)]/70 bg-[#f4e8cd]/30">
          <RightPageBaroqueFrame cornerSize={16} insetPx={3} />
          <div className="relative z-10 space-y-3">
            <h2 className="font-calligraphy text-2xl text-[var(--ink-accent)] border-b border-[var(--ink-border-soft)]/70 pb-1 flex items-center gap-1.5">
              <KeyRound className="h-4 w-4" />
              Recuperar Mesa
            </h2>
            <form onSubmit={onSubmitRecover} className="space-y-3">
              <div>
                <label className="block font-serif italic text-[11px] text-[#5c462e]">
                  Código da Campanha
                </label>
                <input
                  type="text"
                  value={recoverCode}
                  onChange={(e) => setRecoverCode(e.target.value.toUpperCase())}
                  placeholder="EX: DRAG42"
                  className="w-full border-0 border-b border-[var(--ink-border-soft)] bg-transparent px-1 py-1 font-ink-num text-xs uppercase tracking-[0.14em] text-[#1c1209] placeholder:text-[#7c6549]/60 outline-none focus:border-[var(--ink-accent)]"
                />
              </div>
              <div>
                <label className="block font-serif italic text-[11px] text-[#5c462e]">
                  Chave Secreta do Mestre
                </label>
                <input
                  type="text"
                  value={recoverSecret}
                  onChange={(e) => setRecoverSecret(e.target.value.toUpperCase())}
                  placeholder="EX: MESTRE-XXXX-XXXX"
                  className="w-full border-0 border-b border-[var(--ink-border-soft)] bg-transparent px-1 py-1 font-ink-num text-xs uppercase tracking-[0.12em] text-[#1c1209] placeholder:text-[#7c6549]/60 outline-none focus:border-[var(--ink-accent)]"
                />
              </div>
              <button
                type="submit"
                disabled={isBusy || !recoverCode.trim() || !recoverSecret.trim()}
                className="w-full border border-[var(--ink-border)] bg-[#f4e8cd]/70 px-3 py-1.5 font-serif italic text-xs font-semibold text-[var(--ink-accent)] hover:bg-[var(--ink-accent)] hover:text-[#f7ecd7] disabled:opacity-40 transition-colors cursor-pointer"
              >
                Recuperar Acesso
              </button>
            </form>
          </div>
        </div>

        {/* Conta do Mestre (Opcional) */}
        <div className="relative p-4 border border-[var(--ink-border-soft)]/70 bg-[#f4e8cd]/30">
          <RightPageBaroqueFrame cornerSize={16} insetPx={3} />
          <div className="relative z-10 space-y-3">
            <h2 className="font-calligraphy text-2xl text-[var(--ink-accent)] border-b border-[var(--ink-border-soft)]/70 pb-1">
              Conta do Mestre
            </h2>
            {!supabaseEnabled ? (
              <p className="font-serif italic text-xs text-[#5c462e]">
                Modo local ativo neste navegador.
              </p>
            ) : account && !account.isAnonymous ? (
              <div className="space-y-2.5">
                <p className="font-serif text-sm text-[#1c1209]">
                  {account.email || 'Conta vinculada'}
                </p>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 border border-[var(--ink-border)] bg-[#f4e8cd]/70 px-3 py-1 font-serif italic text-xs font-semibold text-[#7a1818] hover:bg-[#7a1818] hover:text-[#f7ecd7] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="font-serif italic text-xs text-[#5c462e]">
                  Opcional — sincronize suas mesas entre dispositivos.
                </p>
                <form onSubmit={onSubmitEmail} className="flex gap-2 items-end">
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="seu@email.com"
                    className="flex-1 border-0 border-b border-[var(--ink-border-soft)] bg-transparent px-1 py-1 font-serif text-sm text-[#1c1209] placeholder:italic placeholder:text-[#7c6549]/65 outline-none focus:border-[var(--ink-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={isBusy || !emailInput.trim()}
                    className="inline-flex items-center gap-1 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-3 py-1 font-serif italic text-xs font-semibold text-[#f7ecd7] hover:opacity-90 disabled:opacity-40 cursor-pointer"
                  >
                    <Mail className="h-3 w-3" />
                    Link
                  </button>
                </form>
                <button
                  type="button"
                  onClick={() => void handleSignInGoogle()}
                  disabled={isBusy}
                  className="w-full border border-[var(--ink-border-soft)] bg-[#f4e8cd]/65 px-3 py-1.5 font-serif italic text-xs font-semibold text-[#2b190d] hover:border-[var(--ink-border)] hover:bg-[#efe0c0] disabled:opacity-40 cursor-pointer"
                >
                  Entrar com Google
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Colofão da página direita */}
      <div className="mt-5 flex items-center justify-end border-t border-[var(--ink-border-soft)]/60 pt-2 text-[11px] font-serif italic text-[#5c462e]">
        <span>Fólio II</span>
      </div>
    </div>
  );

  const renderDesktopBookSpread = () => {
    if (!campaignCode) {
      return (
        <div className="grid h-full grid-cols-2">
          <div className="h-full overflow-y-auto pl-7 pr-8 py-6 custom-scrollbar">
            {renderLobbyLeftPage()}
          </div>
          <div className="h-full overflow-y-auto pl-8 pr-7 py-6 custom-scrollbar">
            {renderLobbyRightPage()}
          </div>
        </div>
      );
    }

    if (isLoading) {
      return (
        <div className="flex h-full items-center justify-center">
          <p className="font-serif italic text-lg text-[#4a3420]">Abrindo campanha...</p>
        </div>
      );
    }

    if (!activeCampaign) {
      return (
        <div className="flex h-full flex-col items-center justify-center text-center px-6">
          <h2 className="font-calligraphy text-3xl text-[var(--ink-accent)]">
            Campanha não encontrada
          </h2>
          <p className="mt-2 font-serif italic text-sm text-[#5c462e]">
            Código <strong className="font-ink-num not-italic">{campaignCode}</strong> não existe.
          </p>
          <button
            type="button"
            onClick={onBackToLobby}
            className="mt-4 inline-flex items-center gap-1.5 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-4 py-1.5 font-serif italic text-xs font-semibold text-[#f7ecd7] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar às Campanhas
          </button>
        </div>
      );
    }

    if (dmTab === 'party') {
      return (
        <div className="grid h-full grid-cols-2">
          <div className="h-full overflow-y-auto pl-7 pr-7 py-5 custom-scrollbar ink-multiply">
            {renderCampaignHeaderBar()}
            {members.length === 0 ? (
              renderEmptyParty()
            ) : (
              <div className="space-y-3.5">
                {leftMembers.map((member) => (
                  <DmPlayerCard
                    key={member.id}
                    member={member}
                    onUpdateSheet={updateMemberSheet}
                    onInspectSheet={(m) => setInspectedMemberId(m.id)}
                    onRemoveMember={(id) => void kickMember(id)}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="h-full overflow-y-auto pl-7 pr-7 py-5 custom-scrollbar ink-multiply">
            <h2 className="mb-3 border-b border-[var(--ink-border-soft)]/80 pb-1.5 font-calligraphy text-2xl text-[var(--ink-accent)]">
              Grupo (Fólio II)
            </h2>
            {rightMembers.length === 0 ? (
              <p className="py-10 text-center font-serif italic text-xs text-[#5c462e]">
                Novos jogadores que entrarem na campanha aparecerão aqui.
              </p>
            ) : (
              <div className="space-y-3.5">
                {rightMembers.map((member) => (
                  <DmPlayerCard
                    key={member.id}
                    member={member}
                    onUpdateSheet={updateMemberSheet}
                    onInspectSheet={(m) => setInspectedMemberId(m.id)}
                    onRemoveMember={(id) => void kickMember(id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    if (dmTab === 'combat') {
      return (
        <div className="grid h-full grid-cols-2">
          <div className="h-full overflow-y-auto pl-7 pr-7 py-5 custom-scrollbar ink-multiply">
            {renderCampaignHeaderBar()}
            <h2 className="mb-2.5 font-calligraphy text-2xl text-[var(--ink-accent)]">
              Iniciativa & Turnos
            </h2>
            <DmCombatTracker
              combatState={activeCampaign.combatState}
              members={members}
              onUpdateCombat={(updater) => void updateCombatState(updater)}
            />
          </div>
          <div className="h-full overflow-y-auto pl-7 pr-7 py-5 custom-scrollbar ink-multiply">
            <h2 className="mb-3 border-b border-[var(--ink-border-soft)]/80 pb-1.5 font-calligraphy text-2xl text-[var(--ink-accent)]">
              Aventureiros em Combate
            </h2>
            {members.length === 0 ? (
              renderEmptyParty()
            ) : (
              <div className="space-y-3.5">
                {members.map((member) => (
                  <DmPlayerCard
                    key={member.id}
                    member={member}
                    onUpdateSheet={updateMemberSheet}
                    onInspectSheet={(m) => setInspectedMemberId(m.id)}
                    onRemoveMember={(id) => void kickMember(id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    // Aba padrão 'mesa': Jogadores à esquerda + Rolagens da Mesa à direita
    return (
      <div className="grid h-full grid-cols-2">
        <div className="h-full overflow-y-auto pl-7 pr-7 py-5 custom-scrollbar ink-multiply">
          {renderCampaignHeaderBar()}
          {members.length === 0 ? (
            renderEmptyParty()
          ) : (
            <div className="space-y-3.5">
              {members.map((member) => (
                <DmPlayerCard
                  key={member.id}
                  member={member}
                  onUpdateSheet={updateMemberSheet}
                  onInspectSheet={(m) => setInspectedMemberId(m.id)}
                  onRemoveMember={(id) => void kickMember(id)}
                />
              ))}
            </div>
          )}
        </div>
        <div className="h-full overflow-y-auto pl-7 pr-7 py-5 custom-scrollbar ink-multiply">
          <h2 className="mb-3 border-b border-[var(--ink-border-soft)]/80 pb-1.5 font-calligraphy text-2xl text-[var(--ink-accent)] flex items-center gap-2">
            <Dices className="h-5 w-5" />
            Rolagens da Mesa
          </h2>
          <TableRollFeed
            rolls={rolls}
            isDmView
            secretRollMode={secretRollMode}
            onToggleSecretMode={setSecretRollMode}
            onQuickRollDie={(sides, isSecret) => void rollDmDie(sides, isSecret)}
            maxHeightClass="max-h-[480px]"
          />
        </div>
      </div>
    );
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip flex flex-col lg:items-center lg:justify-center lg:px-5 lg:py-8 text-[#1c1209]"
      style={{
        backgroundColor: '#0b0806',
        backgroundImage:
          'radial-gradient(ellipse at 50% 42%, rgba(44, 28, 16, 0.42) 0%, rgba(11, 8, 6, 0.94) 74%, #060403 100%), url(./textures/wood-desk.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="pointer-events-none fixed inset-0 bg-[#070504]/50" />

      {/* ================= DESKTOP: LIVRO FÍSICO ABERTO ================= */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 hidden lg:block w-full max-w-[1260px] lg:aspect-[1328/732] lg:max-h-[calc(100vh-52px)]"
      >
        {/* Marca-páginas encaixados no topo do livro */}
        <nav
          aria-label="Abas do Escudo do Mestre"
          className="absolute -top-[27px] left-[6%] right-[6%] z-20 flex items-end justify-between"
        >
          <div className="flex items-end gap-1.5">
            {!campaignCode ? (
              <span
                style={BOOK_TAB_STYLE}
                className="inline-flex items-center gap-1.5 border border-b-0 border-[var(--ink-border)] px-4 py-1.5 font-serif italic text-xs font-bold text-[var(--ink-accent)] shadow-md"
              >
                <Crown className="h-3.5 w-3.5" />
                Campanhas
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setDmTab('mesa')}
                  style={BOOK_TAB_STYLE}
                  className={`inline-flex items-center gap-1.5 border border-b-0 px-4 py-1.5 font-serif italic text-xs font-bold transition-transform cursor-pointer ${
                    dmTab === 'mesa'
                      ? 'border-[var(--ink-border)] text-[var(--ink-accent)] translate-y-[1px] shadow-md'
                      : 'border-[var(--ink-border-soft)] text-[#4f3923] opacity-85 hover:opacity-100'
                  }`}
                >
                  <Dices className="h-3.5 w-3.5" />
                  Mesa ({rolls.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDmTab('combat')}
                  style={BOOK_TAB_STYLE}
                  className={`inline-flex items-center gap-1.5 border border-b-0 px-4 py-1.5 font-serif italic text-xs font-bold transition-transform cursor-pointer ${
                    dmTab === 'combat'
                      ? 'border-[var(--ink-border)] text-[var(--ink-accent)] translate-y-[1px] shadow-md'
                      : 'border-[var(--ink-border-soft)] text-[#4f3923] opacity-85 hover:opacity-100'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" />
                  Combate
                </button>
                <button
                  type="button"
                  onClick={() => setDmTab('party')}
                  style={BOOK_TAB_STYLE}
                  className={`inline-flex items-center gap-1.5 border border-b-0 px-4 py-1.5 font-serif italic text-xs font-bold transition-transform cursor-pointer ${
                    dmTab === 'party'
                      ? 'border-[var(--ink-border)] text-[var(--ink-accent)] translate-y-[1px] shadow-md'
                      : 'border-[var(--ink-border-soft)] text-[#4f3923] opacity-85 hover:opacity-100'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Grupo ({members.length})
                </button>
              </>
            )}
          </div>

          <div className="flex items-end gap-1.5">
            {campaignCode && (
              <button
                type="button"
                onClick={onBackToLobby}
                style={BOOK_TAB_STYLE}
                className="inline-flex items-center gap-1 border border-b-0 border-[var(--ink-border-soft)] px-3.5 py-1.5 font-serif italic text-xs font-semibold text-[#4f3923] opacity-85 hover:opacity-100 hover:text-[var(--ink-accent)] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Campanhas
              </button>
            )}
            <button
              type="button"
              onClick={onBackToPortal}
              style={BOOK_TAB_STYLE}
              className="inline-flex items-center gap-1 border border-b-0 border-[var(--ink-border-soft)] px-3.5 py-1.5 font-serif italic text-xs font-semibold text-[#4f3923] opacity-85 hover:opacity-100 hover:text-[var(--ink-accent)] cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Tomos
            </button>
          </div>
        </nav>

        {/* Corpo físico do livro aberto */}
        <div
          className="relative h-full w-full shadow-[0_32px_90px_rgba(0,0,0,0.95)]"
          style={{
            backgroundImage: 'url(./textures/book-open-clean.webp)',
            backgroundSize: '100% 100%',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
          }}
        >
          <div className="absolute top-[3.6%] bottom-[4.4%] left-[4.2%] right-[4.2%]">
            {renderDesktopBookSpread()}
          </div>
        </div>
      </motion.div>

      {/* ================= MOBILE: CÓDICE DE BOLSO DO MESTRE ================= */}
      <div
        className="relative z-10 flex min-h-screen w-full flex-col lg:hidden border-t-[3px] border-l-[5px] border-r-[3px] border-[#24170d] px-4 pt-5 pb-[86px]"
        style={{
          backgroundColor: '#e8d7b5',
          backgroundImage: 'url(./textures/mobile-folio-vellum.jpg)',
          backgroundSize: '100% 100%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        {!campaignCode ? (
          mobileLobbyTab === 'campaigns' ? (
            renderLobbyLeftPage()
          ) : (
            renderLobbyRightPage()
          )
        ) : isLoading ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="font-serif italic text-base text-[#4a3420]">Abrindo campanha...</p>
          </div>
        ) : !activeCampaign ? (
          <div className="py-12 text-center">
            <h2 className="font-calligraphy text-3xl text-[var(--ink-accent)]">
              Campanha não encontrada
            </h2>
            <button
              type="button"
              onClick={onBackToLobby}
              className="mt-4 inline-flex items-center gap-1 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-4 py-1.5 font-serif italic text-xs font-semibold text-[#f7ecd7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Campanhas
            </button>
          </div>
        ) : (
          <div className="ink-multiply">
            {renderCampaignHeaderBar()}
            {mobileCampaignTab === 'players' && (
              members.length === 0 ? (
                renderEmptyParty()
              ) : (
                <div className="space-y-3.5">
                  {members.map((member) => (
                    <DmPlayerCard
                      key={member.id}
                      member={member}
                      onUpdateSheet={updateMemberSheet}
                      onInspectSheet={(m) => setInspectedMemberId(m.id)}
                      onRemoveMember={(id) => void kickMember(id)}
                    />
                  ))}
                </div>
              )
            )}
            {mobileCampaignTab === 'rolls' && (
              <TableRollFeed
                rolls={rolls}
                isDmView
                secretRollMode={secretRollMode}
                onToggleSecretMode={setSecretRollMode}
                onQuickRollDie={(sides, isSecret) => void rollDmDie(sides, isSecret)}
                maxHeightClass="max-h-[65vh]"
              />
            )}
            {mobileCampaignTab === 'combat' && (
              <DmCombatTracker
                combatState={activeCampaign.combatState}
                members={members}
                onUpdateCombat={(updater) => void updateCombatState(updater)}
              />
            )}
          </div>
        )}

        {/* Doca inferior ornamentada em pergaminho (mesma estética do Códice de Bolso) */}
        <nav
          aria-label="Navegação mobile do Escudo do Mestre"
          style={BOOK_TAB_STYLE}
          className="fixed bottom-0 left-0 right-0 z-40 border-t-[1.5px] border-[var(--ink-border)] shadow-[0_-8px_24px_rgba(0,0,0,0.45)]"
        >
          <BaroqueCorner
            position="top-left"
            size={14}
            className="pointer-events-none absolute top-0.5 left-0.5 opacity-75 text-[var(--ink-border)]"
          />
          <BaroqueCorner
            position="top-right"
            size={14}
            className="pointer-events-none absolute top-0.5 right-0.5 opacity-75 text-[var(--ink-border)]"
          />
          {!campaignCode ? (
            <div className="grid grid-cols-3 divide-x divide-[var(--ink-border-soft)]/50 py-1.5">
              <button
                type="button"
                onClick={() => setMobileLobbyTab('campaigns')}
                className={`flex flex-col items-center gap-0.5 py-1 font-serif italic text-[11px] font-semibold ${
                  mobileLobbyTab === 'campaigns' ? 'text-[var(--ink-accent)]' : 'text-[#4f3923]'
                }`}
              >
                <Shield className="h-4 w-4" />
                Campanhas
              </button>
              <button
                type="button"
                onClick={() => setMobileLobbyTab('access')}
                className={`flex flex-col items-center gap-0.5 py-1 font-serif italic text-[11px] font-semibold ${
                  mobileLobbyTab === 'access' ? 'text-[var(--ink-accent)]' : 'text-[#4f3923]'
                }`}
              >
                <KeyRound className="h-4 w-4" />
                Acesso
              </button>
              <button
                type="button"
                onClick={onBackToPortal}
                className="flex flex-col items-center gap-0.5 py-1 font-serif italic text-[11px] font-semibold text-[#4f3923]"
              >
                <BookOpen className="h-4 w-4" />
                Tomos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-4 divide-x divide-[var(--ink-border-soft)]/50 py-1.5">
              <button
                type="button"
                onClick={() => setMobileCampaignTab('players')}
                className={`flex flex-col items-center gap-0.5 py-1 font-serif italic text-[11px] font-semibold ${
                  mobileCampaignTab === 'players' ? 'text-[var(--ink-accent)]' : 'text-[#4f3923]'
                }`}
              >
                <Users className="h-4 w-4" />
                Grupo ({members.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileCampaignTab('rolls')}
                className={`flex flex-col items-center gap-0.5 py-1 font-serif italic text-[11px] font-semibold ${
                  mobileCampaignTab === 'rolls' ? 'text-[var(--ink-accent)]' : 'text-[#4f3923]'
                }`}
              >
                <Dices className="h-4 w-4" />
                Rolagens
              </button>
              <button
                type="button"
                onClick={() => setMobileCampaignTab('combat')}
                className={`flex flex-col items-center gap-0.5 py-1 font-serif italic text-[11px] font-semibold ${
                  mobileCampaignTab === 'combat' ? 'text-[var(--ink-accent)]' : 'text-[#4f3923]'
                }`}
              >
                <Swords className="h-4 w-4" />
                Combate
              </button>
              <button
                type="button"
                onClick={onBackToLobby}
                className="flex flex-col items-center gap-0.5 py-1 font-serif italic text-[11px] font-semibold text-[#4f3923]"
              >
                <ArrowLeft className="h-4 w-4" />
                Mesas
              </button>
            </div>
          )}
        </nav>
      </div>

      {/* Modal de Edição Completa da Ficha do Jogador */}
      <DmSheetInspectorModal
        member={inspectedMember}
        onClose={() => setInspectedMemberId(null)}
        onUpdateSheet={(memberId, updater) => void updateMemberSheet(memberId, updater)}
        onNotify={onNotify}
      />
    </div>
  );
};
