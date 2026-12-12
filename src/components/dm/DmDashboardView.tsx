import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Dices,
  ExternalLink,
  KeyRound,
  Link2,
  LogIn,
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

const PARCHMENT_PANEL_STYLE: React.CSSProperties = {
  backgroundColor: '#e8d7b5',
  backgroundImage: 'url(./textures/tab-vellum.jpg)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
};

const OrnateParchmentPanel: React.FC<{
  children: React.ReactNode;
  className?: string;
  cornerSize?: number;
}> = ({ children, className = '', cornerSize = 22 }) => (
  <section
    style={PARCHMENT_PANEL_STYLE}
    className={`relative p-5 sm:p-6 text-[#1c1209] shadow-[0_18px_46px_rgba(0,0,0,0.72)] ${className}`}
  >
    <RightPageBaroqueFrame cornerSize={cornerSize} insetPx={5} />
    <BaroqueCorner
      position="top-left"
      size={cornerSize - 2}
      className="pointer-events-none absolute top-1 left-1 opacity-75 text-[var(--ink-border)]"
    />
    <BaroqueCorner
      position="bottom-right"
      size={cornerSize - 2}
      className="pointer-events-none absolute bottom-1 right-1 opacity-75 text-[var(--ink-border)]"
    />
    <div className="relative z-10 ink-multiply">{children}</div>
  </section>
);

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
  const [rightPanelTab, setRightPanelTab] = useState<'rolls' | 'combat'>('rolls');
  const [mobileSection, setMobileSection] = useState<'players' | 'rolls' | 'combat'>('players');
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

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip pb-12 text-[#1c1209]"
      style={{
        backgroundColor: '#0b0806',
        backgroundImage:
          'radial-gradient(ellipse at 50% 24%, rgba(46, 28, 16, 0.44) 0%, rgba(11, 8, 6, 0.94) 74%, #060403 100%), url(./textures/wood-desk.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="pointer-events-none fixed inset-0 bg-[#070504]/55" />

      {/* Cabeçalho Ornamentado em Pergaminho (inspirado no menu retrátil do Códice de Bolso) */}
      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6 sm:pt-4">
        <div
          style={PARCHMENT_PANEL_STYLE}
          className="relative mx-auto max-w-7xl border-y-[1.5px] border-x border-[var(--ink-border)] shadow-[0_12px_34px_rgba(0,0,0,0.78)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3px] border border-[var(--ink-border-soft)]/70"
          />
          <BaroqueCorner
            position="top-left"
            size={18}
            className="pointer-events-none absolute top-0.5 left-0.5 opacity-80 text-[var(--ink-border)]"
          />
          <BaroqueCorner
            position="top-right"
            size={18}
            className="pointer-events-none absolute top-0.5 right-0.5 opacity-80 text-[var(--ink-border)]"
          />
          <BaroqueCorner
            position="bottom-left"
            size={18}
            className="pointer-events-none absolute bottom-0.5 left-0.5 opacity-80 text-[var(--ink-border)]"
          />
          <BaroqueCorner
            position="bottom-right"
            size={18}
            className="pointer-events-none absolute bottom-0.5 right-0.5 opacity-80 text-[var(--ink-border)]"
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6 ink-multiply">
            {/* Esquerda: Voltar + Título Caligráfico */}
            <div className="flex items-center gap-3 min-w-0">
              {campaignCode ? (
                <button
                  type="button"
                  onClick={onBackToLobby}
                  className="inline-flex items-center gap-1 border border-[var(--ink-border-soft)] bg-[#f4e8cd]/65 px-2.5 py-1 font-serif italic text-xs font-semibold text-[#3a2514] transition-colors hover:border-[var(--ink-border)] hover:text-[var(--ink-accent)] cursor-pointer"
                  title="Voltar para minhas campanhas"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Campanhas</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBackToPortal}
                  className="inline-flex items-center gap-1 border border-[var(--ink-border-soft)] bg-[#f4e8cd]/65 px-2.5 py-1 font-serif italic text-xs font-semibold text-[#3a2514] transition-colors hover:border-[var(--ink-border)] hover:text-[var(--ink-accent)] cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Portal
                </button>
              )}

              <div className="flex items-center gap-2.5 min-w-0">
                <span className="hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--ink-border)] bg-[#f4e8cd]/75 text-[var(--ink-accent)]">
                  <Crown className="h-4 w-4 stroke-[1.8]" />
                </span>
                <div className="min-w-0">
                  <h1 className="truncate font-calligraphy text-[23px] sm:text-[27px] leading-none text-[var(--ink-accent)] tracking-wide">
                    {activeCampaign ? activeCampaign.name : 'Escudo do Mestre'}
                  </h1>
                  <div className="mt-0.5 flex items-center gap-2 font-serif italic text-[11px] text-[#5c462e]">
                    {supabaseEnabled ? (
                      <span className="inline-flex items-center gap-1 text-[#1c5937] font-semibold">
                        <Wifi className="h-3 w-3" /> Online em tempo real
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#7a4b14] font-semibold">
                        <WifiOff className="h-3 w-3" /> Modo local (multi-abas)
                      </span>
                    )}
                    {account?.email && (
                      <span className="hidden sm:inline">· {account.email}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Direita: Código, Convite e Portal */}
            <div className="flex flex-wrap items-center gap-1.5">
              {activeCampaign && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(activeCampaign.code, 'code', 'Código da campanha')
                    }
                    className="inline-flex items-center gap-1.5 border border-[var(--ink-border)] bg-[#f4e8cd]/75 px-2.5 py-1 font-ink-num text-xs font-bold tracking-[0.16em] text-[var(--ink-accent)] transition-colors hover:bg-[#efe0c0] cursor-pointer"
                    title="Copiar código da campanha"
                  >
                    {copiedId === 'code' ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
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
                    className="inline-flex items-center gap-1.5 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-3 py-1 font-serif italic text-xs font-semibold text-[#f7ecd7] shadow-sm transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    {copiedId === 'invite' ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">Copiar Convite</span>
                    <span className="sm:hidden">Link</span>
                  </button>
                </>
              )}

              {campaignCode && (
                <button
                  type="button"
                  onClick={onBackToPortal}
                  className="border border-[var(--ink-border-soft)] bg-[#f4e8cd]/55 px-2.5 py-1 font-serif italic text-xs font-semibold text-[#4a331d] transition-colors hover:border-[var(--ink-border)] hover:text-[var(--ink-accent)] cursor-pointer"
                >
                  Portal
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="relative z-10 mx-auto max-w-7xl px-3 pt-5 sm:px-6 sm:pt-6">
        {!campaignCode ? (
          /* ================= LOBBY DO MESTRE ================= */
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Coluna Esquerda: Criar & Listar Campanhas */}
            <div className="space-y-6 lg:col-span-7">
              {/* Criar Nova Campanha */}
              <OrnateParchmentPanel>
                <div className="mb-3 flex items-center gap-2 border-b border-[var(--ink-border-soft)]/75 pb-2">
                  <Plus className="h-4 w-4 text-[var(--ink-accent)]" />
                  <h2 className="font-calligraphy text-2xl text-[var(--ink-accent)] leading-tight">
                    Criar Nova Campanha
                  </h2>
                </div>
                <p className="mb-4 font-serif italic text-[13px] leading-relaxed text-[#4f3923]">
                  Crie uma mesa na hora — sem precisar de cadastro. Você receberá um código
                  curto para os jogadores entrarem e uma chave secreta para recuperar a mesa em
                  outro dispositivo.
                </p>
                <form onSubmit={onSubmitCreate} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label className="block font-serif italic text-[11px] text-[#5c462e] mb-0.5">
                      Nome da Campanha
                    </label>
                    <input
                      type="text"
                      value={newCampaignName}
                      onChange={(e) => setNewCampaignName(e.target.value)}
                      placeholder="Ex: A Maldição de Strahd, Mesa de Domingo..."
                      maxLength={80}
                      className="w-full border-0 border-b border-[var(--ink-border-soft)] bg-[#f6ecd4]/40 px-2 py-1.5 font-serif text-sm text-[#1c1209] placeholder:italic placeholder:text-[#7c6549]/75 outline-none focus:border-[var(--ink-accent)] transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isBusy || !newCampaignName.trim()}
                    className="inline-flex items-center justify-center gap-1.5 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-4 py-2 font-serif italic text-sm font-semibold text-[#f7ecd7] shadow-sm transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
                  >
                    <Crown className="h-4 w-4" />
                    Criar Mesa
                  </button>
                </form>
              </OrnateParchmentPanel>

              {/* Minhas Campanhas */}
              <OrnateParchmentPanel>
                <div className="mb-3 flex items-center justify-between border-b border-[var(--ink-border-soft)]/75 pb-2">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-[var(--ink-accent)]" />
                    <h2 className="font-calligraphy text-2xl text-[var(--ink-accent)] leading-tight">
                      Minhas Campanhas
                    </h2>
                  </div>
                  <span className="font-serif italic text-xs text-[#5c462e]">
                    {campaigns.length} {campaigns.length === 1 ? 'mesa' : 'mesas'}
                  </span>
                </div>

                {isLoading ? (
                  <p className="py-6 text-center font-serif italic text-sm text-[#5c462e]">
                    Carregando campanhas...
                  </p>
                ) : campaigns.length === 0 ? (
                  <div className="border border-dashed border-[var(--ink-border-soft)]/75 bg-[#f4e8cd]/35 p-6 text-center font-serif italic text-sm text-[#5c462e]">
                    Você ainda não criou nenhuma campanha neste navegador. Crie sua primeira
                    mesa acima ou recupere uma existente com a chave secreta.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {campaigns.map((camp) => (
                      <div
                        key={camp.id}
                        className="flex flex-wrap items-center justify-between gap-2 border border-[var(--ink-border-soft)]/75 bg-[#f4e8cd]/45 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <h3 className="truncate font-serif text-base font-bold text-[#1c1209]">
                            {camp.name}
                          </h3>
                          <p className="font-serif italic text-xs text-[#5c462e]">
                            Código:{' '}
                            <span className="font-ink-num not-italic font-bold tracking-[0.14em] text-[var(--ink-accent)]">
                              {camp.code}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenCampaign(camp.code)}
                            className="inline-flex items-center gap-1 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-3 py-1.5 font-serif italic text-xs font-semibold text-[#f7ecd7] hover:opacity-90 cursor-pointer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Abrir Escudo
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
                            className="border border-[var(--ink-border-soft)] bg-[#f4e8cd]/70 p-1.5 text-[#3b2514] hover:border-[var(--ink-border)] hover:text-[var(--ink-accent)] cursor-pointer"
                            title="Copiar link de convite"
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
                              if (
                                window.confirm(
                                  `Excluir a campanha "${camp.name}" permanentemente?`
                                )
                              ) {
                                void handleDeleteCampaign(camp.id);
                              }
                            }}
                            className="border border-[var(--ink-border-soft)] bg-[#f4e8cd]/70 p-1.5 text-[#7a1818] hover:border-[#7a1818] hover:bg-[#7a1818]/10 cursor-pointer"
                            title="Excluir campanha"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </OrnateParchmentPanel>
            </div>

            {/* Coluna Direita: Recuperar Chave Secreta & Login Opcional */}
            <div className="space-y-6 lg:col-span-5">
              {/* Recuperar Campanha */}
              <OrnateParchmentPanel>
                <div className="mb-3 flex items-center gap-2 border-b border-[var(--ink-border-soft)]/75 pb-2">
                  <KeyRound className="h-4 w-4 text-[var(--ink-accent)]" />
                  <h2 className="font-calligraphy text-2xl text-[var(--ink-accent)] leading-tight">
                    Recuperar Mesa
                  </h2>
                </div>
                <p className="mb-3.5 font-serif italic text-[13px] leading-relaxed text-[#4f3923]">
                  Informe o código da campanha e a Chave Secreta do Mestre para assumir o
                  controle da mesa em outro dispositivo.
                </p>
                <form onSubmit={onSubmitRecover} className="space-y-3">
                  <input
                    type="text"
                    value={recoverCode}
                    onChange={(e) => setRecoverCode(e.target.value.toUpperCase())}
                    placeholder="Código da campanha (ex: DRAG42)"
                    className="w-full border-0 border-b border-[var(--ink-border-soft)] bg-[#f6ecd4]/40 px-2 py-1.5 font-ink-num text-xs uppercase tracking-[0.14em] text-[#1c1209] placeholder:font-serif placeholder:italic placeholder:normal-case placeholder:tracking-normal placeholder:text-[#7c6549]/75 outline-none focus:border-[var(--ink-accent)]"
                  />
                  <input
                    type="text"
                    value={recoverSecret}
                    onChange={(e) => setRecoverSecret(e.target.value.toUpperCase())}
                    placeholder="Chave Secreta (ex: MESTRE-XXXX-XXXX)"
                    className="w-full border-0 border-b border-[var(--ink-border-soft)] bg-[#f6ecd4]/40 px-2 py-1.5 font-ink-num text-xs uppercase tracking-[0.12em] text-[#1c1209] placeholder:font-serif placeholder:italic placeholder:normal-case placeholder:tracking-normal placeholder:text-[#7c6549]/75 outline-none focus:border-[var(--ink-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={isBusy || !recoverCode.trim() || !recoverSecret.trim()}
                    className="w-full border border-[var(--ink-border)] bg-[#f4e8cd]/75 px-3 py-2 font-serif italic text-sm font-semibold text-[var(--ink-accent)] transition-colors hover:bg-[var(--ink-accent)] hover:text-[#f7ecd7] disabled:opacity-45 cursor-pointer"
                  >
                    Recuperar Acesso de Mestre
                  </button>
                </form>
              </OrnateParchmentPanel>

              {/* Conta do Mestre (Opcional) */}
              <OrnateParchmentPanel>
                <div className="mb-3 flex items-center gap-2 border-b border-[var(--ink-border-soft)]/75 pb-2">
                  <LogIn className="h-4 w-4 text-[var(--ink-accent)]" />
                  <h2 className="font-calligraphy text-2xl text-[var(--ink-accent)] leading-tight">
                    Conta do Mestre (Opcional)
                  </h2>
                </div>

                {!supabaseEnabled ? (
                  <p className="font-serif italic text-[13px] leading-relaxed text-[#4f3923]">
                    No momento o aplicativo está rodando em{' '}
                    <strong className="not-italic text-[#1c1209]">Modo Local (multi-abas)</strong>,
                    ideal para testar o Escudo do Mestre e a ficha do jogador lado a lado no mesmo
                    navegador. Para sincronizar pela internet e habilitar login por E-mail ou
                    Google, configure o Supabase no arquivo{' '}
                    <code className="font-mono text-[11px] not-italic">.env</code>.
                  </p>
                ) : account && !account.isAnonymous ? (
                  <div className="space-y-3">
                    <p className="font-serif text-sm text-[#2b190d]">
                      Conectado como <strong>{account.email || 'Conta vinculada'}</strong>. Suas
                      campanhas ficam sincronizadas automaticamente em qualquer dispositivo.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 border border-[var(--ink-border)] bg-[#f4e8cd]/75 px-3 py-1.5 font-serif italic text-xs font-semibold text-[#7a1818] hover:bg-[#7a1818] hover:text-[#f7ecd7] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sair da Conta
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="font-serif italic text-[13px] leading-relaxed text-[#4f3923]">
                      Opcional: vincule um e-mail ou conta Google para acessar suas campanhas em
                      qualquer dispositivo sem depender da chave secreta.
                    </p>
                    <form onSubmit={onSubmitEmail} className="flex gap-2 items-end">
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="seu@email.com"
                        className="flex-1 border-0 border-b border-[var(--ink-border-soft)] bg-[#f6ecd4]/40 px-2 py-1.5 font-serif text-sm text-[#1c1209] placeholder:italic placeholder:text-[#7c6549]/75 outline-none focus:border-[var(--ink-accent)]"
                      />
                      <button
                        type="submit"
                        disabled={isBusy || !emailInput.trim()}
                        className="inline-flex items-center gap-1 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-3 py-1.5 font-serif italic text-xs font-semibold text-[#f7ecd7] hover:opacity-90 disabled:opacity-45 cursor-pointer"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Enviar Link
                      </button>
                    </form>
                    <button
                      type="button"
                      onClick={() => void handleSignInGoogle()}
                      disabled={isBusy}
                      className="w-full border border-[var(--ink-border-soft)] bg-[#f4e8cd]/70 px-3 py-2 font-serif italic text-sm font-semibold text-[#2b190d] transition-colors hover:border-[var(--ink-border)] hover:bg-[#efe0c0] disabled:opacity-45 cursor-pointer"
                    >
                      Continuar com Google
                    </button>
                  </div>
                )}
              </OrnateParchmentPanel>
            </div>
          </div>
        ) : isLoading ? (
          <div className="py-16 text-center font-serif text-lg italic text-[#e8ddc9]">
            Abrindo o Escudo do Mestre...
          </div>
        ) : !activeCampaign ? (
          <OrnateParchmentPanel className="mx-auto max-w-lg text-center">
            <h2 className="font-calligraphy text-3xl text-[var(--ink-accent)]">
              Campanha não encontrada
            </h2>
            <p className="mt-2 font-serif italic text-sm text-[#4a3420]">
              Não encontramos nenhuma campanha com o código{' '}
              <span className="font-ink-num not-italic font-bold text-[var(--ink-accent)]">
                {campaignCode}
              </span>
              .
            </p>
            <button
              type="button"
              onClick={onBackToLobby}
              className="mt-5 inline-flex items-center gap-1.5 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-4 py-2 font-serif italic text-sm font-semibold text-[#f7ecd7] hover:opacity-90 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar para Campanhas
            </button>
          </OrnateParchmentPanel>
        ) : (
          /* ================= PAINEL AO VIVO DA CAMPANHA ================= */
          <div className="space-y-5">
            {/* Faixa de Ações do Grupo & Chave Secreta */}
            <OrnateParchmentPanel className="!p-3.5 sm:!px-5 sm:!py-3" cornerSize={18}>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-serif text-sm font-bold text-[#2b190d]">
                    <Users className="h-4 w-4 text-[var(--ink-accent)]" />
                    {members.length}{' '}
                    {members.length === 1 ? 'jogador na mesa' : 'jogadores na mesa'}
                  </span>

                  {currentSavedSecret && (
                    <div className="flex items-center gap-1.5 border border-[var(--ink-border-soft)] bg-[#f4e8cd]/65 px-2.5 py-1">
                      <KeyRound className="h-3.5 w-3.5 text-[var(--ink-accent)]" />
                      <span className="font-serif italic text-[11px] text-[#5c462e]">Chave:</span>
                      <span className="font-ink-num text-[11px] font-bold text-[#1c1209]">
                        {showSecretKey ? currentSavedSecret : 'MESTRE-••••-••••'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSecretKey((v) => !v)}
                        className="font-serif italic text-[11px] underline text-[var(--ink-accent)] cursor-pointer"
                      >
                        {showSecretKey ? 'Ocultar' : 'Mostrar'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(currentSavedSecret, 'secret', 'Chave Secreta do Mestre')
                        }
                        className="p-0.5 text-[#5c462e] hover:text-[var(--ink-accent)] cursor-pointer"
                        title="Copiar Chave Secreta"
                      >
                        {copiedId === 'secret' ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void applyGroupRest('short')}
                    disabled={isBusy || members.length === 0}
                    className="inline-flex items-center gap-1.5 border border-[var(--ink-border-soft)] bg-[#f4e8cd]/70 px-3 py-1 font-serif italic text-xs font-semibold text-[#5a3c12] hover:border-[var(--ink-border)] hover:bg-[#efe0c0] disabled:opacity-40 cursor-pointer"
                  >
                    <Sun className="h-3.5 w-3.5" />
                    Descanso Curto (Grupo)
                  </button>
                  <button
                    type="button"
                    onClick={() => void applyGroupRest('long')}
                    disabled={isBusy || members.length === 0}
                    className="inline-flex items-center gap-1.5 border border-[#5f4378]/50 bg-[#efe6f7]/75 px-3 py-1 font-serif italic text-xs font-semibold text-[#472b61] hover:border-[#472b61] hover:bg-[#e5d6f4] disabled:opacity-40 cursor-pointer"
                  >
                    <Moon className="h-3.5 w-3.5" />
                    Descanso Longo (Grupo)
                  </button>
                </div>
              </div>
            </OrnateParchmentPanel>

            {/* Seletor de Seções no Mobile (estilo marca-páginas em pergaminho) */}
            <div
              style={PARCHMENT_PANEL_STYLE}
              className="grid grid-cols-3 divide-x divide-[var(--ink-border-soft)]/70 border border-[var(--ink-border)] shadow-md lg:hidden"
            >
              <button
                type="button"
                onClick={() => setMobileSection('players')}
                className={`inline-flex items-center justify-center gap-1 px-2 py-2 font-serif italic text-xs font-bold transition-colors cursor-pointer ${
                  mobileSection === 'players'
                    ? 'bg-[var(--ink-accent)] text-[#f7ecd7]'
                    : 'text-[#3b2514] hover:text-[var(--ink-accent)]'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Jogadores ({members.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileSection('rolls')}
                className={`inline-flex items-center justify-center gap-1 px-2 py-2 font-serif italic text-xs font-bold transition-colors cursor-pointer ${
                  mobileSection === 'rolls'
                    ? 'bg-[var(--ink-accent)] text-[#f7ecd7]'
                    : 'text-[#3b2514] hover:text-[var(--ink-accent)]'
                }`}
              >
                <Dices className="h-3.5 w-3.5" />
                Rolagens ({rolls.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileSection('combat')}
                className={`inline-flex items-center justify-center gap-1 px-2 py-2 font-serif italic text-xs font-bold transition-colors cursor-pointer ${
                  mobileSection === 'combat'
                    ? 'bg-[var(--ink-accent)] text-[#f7ecd7]'
                    : 'text-[#3b2514] hover:text-[var(--ink-accent)]'
                }`}
              >
                <Swords className="h-3.5 w-3.5" />
                Combate
              </button>
            </div>

            {/* Grade Principal: Jogadores (Esq) + Rolagens/Combate (Dir) */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Coluna dos Jogadores */}
              <div
                className={`lg:col-span-8 ${
                  mobileSection === 'players' ? 'block' : 'hidden lg:block'
                }`}
              >
                {members.length === 0 ? (
                  <OrnateParchmentPanel className="text-center !py-10">
                    <Users className="mx-auto mb-3 h-9 w-9 text-[var(--ink-accent)]/75" />
                    <h3 className="font-calligraphy text-3xl text-[var(--ink-accent)]">
                      Aguardando aventureiros entrarem na mesa
                    </h3>
                    <p className="mx-auto mt-2 max-w-md font-serif italic text-sm leading-relaxed text-[#4f3923]">
                      Compartilhe o código{' '}
                      <span className="font-ink-num not-italic font-bold tracking-wider text-[var(--ink-accent)]">
                        {activeCampaign.code}
                      </span>{' '}
                      ou o link de convite com os jogadores. Assim que eles entrarem pelo
                      botão <strong className="not-italic text-[#1c1209]">Mesa Online</strong> na
                      ficha, os cartões aparecerão aqui ao vivo.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            buildCampaignInviteUrl(activeCampaign.code),
                            'invite-empty',
                            'Link de convite'
                          )
                        }
                        className="inline-flex items-center gap-1.5 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-4 py-2 font-serif italic text-sm font-semibold text-[#f7ecd7] hover:opacity-90 cursor-pointer"
                      >
                        <Link2 className="h-4 w-4" />
                        Copiar Link de Convite
                      </button>
                    </div>
                  </OrnateParchmentPanel>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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

              {/* Coluna Lateral: Rolagens da Mesa & Combate */}
              <aside
                className={`lg:col-span-4 ${
                  mobileSection !== 'players' ? 'block' : 'hidden lg:block'
                }`}
              >
                <OrnateParchmentPanel className="lg:sticky lg:top-24 !p-4 sm:!p-5" cornerSize={20}>
                  {/* Abas desktop */}
                  <div className="mb-3 hidden grid-cols-2 divide-x divide-[var(--ink-border-soft)]/70 border border-[var(--ink-border-soft)] bg-[#f4e8cd]/55 lg:grid">
                    <button
                      type="button"
                      onClick={() => setRightPanelTab('rolls')}
                      className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 font-serif italic text-xs font-bold transition-colors cursor-pointer ${
                        rightPanelTab === 'rolls'
                          ? 'bg-[var(--ink-accent)] text-[#f7ecd7]'
                          : 'text-[#3c2716] hover:text-[var(--ink-accent)]'
                      }`}
                    >
                      <Dices className="h-3.5 w-3.5" />
                      Rolagens ({rolls.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightPanelTab('combat')}
                      className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 font-serif italic text-xs font-bold transition-colors cursor-pointer ${
                        rightPanelTab === 'combat'
                          ? 'bg-[var(--ink-accent)] text-[#f7ecd7]'
                          : 'text-[#3c2716] hover:text-[var(--ink-accent)]'
                      }`}
                    >
                      <Swords className="h-3.5 w-3.5" />
                      Combate
                    </button>
                  </div>

                  {/* Conteúdo da aba ativa (desktop ou mobile) */}
                  <div
                    className={
                      mobileSection === 'rolls'
                        ? 'block'
                        : rightPanelTab === 'rolls'
                          ? 'hidden lg:block'
                          : 'hidden'
                    }
                  >
                    <TableRollFeed
                      rolls={rolls}
                      isDmView
                      secretRollMode={secretRollMode}
                      onToggleSecretMode={setSecretRollMode}
                      onQuickRollDie={(sides, isSecret) => void rollDmDie(sides, isSecret)}
                      maxHeightClass="max-h-[540px]"
                    />
                  </div>

                  <div
                    className={
                      mobileSection === 'combat'
                        ? 'block'
                        : rightPanelTab === 'combat'
                          ? 'hidden lg:block'
                          : 'hidden'
                    }
                  >
                    <DmCombatTracker
                      combatState={activeCampaign.combatState}
                      members={members}
                      onUpdateCombat={(updater) => void updateCombatState(updater)}
                    />
                  </div>
                </OrnateParchmentPanel>
              </aside>
            </div>
          </div>
        )}
      </main>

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
