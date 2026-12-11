import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Crown, KeyRound, Wifi } from 'lucide-react';
import type { CampaignBackendMode } from '../../types/campaign';
import type { LegalTabId } from '../legal/LegalInfoModal';
import { normalizeCampaignCode } from '../../hooks/useHashRoute';
import { BaroqueCorner, RightPageBaroqueFrame } from '../common/GrimoireIcons';

interface RoleSelectionScreenProps {
  backendMode: CampaignBackendMode;
  activeCampaignName?: string | null;
  activeCampaignCode?: string | null;
  onSelectPlayer: (inviteCode?: string) => void;
  onSelectDm: () => void;
  onOpenLegal?: (tab?: LegalTabId) => void;
}

export const RoleSelectionScreen: React.FC<RoleSelectionScreenProps> = ({
  backendMode,
  activeCampaignName,
  activeCampaignCode,
  onSelectPlayer,
  onSelectDm,
  onOpenLegal,
}) => {
  const [inviteCode, setInviteCode] = useState('');

  const handleQuickJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeCampaignCode(inviteCode);
    if (!code) return;
    onSelectPlayer(code);
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip flex flex-col items-center justify-between px-4 py-6 sm:py-10 select-none"
      style={{
        backgroundColor: '#0b0806',
        backgroundImage:
          'radial-gradient(ellipse at 50% 42%, rgba(44, 28, 16, 0.42) 0%, rgba(11, 8, 6, 0.94) 72%, #060403 100%), url(./textures/wood-desk.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="pointer-events-none fixed inset-0 bg-[#070504]/62" />

      <div className="relative z-10 w-full max-w-4xl flex-1 flex flex-col items-center justify-center gap-6 sm:gap-8">
        {/* Título Principal em Ouro Envelhecido */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="text-center space-y-2.5 max-w-xl"
        >
          <h1
            className="text-3xl sm:text-5xl font-bold uppercase tracking-[0.14em] leading-tight"
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              backgroundImage:
                'linear-gradient(174deg, #f3dc9e 0%, #c89b49 44%, #8a5e1f 78%, #d6b164 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.95))',
            }}
          >
            Códice do Aventureiro
          </h1>

          <div className="mx-auto flex items-center justify-center gap-3 opacity-80">
            <span className="h-[1px] w-16 bg-gradient-to-r from-transparent to-[#c89b49]/75" />
            <span className="h-2 w-2 rotate-45 border border-[#c89b49]/85 bg-[#2d160b]" />
            <span className="h-[1px] w-16 bg-gradient-to-l from-transparent to-[#c89b49]/75" />
          </div>

          <p className="font-serif italic text-sm sm:text-base text-[#d9c49e]/90">
            Escolha como deseja acessar a mesa hoje
          </p>
        </motion.div>

        {/* Dois Cartões Ornamentados: Jogador e Mestre */}
        <div className="grid w-full grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7 items-stretch">
          {/* Cartão do Jogador */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            style={{
              backgroundColor: '#e8d7b5',
              backgroundImage: 'url(./textures/tab-vellum.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            className="relative flex flex-col justify-between p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.85)] text-[#1c1209]"
          >
            <RightPageBaroqueFrame cornerSize={28} insetPx={5} />
            <BaroqueCorner
              position="top-left"
              size={24}
              className="pointer-events-none absolute top-1 left-1 opacity-75 text-[var(--ink-border)]"
            />
            <BaroqueCorner
              position="bottom-right"
              size={24}
              className="pointer-events-none absolute bottom-1 right-1 opacity-75 text-[var(--ink-border)]"
            />

            <div className="relative z-10 space-y-3 ink-multiply">
              <div className="flex items-center justify-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--ink-border)] bg-[#f4e8cd]/80 text-[var(--ink-accent)] shadow-inner">
                  <BookOpen className="h-6 w-6 stroke-[1.7]" />
                </span>
              </div>

              <div className="text-center border-b border-[var(--ink-border-soft)] pb-2">
                <h2 className="font-calligraphy text-3xl font-semibold text-[var(--ink-accent)] leading-tight">
                  Sou Jogador
                </h2>
                <p className="font-serif italic text-xs text-[#5c462e] mt-0.5">
                  Grimório de Ficha & Rolagens
                </p>
              </div>

              <p className="font-serif text-sm text-[#2e2014] leading-relaxed text-center">
                Abra sua ficha digital completa, role atributos, perícias e ataques e sincronize tudo ao vivo com o Mestre — ou jogue offline.
              </p>

              {activeCampaignName && activeCampaignCode && (
                <div className="flex items-center justify-center gap-1.5 border border-[#1c5937]/40 bg-[#1c5937]/10 px-2.5 py-1 text-xs font-serif text-[#1c5937]">
                  <Wifi className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    Conectado em <strong>{activeCampaignName}</strong> ({activeCampaignCode})
                  </span>
                </div>
              )}
            </div>

            <div className="relative z-10 mt-5 space-y-3 ink-multiply">
              <button
                type="button"
                onClick={() => onSelectPlayer()}
                className="w-full flex items-center justify-center gap-2 border-2 border-[var(--ink-border)] bg-[var(--ink-accent)] px-4 py-2.5 font-serif text-base font-bold text-[#f6ebd4] hover:opacity-92 active:translate-y-[1px] transition-all cursor-pointer shadow-[0_6px_16px_rgba(24,13,6,0.3)]"
              >
                <span>Abrir Códice do Jogador</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <form
                onSubmit={handleQuickJoin}
                className="flex items-center gap-2 border-t border-[var(--ink-border-soft)]/70 pt-3"
              >
                <div className="relative flex-1">
                  <KeyRound className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6e5843]" />
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(normalizeCampaignCode(e.target.value))}
                    placeholder="Código da campanha (ex: K9X4M2)"
                    maxLength={8}
                    aria-label="Código da campanha"
                    className="w-full bg-[#f6ecd6]/65 border border-[var(--ink-border-soft)] pl-7 pr-2 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#181009] placeholder:font-serif placeholder:italic placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-[#75624e] focus:outline-none focus:border-[var(--ink-accent)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={inviteCode.trim().length < 4}
                  className="shrink-0 border border-[var(--ink-border)] bg-[#f4e6c8]/85 hover:bg-[var(--ink-accent)] hover:text-[#f6ebd4] disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 font-serif italic text-xs font-bold text-[var(--ink-accent)] transition-colors cursor-pointer"
                >
                  Entrar
                </button>
              </form>
            </div>
          </motion.section>

          {/* Cartão do Mestre */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            style={{
              backgroundColor: '#e8d7b5',
              backgroundImage: 'url(./textures/tab-vellum.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            className="relative flex flex-col justify-between p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.85)] text-[#1c1209]"
          >
            <RightPageBaroqueFrame cornerSize={28} insetPx={5} />
            <BaroqueCorner
              position="top-right"
              size={24}
              className="pointer-events-none absolute top-1 right-1 opacity-75 text-[var(--ink-border)]"
            />
            <BaroqueCorner
              position="bottom-left"
              size={24}
              className="pointer-events-none absolute bottom-1 left-1 opacity-75 text-[var(--ink-border)]"
            />

            <div className="relative z-10 space-y-3 ink-multiply">
              <div className="flex items-center justify-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--ink-border)] bg-[#f4e8cd]/80 text-[#8c5e14] shadow-inner">
                  <Crown className="h-6 w-6 stroke-[1.7]" />
                </span>
              </div>

              <div className="text-center border-b border-[var(--ink-border-soft)] pb-2">
                <h2 className="font-calligraphy text-3xl font-semibold text-[var(--ink-accent)] leading-tight">
                  Sou Mestre
                </h2>
                <p className="font-serif italic text-xs text-[#5c462e] mt-0.5">
                  Escudo do Mestre & Campanhas Online
                </p>
              </div>

              <p className="font-serif text-sm text-[#2e2014] leading-relaxed text-center">
                Crie campanhas com código e link de convite, monitore PV, C.A., condições, magias e rolagens ao vivo e edite qualquer ficha em tempo real.
              </p>

              <ul className="space-y-1 pt-1 font-serif italic text-xs text-[#4a3622] text-center">
                <li>• Entrada rápida sem login (com chave) ou conta por e-mail</li>
                <li>• Controle total das fichas, dano/cura, descanso e iniciativa</li>
                <li>• Feed de rolagens ao vivo + rolador secreto do Mestre</li>
              </ul>
            </div>

            <div className="relative z-10 mt-5 ink-multiply">
              <button
                type="button"
                onClick={onSelectDm}
                className="w-full flex items-center justify-center gap-2 border-2 border-[#5c3d12] bg-[#2a1a0e] hover:bg-[#3b2413] px-4 py-2.5 font-serif text-base font-bold text-[#f0dca8] active:translate-y-[1px] transition-all cursor-pointer shadow-[0_6px_16px_rgba(16,9,4,0.45)]"
              >
                <span>Abrir Escudo do Mestre</span>
                <ArrowRight className="h-4 w-4 text-[#d6b164]" />
              </button>
            </div>
          </motion.section>
        </div>
      </div>

      {/* Rodapé discreto */}
      <footer className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center font-serif italic text-[11px] text-[#b39d7d]/85">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              backendMode === 'supabase' ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          {backendMode === 'supabase'
            ? 'Sincronização Online (Supabase)'
            : 'Modo Mesa Local (configure o Supabase para jogar à distância)'}
        </span>
        {onOpenLegal && (
          <>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('license')}
              className="underline hover:text-[#e5d2af] cursor-pointer"
            >
              Licença
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="underline hover:text-[#e5d2af] cursor-pointer"
            >
              Privacidade
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="underline hover:text-[#e5d2af] cursor-pointer"
            >
              Termos
            </button>
          </>
        )}
      </footer>
    </div>
  );
};
