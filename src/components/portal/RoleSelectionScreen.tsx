import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Crown } from 'lucide-react';
import type { CampaignBackendMode } from '../../types/campaign';
import type { LegalTabId } from '../legal/LegalInfoModal';
import { normalizeCampaignCode } from '../../hooks/useHashRoute';

interface RoleSelectionScreenProps {
  backendMode: CampaignBackendMode;
  activeCampaignName?: string | null;
  activeCampaignCode?: string | null;
  onSelectPlayer: (inviteCode?: string) => void;
  onSelectDm: () => void;
  onOpenLegal?: (tab?: LegalTabId) => void;
}

const GOLD_FOIL_TEXT_STYLE: React.CSSProperties = {
  fontFamily: '"Cormorant Garamond", Georgia, serif',
  backgroundImage:
    'linear-gradient(174deg, #f3dc9e 0%, #c89b49 44%, #8a5e1f 78%, #d6b164 100%)',
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  filter:
    'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.96)) drop-shadow(0 -1px 0 rgba(255, 232, 180, 0.16))',
};

const LeatherTomeButton: React.FC<{
  title: string;
  roleLabel: string;
  badgeText?: string | null;
  icon: React.ReactNode;
  tintOverlay?: string;
  onClick: () => void;
  delay?: number;
}> = ({ title, roleLabel, badgeText, icon, tintOverlay, onClick, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
    style={{ perspective: '1800px' }}
    className="flex flex-col items-center"
  >
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -6, rotateY: -5 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 280, damping: 28 }}
      style={{ transformStyle: 'preserve-3d' }}
      className="group relative w-[250px] sm:w-[295px] aspect-[3/4] cursor-pointer text-left focus:outline-none"
      aria-label={`${title} — ${roleLabel}`}
    >
      {/* Maço físico de folhas empilhadas na borda direita e inferior */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[7px] bottom-[-6px] left-[10px] right-[-7px] rounded-r-xl border-r-[4px] border-b-[4px] border-[#1d1108] shadow-[18px_28px_55px_rgba(0,0,0,0.92)]"
        style={{
          backgroundColor: '#d7c39c',
          backgroundImage:
            'repeating-linear-gradient(180deg, rgba(62,42,24,0.22) 0px, rgba(62,42,24,0.22) 1px, transparent 1px, transparent 3px)',
          transform: 'translateZ(-4px)',
        }}
      />

      {/* Capa física de couro gravada em ouro */}
      <div
        className="relative h-full w-full overflow-hidden rounded-r-xl rounded-l-[4px] border-[2px] border-[#120904] shadow-[0_18px_42px_rgba(0,0,0,0.88)] transition-shadow duration-300 group-hover:shadow-[0_28px_64px_rgba(0,0,0,0.96)]"
        style={{
          backgroundColor: '#1f1209',
          backgroundImage: 'url(./textures/leather-frame.jpg)',
          backgroundSize: '100% 100%',
          backgroundPosition: 'center',
        }}
      >
        {/* Pátina sutil diferenciando os dois tomos */}
        {tintOverlay && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: tintOverlay }}
          />
        )}

        {/* Sulcos e nervuras de lombada na margem esquerda */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#090402]/90 via-[#1f1008]/45 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1.5 flex w-3.5 flex-col justify-evenly opacity-60"
        >
          {[0, 1, 2, 3].map((rib) => (
            <div
              key={rib}
              className="h-2.5 w-full rounded-r-sm bg-gradient-to-b from-[#3d2614]/80 via-[#150b04] to-[#080402] shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
            />
          ))}
        </div>

        {/* Vinheta central para leitura do ouro envelhecido */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-7 rounded-lg"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(12,7,3,0.68) 0%, rgba(12,7,3,0.24) 64%, transparent 100%)',
          }}
        />

        {/* Gravação central em ouro envelhecido */}
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-11 sm:px-13 text-center">
          <div className="mb-3.5 text-[#d6b164]/85 transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)]">
            {icon}
          </div>

          <h2
            className="text-[18px] sm:text-[21px] font-bold uppercase tracking-[0.13em] leading-snug select-none"
            style={GOLD_FOIL_TEXT_STYLE}
          >
            {title}
          </h2>

          <div className="my-3.5 flex items-center justify-center gap-2.5 opacity-80">
            <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-[#c89b49]/75" />
            <span className="h-1.5 w-1.5 rotate-45 border border-[#c89b49]/85 bg-[#2d160b]" />
            <span className="h-[1px] w-10 bg-gradient-to-l from-transparent to-[#c89b49]/75" />
          </div>

          <span
            className="italic text-sm sm:text-base tracking-[0.1em]"
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              color: 'rgba(222, 189, 126, 0.88)',
              textShadow: '0 2px 4px rgba(0,0,0,0.95)',
            }}
          >
            {roleLabel}
          </span>

          {badgeText && (
            <span className="mt-4 inline-block border border-[#c89b49]/45 bg-[#1a0d06]/75 px-2.5 py-0.5 font-serif italic text-[11px] tracking-wide text-[#e8ca86]">
              {badgeText}
            </span>
          )}
        </div>
      </div>
    </motion.button>
  </motion.div>
);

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
      className="relative min-h-screen w-full overflow-x-clip flex flex-col items-center justify-between px-4 py-8 sm:py-10 select-none"
      style={{
        backgroundColor: '#0b0806',
        backgroundImage:
          'radial-gradient(ellipse at 50% 42%, rgba(44, 28, 16, 0.38) 0%, rgba(11, 8, 6, 0.94) 74%, #060403 100%), url(./textures/wood-desk.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="pointer-events-none fixed inset-0 bg-[#070504]/55" />

      <div className="relative z-10 w-full max-w-4xl flex-1 flex flex-col items-center justify-center gap-8 sm:gap-10">
        {/* Dois Tomos Físicos de Couro sobre a Mesa */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-10 md:gap-14">
          <LeatherTomeButton
            title="Códice do Aventureiro"
            roleLabel="Sou Jogador"
            badgeText={
              activeCampaignCode
                ? `${activeCampaignName || 'Mesa'} · ${activeCampaignCode}`
                : null
            }
            icon={<BookOpen className="h-8 w-8 stroke-[1.4]" />}
            onClick={() => onSelectPlayer()}
            delay={0.04}
          />

          <LeatherTomeButton
            title="Escudo do Mestre"
            roleLabel="Sou Mestre"
            icon={<Crown className="h-8 w-8 stroke-[1.4]" />}
            tintOverlay="radial-gradient(ellipse at center, rgba(84, 14, 14, 0.16) 0%, rgba(16, 6, 4, 0.32) 100%)"
            onClick={onSelectDm}
            delay={0.12}
          />
        </div>

        {/* Entrada discreta por código de convite */}
        <motion.form
          onSubmit={handleQuickJoin}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.22 }}
          className="flex items-center gap-2.5 border-b border-[#c89b49]/35 pb-1.5 px-2"
        >
          <span
            className="font-serif italic text-xs sm:text-sm text-[#c8b28e]/80"
            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
          >
            Código da mesa:
          </span>
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(normalizeCampaignCode(e.target.value))}
            placeholder="EX: K9X4M2"
            maxLength={8}
            aria-label="Código da campanha"
            className="w-36 bg-transparent text-center font-ink-num text-xs sm:text-sm uppercase tracking-[0.18em] text-[#f0d797] placeholder:text-[#a89069]/45 outline-none"
          />
          <button
            type="submit"
            disabled={!inviteCode.trim()}
            aria-label="Entrar na campanha"
            className="inline-flex items-center gap-1 font-serif italic text-xs sm:text-sm text-[#e5c47c] hover:text-[#f7e2ab] disabled:opacity-35 transition-colors cursor-pointer"
          >
            Entrar
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </motion.form>
      </div>

      {/* Rodapé discreto */}
      <footer className="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-serif italic text-[#c4b193]/65">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              backendMode === 'supabase' ? 'bg-emerald-400/80' : 'bg-amber-400/80'
            }`}
          />
          {backendMode === 'supabase' ? 'Online' : 'Modo Local'}
        </span>
        {onOpenLegal && (
          <>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('license')}
              className="underline decoration-[#c4b193]/35 hover:text-[#e8d5b5] cursor-pointer"
            >
              Licença
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="underline decoration-[#c4b193]/35 hover:text-[#e8d5b5] cursor-pointer"
            >
              Privacidade
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="underline decoration-[#c4b193]/35 hover:text-[#e8d5b5] cursor-pointer"
            >
              Termos
            </button>
          </>
        )}
      </footer>
    </div>
  );
};
