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

  const parchmentCardStyle: React.CSSProperties = {
    backgroundImage: 'url(./textures/mobile-folio-vellum.jpg)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };

  return (
    <div
      className="min-h-screen w-full bg-[#0b0806] text-[#1e160f] pb-10"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 0%, rgba(122, 24, 24, 0.22), rgba(11, 8, 6, 0.96) 65%)',
      }}
    >
      {/* Barra Superior do Escudo do Mestre */}
      <header className="sticky top-0 z-30 border-b border-[#b48f5a]/35 bg-[#180f09]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            {campaignCode ? (
              <button
                type="button"
                onClick={onBackToLobby}
                className="inline-flex items-center gap-1 rounded-[3px] border border-[#b48f5a]/45 bg-[#2a1a10] px-2.5 py-1.5 font-serif text-xs font-semibold text-[#f3e7cf] hover:bg-[#3c2517]"
                title="Voltar para minhas campanhas"
              >
                <ArrowLeft size={14} />
                <span className="hidden sm:inline">Campanhas</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-1 rounded-[3px] border border-[#b48f5a]/45 bg-[#2a1a10] px-2.5 py-1.5 font-serif text-xs font-semibold text-[#f3e7cf] hover:bg-[#3c2517]"
              >
                <ArrowLeft size={14} />
                Portal
              </button>
            )}

            <div className="flex items-center gap-2 min-w-0">
              <Crown size={18} className="shrink-0 text-[#d8b173]" />
              <div className="min-w-0">
                <h1 className="truncate font-serif text-base font-bold tracking-wide text-[#f6e8cc] sm:text-lg">
                  {activeCampaign ? activeCampaign.name : 'Escudo do Mestre'}
                </h1>
                <div className="flex items-center gap-2 text-[11px] font-serif italic text-[#cbb692]">
                  {supabaseEnabled ? (
                    <span className="inline-flex items-center gap-1 text-[#9fd8a9]">
                      <Wifi size={11} /> Online em tempo real
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#e8c682]">
                      <WifiOff size={11} /> Modo local (multi-abas)
                    </span>
                  )}
                  {account?.email && (
                    <span className="hidden sm:inline">· {account.email}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeCampaign && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(activeCampaign.code, 'code', 'Código da campanha')
                  }
                  className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#d8b173]/60 bg-[#321e12] px-2.5 py-1.5 font-mono text-xs font-bold tracking-widest text-[#f6e8cc] hover:bg-[#462a19]"
                  title="Copiar código da campanha"
                >
                  {copiedId === 'code' ? <Check size={13} /> : <Copy size={13} />}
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
                  className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#b48f5a]/50 bg-[#7a1818] px-2.5 py-1.5 font-serif text-xs font-semibold text-[#fdf7ea] hover:bg-[#611313]"
                >
                  {copiedId === 'invite' ? <Check size={13} /> : <Link2 size={13} />}
                  <span className="hidden sm:inline">Copiar Convite</span>
                  <span className="sm:hidden">Link</span>
                </button>
              </>
            )}

            {campaignCode && (
              <button
                type="button"
                onClick={onBackToPortal}
                className="rounded-[3px] border border-[#b48f5a]/35 bg-[#23150d] px-2.5 py-1.5 font-serif text-xs text-[#d9c7a7] hover:bg-[#332014]"
              >
                Portal
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="mx-auto max-w-7xl px-3 pt-5 sm:px-6">
        {!campaignCode ? (
          /* ================= LOBBY DO MESTRE ================= */
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Coluna Esquerda: Criar & Listar Campanhas */}
            <div className="space-y-5 lg:col-span-7">
              {/* Criar Nova Campanha */}
              <section
                className="rounded-[6px] border-2 border-[#7a5a3a] bg-[#f3e7cf] p-5 shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
                style={parchmentCardStyle}
              >
                <div className="mb-3 flex items-center gap-2 border-b border-[#8c6b48]/40 pb-2">
                  <Plus size={17} className="text-[#7a1818]" />
                  <h2 className="font-serif text-lg font-bold text-[#2b190d]">
                    Criar Nova Campanha
                  </h2>
                </div>
                <p className="mb-3 font-serif text-xs italic text-[#5c432b]">
                  Crie uma mesa na hora — sem precisar de cadastro. Você receberá um código
                  curto para os jogadores entrarem e uma chave secreta para recuperar a mesa em
                  outro dispositivo.
                </p>
                <form onSubmit={onSubmitCreate} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={newCampaignName}
                    onChange={(e) => setNewCampaignName(e.target.value)}
                    placeholder="Ex: A Maldição de Strahd, Mesa de Domingo..."
                    maxLength={80}
                    className="flex-1 rounded-[3px] border border-[#8c6b48]/60 bg-[#fdf8ed] px-3 py-2 font-serif text-sm text-[#1e160f] outline-none focus:border-[#7a1818]"
                  />
                  <button
                    type="submit"
                    disabled={isBusy || !newCampaignName.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-[3px] border border-[#5d1212] bg-[#7a1818] px-4 py-2 font-serif text-sm font-semibold text-[#fdf7ea] shadow-sm transition-colors hover:bg-[#5e1212] disabled:opacity-50"
                  >
                    <Crown size={15} />
                    Criar Mesa
                  </button>
                </form>
              </section>

              {/* Minhas Campanhas */}
              <section
                className="rounded-[6px] border-2 border-[#7a5a3a] bg-[#f3e7cf] p-5 shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
                style={parchmentCardStyle}
              >
                <div className="mb-3 flex items-center justify-between border-b border-[#8c6b48]/40 pb-2">
                  <div className="flex items-center gap-2">
                    <Shield size={17} className="text-[#7a1818]" />
                    <h2 className="font-serif text-lg font-bold text-[#2b190d]">
                      Minhas Campanhas
                    </h2>
                  </div>
                  <span className="font-serif text-xs italic text-[#6b4f34]">
                    {campaigns.length} {campaigns.length === 1 ? 'mesa' : 'mesas'}
                  </span>
                </div>

                {isLoading ? (
                  <p className="py-6 text-center font-serif text-sm italic text-[#5c432b]">
                    Carregando campanhas...
                  </p>
                ) : campaigns.length === 0 ? (
                  <div className="rounded-[4px] border border-dashed border-[#8c6b48]/50 bg-[#f8efdc]/65 p-6 text-center font-serif text-sm italic text-[#5c432b]">
                    Você ainda não criou nenhuma campanha neste navegador. Crie sua primeira
                    mesa acima ou recupere uma existente com a chave secreta.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {campaigns.map((camp) => (
                      <div
                        key={camp.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#8c6b48]/45 bg-[#faf2e1]/90 px-3.5 py-3"
                      >
                        <div className="min-w-0">
                          <h3 className="truncate font-serif text-base font-bold text-[#1e160f]">
                            {camp.name}
                          </h3>
                          <p className="font-serif text-xs text-[#5c432b]">
                            Código:{' '}
                            <span className="font-mono font-bold tracking-wider text-[#7a1818]">
                              {camp.code}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenCampaign(camp.code)}
                            className="inline-flex items-center gap-1 rounded-[3px] bg-[#7a1818] px-3 py-1.5 font-serif text-xs font-semibold text-[#fdf7ea] hover:bg-[#5e1212]"
                          >
                            <ExternalLink size={13} />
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
                            className="rounded-[3px] border border-[#8c6b48]/50 bg-[#f5e8cc] p-1.5 text-[#3b2514] hover:bg-[#ead8b4]"
                            title="Copiar link de convite"
                          >
                            {copiedId === `inv-${camp.id}` ? (
                              <Check size={14} />
                            ) : (
                              <Link2 size={14} />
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
                            className="rounded-[3px] border border-[#8c2d2d]/40 bg-[#faecec] p-1.5 text-[#7a1818] hover:bg-[#f3d4d4]"
                            title="Excluir campanha"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Coluna Direita: Recuperar Chave Secreta & Login Opcional */}
            <div className="space-y-5 lg:col-span-5">
              {/* Recuperar Campanha */}
              <section
                className="rounded-[6px] border-2 border-[#7a5a3a] bg-[#f3e7cf] p-5 shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
                style={parchmentCardStyle}
              >
                <div className="mb-3 flex items-center gap-2 border-b border-[#8c6b48]/40 pb-2">
                  <KeyRound size={17} className="text-[#7a1818]" />
                  <h2 className="font-serif text-base font-bold text-[#2b190d]">
                    Recuperar Mesa em Outro Dispositivo
                  </h2>
                </div>
                <p className="mb-3 font-serif text-xs italic text-[#5c432b]">
                  Informe o código da campanha e a Chave Secreta do Mestre para assumir o
                  controle da mesa neste navegador.
                </p>
                <form onSubmit={onSubmitRecover} className="space-y-2">
                  <input
                    type="text"
                    value={recoverCode}
                    onChange={(e) => setRecoverCode(e.target.value.toUpperCase())}
                    placeholder="Código da campanha (ex: DRAG42)"
                    className="w-full rounded-[3px] border border-[#8c6b48]/60 bg-[#fdf8ed] px-3 py-2 font-mono text-xs uppercase tracking-wider text-[#1e160f] outline-none focus:border-[#7a1818]"
                  />
                  <input
                    type="text"
                    value={recoverSecret}
                    onChange={(e) => setRecoverSecret(e.target.value.toUpperCase())}
                    placeholder="Chave Secreta (ex: MESTRE-XXXX-XXXX)"
                    className="w-full rounded-[3px] border border-[#8c6b48]/60 bg-[#fdf8ed] px-3 py-2 font-mono text-xs uppercase tracking-wider text-[#1e160f] outline-none focus:border-[#7a1818]"
                  />
                  <button
                    type="submit"
                    disabled={isBusy || !recoverCode.trim() || !recoverSecret.trim()}
                    className="w-full rounded-[3px] border border-[#7a5a3a] bg-[#362214] px-3 py-2 font-serif text-xs font-semibold text-[#f6e8cc] hover:bg-[#492e1b] disabled:opacity-50"
                  >
                    Recuperar Acesso de Mestre
                  </button>
                </form>
              </section>

              {/* Conta do Mestre (Opcional) */}
              <section
                className="rounded-[6px] border-2 border-[#7a5a3a] bg-[#f3e7cf] p-5 shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
                style={parchmentCardStyle}
              >
                <div className="mb-3 flex items-center gap-2 border-b border-[#8c6b48]/40 pb-2">
                  <LogIn size={17} className="text-[#7a1818]" />
                  <h2 className="font-serif text-base font-bold text-[#2b190d]">
                    Conta do Mestre (Opcional)
                  </h2>
                </div>

                {!supabaseEnabled ? (
                  <p className="font-serif text-xs leading-relaxed text-[#5c432b]">
                    No momento o aplicativo está rodando em{' '}
                    <strong className="text-[#2b190d]">Modo Local (multi-abas)</strong>, ideal
                    para testar o Escudo do Mestre e a ficha do jogador lado a lado no mesmo
                    navegador. Para sincronizar entre dispositivos diferentes pela internet e
                    habilitar login por E-mail ou Google, configure as variáveis do Supabase no
                    arquivo <code className="font-mono text-[11px]">.env</code>.
                  </p>
                ) : account && !account.isAnonymous ? (
                  <div className="space-y-3">
                    <p className="font-serif text-xs text-[#2b190d]">
                      Conectado como <strong>{account.email || 'Conta vinculada'}</strong>. Suas
                      campanhas ficam sincronizadas automaticamente em qualquer dispositivo.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#8c2d2d]/50 bg-[#faecec] px-3 py-1.5 font-serif text-xs font-semibold text-[#7a1818] hover:bg-[#f2d4d4]"
                    >
                      <LogOut size={13} />
                      Sair da Conta
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="font-serif text-xs italic text-[#5c432b]">
                      Opcional: vincule um e-mail ou conta Google para acessar suas campanhas em
                      qualquer dispositivo sem depender da chave secreta.
                    </p>
                    <form onSubmit={onSubmitEmail} className="flex gap-1.5">
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="seu@email.com"
                        className="flex-1 rounded-[3px] border border-[#8c6b48]/60 bg-[#fdf8ed] px-2.5 py-1.5 font-serif text-xs text-[#1e160f] outline-none focus:border-[#7a1818]"
                      />
                      <button
                        type="submit"
                        disabled={isBusy || !emailInput.trim()}
                        className="inline-flex items-center gap-1 rounded-[3px] bg-[#7a1818] px-3 py-1.5 font-serif text-xs font-semibold text-[#fdf7ea] hover:bg-[#5e1212] disabled:opacity-50"
                      >
                        <Mail size={13} />
                        Enviar Link
                      </button>
                    </form>
                    <button
                      type="button"
                      onClick={() => void handleSignInGoogle()}
                      disabled={isBusy}
                      className="w-full rounded-[3px] border border-[#8c6b48]/60 bg-[#faf2e1] px-3 py-2 font-serif text-xs font-semibold text-[#2b190d] hover:bg-[#efe0c0] disabled:opacity-50"
                    >
                      Continuar com Google
                    </button>
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : isLoading ? (
          <div className="py-16 text-center font-serif text-lg italic text-[#e8ddc9]">
            Abrindo o Escudo do Mestre...
          </div>
        ) : !activeCampaign ? (
          <div
            className="mx-auto max-w-lg rounded-[6px] border-2 border-[#7a5a3a] bg-[#f3e7cf] p-6 text-center shadow-2xl"
            style={parchmentCardStyle}
          >
            <h2 className="font-serif text-xl font-bold text-[#7a1818]">
              Campanha não encontrada
            </h2>
            <p className="mt-2 font-serif text-sm text-[#4a3420]">
              Não encontramos nenhuma campanha com o código{' '}
              <span className="font-mono font-bold">{campaignCode}</span>.
            </p>
            <button
              type="button"
              onClick={onBackToLobby}
              className="mt-4 inline-flex items-center gap-1.5 rounded-[3px] bg-[#7a1818] px-4 py-2 font-serif text-sm font-semibold text-[#fdf7ea] hover:bg-[#5e1212]"
            >
              <ArrowLeft size={15} />
              Voltar para Campanhas
            </button>
          </div>
        ) : (
          /* ================= PAINEL AO VIVO DA CAMPANHA ================= */
          <div className="space-y-4">
            {/* Faixa de Ações do Grupo & Chave Secreta */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-[5px] border border-[#7a5a3a] bg-[#f3e7cf] px-3.5 py-2.5 shadow-md"
              style={parchmentCardStyle}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-serif text-xs font-bold text-[#2b190d]">
                  <Users size={14} className="text-[#7a1818]" />
                  {members.length}{' '}
                  {members.length === 1 ? 'jogador na mesa' : 'jogadores na mesa'}
                </span>

                {currentSavedSecret && (
                  <div className="flex items-center gap-1.5 rounded-[3px] border border-[#8c6b48]/45 bg-[#faf1dc] px-2 py-1">
                    <KeyRound size={12} className="text-[#7a1818]" />
                    <span className="font-serif text-[11px] text-[#5c432b]">Chave:</span>
                    <span className="font-mono text-[11px] font-bold text-[#2b190d]">
                      {showSecretKey ? currentSavedSecret : 'MESTRE-••••-••••'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSecretKey((v) => !v)}
                      className="font-serif text-[11px] underline text-[#7a1818]"
                    >
                      {showSecretKey ? 'Ocultar' : 'Mostrar'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(currentSavedSecret, 'secret', 'Chave Secreta do Mestre')
                      }
                      className="rounded p-0.5 text-[#5c432b] hover:text-[#7a1818]"
                      title="Copiar Chave Secreta"
                    >
                      {copiedId === 'secret' ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void applyGroupRest('short')}
                  disabled={isBusy || members.length === 0}
                  className="inline-flex items-center gap-1 rounded-[3px] border border-[#8c6b48]/55 bg-[#f7ecd7] px-2.5 py-1.5 font-serif text-xs font-semibold text-[#5a3c12] hover:bg-[#ebdab8] disabled:opacity-40"
                >
                  <Sun size={13} />
                  Descanso Curto (Grupo)
                </button>
                <button
                  type="button"
                  onClick={() => void applyGroupRest('long')}
                  disabled={isBusy || members.length === 0}
                  className="inline-flex items-center gap-1 rounded-[3px] border border-[#5f4378]/50 bg-[#efe6f7] px-2.5 py-1.5 font-serif text-xs font-semibold text-[#472b61] hover:bg-[#e3d3f2] disabled:opacity-40"
                >
                  <Moon size={13} />
                  Descanso Longo (Grupo)
                </button>
              </div>
            </div>

            {/* Seletor de Seções no Mobile */}
            <div className="grid grid-cols-3 gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileSection('players')}
                className={`inline-flex items-center justify-center gap-1 rounded-[4px] border px-2 py-2 font-serif text-xs font-bold ${
                  mobileSection === 'players'
                    ? 'border-[#d8b173] bg-[#7a1818] text-[#fdf7ea]'
                    : 'border-[#7a5a3a]/60 bg-[#25160e] text-[#e6d5b8]'
                }`}
              >
                <Users size={13} />
                Jogadores ({members.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileSection('rolls')}
                className={`inline-flex items-center justify-center gap-1 rounded-[4px] border px-2 py-2 font-serif text-xs font-bold ${
                  mobileSection === 'rolls'
                    ? 'border-[#d8b173] bg-[#7a1818] text-[#fdf7ea]'
                    : 'border-[#7a5a3a]/60 bg-[#25160e] text-[#e6d5b8]'
                }`}
              >
                <Dices size={13} />
                Rolagens ({rolls.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileSection('combat')}
                className={`inline-flex items-center justify-center gap-1 rounded-[4px] border px-2 py-2 font-serif text-xs font-bold ${
                  mobileSection === 'combat'
                    ? 'border-[#d8b173] bg-[#7a1818] text-[#fdf7ea]'
                    : 'border-[#7a5a3a]/60 bg-[#25160e] text-[#e6d5b8]'
                }`}
              >
                <Swords size={13} />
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
                  <div
                    className="rounded-[6px] border-2 border-[#7a5a3a] bg-[#f3e7cf] p-8 text-center shadow-lg"
                    style={parchmentCardStyle}
                  >
                    <Users size={34} className="mx-auto mb-3 text-[#7a1818]/75" />
                    <h3 className="font-serif text-xl font-bold text-[#2b190d]">
                      Aguardando aventureiros entrarem na mesa
                    </h3>
                    <p className="mx-auto mt-2 max-w-md font-serif text-sm text-[#5c432b]">
                      Compartilhe o código{' '}
                      <span className="font-mono font-bold text-[#7a1818]">
                        {activeCampaign.code}
                      </span>{' '}
                      ou o link de convite com os jogadores. Assim que eles entrarem pelo
                      botão <strong>Mesa Online</strong> na ficha, os cartões aparecerão aqui
                      ao vivo.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            buildCampaignInviteUrl(activeCampaign.code),
                            'invite-empty',
                            'Link de convite'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#7a1818] px-4 py-2 font-serif text-sm font-semibold text-[#fdf7ea] hover:bg-[#5e1212]"
                      >
                        <Link2 size={15} />
                        Copiar Link de Convite
                      </button>
                    </div>
                  </div>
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
                <div
                  className="flex flex-col rounded-[6px] border-2 border-[#7a5a3a] bg-[#f3e7cf] p-4 shadow-lg lg:sticky lg:top-20"
                  style={parchmentCardStyle}
                >
                  {/* Abas desktop */}
                  <div className="mb-3 hidden grid-cols-2 gap-1.5 border-b border-[#8c6b48]/40 pb-2.5 lg:grid">
                    <button
                      type="button"
                      onClick={() => setRightPanelTab('rolls')}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-[3px] border px-2.5 py-1.5 font-serif text-xs font-bold transition-colors ${
                        rightPanelTab === 'rolls'
                          ? 'border-[#7a1818] bg-[#7a1818] text-[#fdf7ea]'
                          : 'border-[#8c6b48]/45 bg-[#f7ecd7] text-[#3c2716] hover:bg-[#ebdab8]'
                      }`}
                    >
                      <Dices size={13} />
                      Rolagens ({rolls.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightPanelTab('combat')}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-[3px] border px-2.5 py-1.5 font-serif text-xs font-bold transition-colors ${
                        rightPanelTab === 'combat'
                          ? 'border-[#7a1818] bg-[#7a1818] text-[#fdf7ea]'
                          : 'border-[#8c6b48]/45 bg-[#f7ecd7] text-[#3c2716] hover:bg-[#ebdab8]'
                      }`}
                    >
                      <Swords size={13} />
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
                </div>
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
