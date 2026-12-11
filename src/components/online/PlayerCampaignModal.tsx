import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, KeyRound, LogOut, Wifi, WifiOff, X } from 'lucide-react';
import type { CharacterSheet } from '../../types/dnd';
import type {
  ActivePlayerCampaignLink,
  CampaignBackendMode,
  CampaignRollEntry,
} from '../../types/campaign';
import { normalizeCampaignCode } from '../../hooks/useHashRoute';
import { BaroqueCorner } from '../common/GrimoireIcons';
import { TableRollFeed } from './TableRollFeed';

interface PlayerCampaignModalProps {
  isOpen: boolean;
  initialCode?: string;
  backendMode: CampaignBackendMode;
  activeSheet: CharacterSheet;
  activeLink: ActivePlayerCampaignLink | null;
  tableRolls: CampaignRollEntry[];
  secretRollMode: boolean;
  isBusy: boolean;
  onClose: () => void;
  onJoin: (code: string, playerName: string, sheet: CharacterSheet) => Promise<unknown>;
  onLeave: () => Promise<void>;
  onToggleSecretMode: (next: boolean) => void;
  onQuickRollDie: (sides: number, isSecret: boolean) => void;
  onGoToPortal: () => void;
}

export const PlayerCampaignModal: React.FC<PlayerCampaignModalProps> = ({
  isOpen,
  initialCode = '',
  backendMode,
  activeSheet,
  activeLink,
  tableRolls,
  secretRollMode,
  isBusy,
  onClose,
  onJoin,
  onLeave,
  onToggleSecretMode,
  onQuickRollDie,
  onGoToPortal,
}) => {
  const [code, setCode] = useState(normalizeCampaignCode(initialCode));
  const [playerName, setPlayerName] = useState(activeSheet.profile.name || '');

  useEffect(() => {
    if (initialCode) {
      setCode(normalizeCampaignCode(initialCode));
    }
  }, [initialCode]);

  useEffect(() => {
    if (!playerName && activeSheet.profile.name) {
      setPlayerName(activeSheet.profile.name);
    }
  }, [activeSheet.profile.name, playerName]);

  const handleSubmitJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeCampaignCode(code);
    if (!clean) return;
    try {
      await onJoin(clean, playerName.trim() || activeSheet.profile.name || 'Jogador', activeSheet);
    } catch {
      // Erro já exibido no aviso toast
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Mesa Online"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 360 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#e8d7b5',
              backgroundImage: 'url(./textures/tab-vellum.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            className="relative w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-md sm:rounded-xs border-t-2 border-x-2 sm:border-2 border-[var(--ink-border)] p-4 sm:p-5 text-[#1c1209] shadow-[0_24px_60px_rgba(0,0,0,0.88)]"
          >
            <div className="pointer-events-none absolute inset-[4px] border border-[var(--ink-border-soft)]" />
            <BaroqueCorner position="top-left" size={22} className="absolute top-0.5 left-0.5 text-[var(--ink-border)] opacity-80" />
            <BaroqueCorner position="top-right" size={22} className="absolute top-0.5 right-0.5 text-[var(--ink-border)] opacity-80" />
            <BaroqueCorner position="bottom-left" size={22} className="absolute bottom-0.5 left-0.5 text-[var(--ink-border)] opacity-80" />
            <BaroqueCorner position="bottom-right" size={22} className="absolute bottom-0.5 right-0.5 text-[var(--ink-border)] opacity-80" />

            {/* Cabeçalho */}
            <div className="relative z-10 flex items-center justify-between border-b border-[var(--ink-border-soft)] pb-2 ink-multiply">
              <div className="flex items-center gap-2">
                {activeLink ? (
                  <Wifi className="h-4 w-4 text-[#1c5937]" />
                ) : (
                  <WifiOff className="h-4 w-4 text-[#6e5843]" />
                )}
                <h2 className="font-calligraphy text-2xl font-semibold text-[var(--ink-accent)] leading-none">
                  Mesa Online
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar janela de mesa online"
                className="p-1 text-[#5c462e] hover:text-[var(--ink-accent)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative z-10 mt-3 flex-1 overflow-y-auto antique-scrollbar space-y-3 ink-multiply">
              {activeLink ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border border-[#1c5937]/40 bg-[#1c5937]/10 px-3 py-2 text-xs font-serif">
                    <div>
                      <div className="font-bold text-[#1c5937]">
                        {activeLink.campaignName} · Código{' '}
                        <span className="font-mono tracking-wider">{activeLink.campaignCode}</span>
                      </div>
                      <div className="italic text-[#4a3622] text-[11px]">
                        Ficha sincronizada em tempo real com o Mestre ({activeSheet.profile.name || 'Sem Nome'}).
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onLeave()}
                      className="inline-flex items-center gap-1 border border-[#7a1818]/60 bg-[#7a1818]/10 hover:bg-[#7a1818] hover:text-[#f6ebd4] px-2 py-1 font-serif italic text-[11px] font-bold text-[#7a1818] transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3 w-3" />
                      <span>Sair</span>
                    </button>
                  </div>

                  <div>
                    <h3 className="font-serif italic text-xs font-bold text-[var(--ink-accent)] mb-1.5">
                      Rolagens da Mesa (Ao Vivo)
                    </h3>
                    <TableRollFeed
                      rolls={tableRolls}
                      secretRollMode={secretRollMode}
                      onToggleSecretMode={onToggleSecretMode}
                      onQuickRollDie={onQuickRollDie}
                      maxHeightClass="max-h-[300px]"
                    />
                  </div>
                </>
              ) : (
                <form onSubmit={(e) => void handleSubmitJoin(e)} className="space-y-3">
                  <p className="font-serif italic text-xs text-[#4a3622] leading-relaxed">
                    Digite o código fornecido pelo Mestre para sincronizar sua ficha atual (
                    <strong>{activeSheet.profile.name || 'Ficha em branco'}</strong>) e enviar suas rolagens ao vivo.
                  </p>

                  <div>
                    <label
                      htmlFor="join-campaign-code"
                      className="block font-serif italic text-[11px] font-semibold text-[#5c462e]"
                    >
                      Código da Campanha
                    </label>
                    <div className="relative mt-0.5">
                      <KeyRound className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6e5843]" />
                      <input
                        id="join-campaign-code"
                        type="text"
                        value={code}
                        onChange={(e) => setCode(normalizeCampaignCode(e.target.value))}
                        placeholder="Ex: K9X4M2"
                        maxLength={8}
                        className="w-full bg-[#f6ecd6]/70 border border-[var(--ink-border-soft)] pl-7 pr-3 py-1.5 font-mono text-sm font-bold uppercase tracking-widest text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="join-player-name"
                      className="block font-serif italic text-[11px] font-semibold text-[#5c462e]"
                    >
                      Seu nome na mesa (opcional)
                    </label>
                    <input
                      id="join-player-name"
                      type="text"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder={activeSheet.profile.name || 'Nome do jogador ou personagem'}
                      className="mt-0.5 w-full bg-transparent border-b border-[var(--ink-border-soft)] pb-1 font-serif text-sm text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isBusy || code.trim().length < 4}
                    className="w-full border-2 border-[var(--ink-border)] bg-[var(--ink-accent)] py-2 font-serif text-sm font-bold text-[#f6ebd4] hover:opacity-92 disabled:opacity-45 cursor-pointer transition-opacity"
                  >
                    {isBusy ? 'Conectando...' : 'Entrar na Campanha'}
                  </button>

                  {backendMode === 'local' && (
                    <p className="font-serif italic text-[10.5px] text-[#6e5843] border-t border-[#3a2819]/20 pt-2">
                      Modo Mesa Local ativo: para testar agora, abra o Escudo do Mestre em outra aba deste navegador. Para jogar pela internet, basta configurar o Supabase no arquivo <code>.env</code>.
                    </p>
                  )}
                </form>
              )}
            </div>

            {/* Rodapé para voltar ao Portal (trocar para Mestre) */}
            <div className="relative z-10 mt-3 border-t border-[var(--ink-border-soft)]/70 pt-2 flex items-center justify-between text-[11px] font-serif italic ink-multiply">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToPortal();
                }}
                className="inline-flex items-center gap-1 text-[#4a3622] hover:text-[var(--ink-accent)] cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Voltar ao Portal (Mestre / Jogador)</span>
              </button>
              <span className="text-[#6e5843]">
                {backendMode === 'supabase' ? 'Nuvem' : 'Local'}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
