import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Backpack,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Palette,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  User,
  Wifi,
} from 'lucide-react';
import type { ActiveTab, PageTone, ThemeMode } from '../../types/dnd';
import type { LegalTabId } from '../legal/LegalInfoModal';
import type { GrimoireBookActions } from '../common/GrimoireColophonControls';
import { BaroqueCorner } from '../common/GrimoireIcons';

interface GrimoireFrameProps {
  activeTab: ActiveTab;
  theme: ThemeMode;
  pageTone?: PageTone;
  turnSeq?: number;
  turnDirection?: number;
  openingKey?: number;
  coverState?: 'closed' | 'opening' | 'open';
  characterName?: string;
  characterSubtitle?: string;
  bookActions?: GrimoireBookActions;
  onOpenCover?: () => void;
  onReturnToCover?: () => void;
  onCompleteOpening?: () => void;
  onTabChange: (tab: ActiveTab) => void;
  onOpenLegal?: (tab?: LegalTabId) => void;
  children: React.ReactNode;
}

const MobilePullTab: React.FC<{
  direction: 'down' | 'up';
  onClick: () => void;
  ariaLabel: string;
  className?: string;
}> = ({ direction, onClick, ariaLabel, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={ariaLabel}
    aria-expanded={direction === 'up'}
    className={`group relative flex items-center justify-center w-[76px] h-[24px] cursor-pointer active:scale-95 transition-transform focus:outline-none ${className}`}
    style={{
      filter: 'drop-shadow(0 3px 6px rgba(18, 10, 4, 0.45))',
    }}
  >
    {/* Corpo em pergaminho com recorte em ponta de fita/brasão */}
    <span
      className="pointer-events-none absolute inset-0"
      style={{
        clipPath: 'polygon(0% 0%, 100% 0%, 92% 72%, 50% 100%, 8% 72%)',
        backgroundColor: '#ead8b7',
        backgroundImage: 'url(./textures/tab-vellum.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    />
    {/* Contorno duplo artesanal e ornamentos laterais */}
    <svg
      viewBox="0 0 76 24"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <path
        d="M 1 0.5 L 7 17 L 38 23.2 L 69 17 L 75 0.5"
        fill="none"
        stroke="var(--ink-border)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M 4.5 1 L 9.5 15 L 38 20.4 L 66.5 15 L 71.5 1"
        fill="none"
        stroke="var(--ink-border-soft)"
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      {/* Pequenos losangos ornamentais ladeando a seta */}
      <path d="M 18 9.5 L 20.5 7.5 L 23 9.5 L 20.5 11.5 Z" fill="var(--ink-accent)" opacity="0.65" />
      <path d="M 53 9.5 L 55.5 7.5 L 58 9.5 L 55.5 11.5 Z" fill="var(--ink-accent)" opacity="0.65" />
    </svg>
    <span className="relative z-10 -mt-0.5 text-[var(--ink-accent)] transition-transform duration-150 group-hover:translate-y-[1px]">
      {direction === 'down' ? (
        <ChevronDown className="h-3.5 w-3.5 stroke-[2.3]" />
      ) : (
        <ChevronUp className="h-3.5 w-3.5 stroke-[2.3]" />
      )}
    </span>
  </button>
);

const MOBILE_NAV_ITEMS: Array<{
  id: ActiveTab;
  shortLabel: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'profile', shortLabel: 'Perfil', Icon: User },
  { id: 'attributes-skills', shortLabel: 'Atributos', Icon: Shield },
  { id: 'features', shortLabel: 'Habilidades', Icon: Swords },
  { id: 'spells', shortLabel: 'Magias', Icon: Sparkles },
  { id: 'inventory', shortLabel: 'Mochila', Icon: Backpack },
];

const LeatherCoverFace: React.FC<{
  characterName?: string;
}> = React.memo(({ characterName }) => {
  const trimmedName = characterName?.trim();

  return (
    <div
      className="relative h-full w-full rounded-r-xl border-[2px] border-[#120904] shadow-[16px_26px_60px_rgba(0,0,0,0.94)] overflow-hidden flex items-center justify-center p-6 sm:p-10"
      style={{
        backgroundColor: '#1f1209',
        backgroundImage: 'url(./textures/leather-frame.jpg)',
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
      }}
    >
      {/* Sulcos e nervuras de lombada na margem esquerda */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#090402]/90 via-[#1f1008]/45 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-1.5 w-3.5 flex flex-col justify-evenly opacity-55">
        {[0, 1, 2, 3].map((rib) => (
          <div
            key={rib}
            className="h-2.5 w-full rounded-r-sm bg-gradient-to-b from-[#3d2614]/80 via-[#150b04] to-[#080402] shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
          />
        ))}
      </div>

      {/* Vinheta central sutil para contraste da gravação dourada sobre o couro */}
      <div
        className="pointer-events-none absolute inset-10 rounded-lg"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(14,8,4,0.62) 0%, rgba(14,8,4,0.22) 64%, transparent 100%)',
        }}
      />

      {/* Moldura interna discreta e gravação em ouro envelhecido (somente Códice do Aventureiro) */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-10 sm:px-14 text-center">
        <div className="space-y-3">
          <h1
            className="text-xl sm:text-[26px] xl:text-[30px] font-bold uppercase tracking-[0.14em] leading-snug select-none"
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              backgroundImage:
                'linear-gradient(174deg, #f0d797 0%, #c89b49 42%, #8a5e1f 74%, #d6b164 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter:
                'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.96)) drop-shadow(0 -1px 0 rgba(255, 232, 180, 0.16))',
              opacity: 0.9,
            }}
          >
            Códice do Aventureiro
          </h1>

          <div className="mx-auto flex items-center justify-center gap-2.5 opacity-80">
            <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-[#b88b42]/70" />
            <span className="h-1.5 w-1.5 rotate-45 border border-[#c89b49]/80 bg-[#2d160b]/85" />
            <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-[#b88b42]/70" />
          </div>

          {trimmedName && (
            <p
              className="italic text-xs sm:text-sm tracking-[0.08em]"
              style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                color: 'rgba(210, 173, 108, 0.85)',
                textShadow: '0 2px 4px rgba(0,0,0,0.95)',
              }}
            >
              {trimmedName}
            </p>
          )}
        </div>
      </div>
    </div>
  );
});

interface TabSpec {
  id: ActiveTab;
  label: string;
  vertical: boolean;
  topPercent: string;
  heightPercent: string;
  inactiveWidth: number;
  activeWidth: number;
  /** Caminho normalizado (0..1) do recorte orgânico em pergaminho rasgado */
  clipPathD: string;
  /** Caminho aberto (viewBox 0..100) do contorno em tinta (sem fechar borda direita presa às páginas) */
  inkStrokeD: string;
  /** Linha sutil de dobra/brilho na margem externa do papel */
  highlightD: string;
  /** Inclinação sutil ao passar o cursor simulando folheio físico */
  hoverTiltDeg: number;
}

const TABS: TabSpec[] = [
  {
    id: 'profile',
    label: 'Perfil',
    vertical: false,
    topPercent: '9.5%',
    heightPercent: '12.2%',
    inactiveWidth: 112,
    activeWidth: 152,
    clipPathD:
      'M 1,0.16 C 0.72,0.15 0.44,0.03 0.14,0.05 C 0.05,0.07 0.03,0.40 0.05,0.72 C 0.07,0.88 0.34,0.94 0.66,0.92 C 0.84,0.91 0.94,0.94 1,0.95 Z',
    inkStrokeD:
      'M 100,16 C 72,15 44,3 14,5 C 5,7 3,40 5,72 C 7,88 34,94 66,92 C 84,91 94,94 100,95',
    highlightD: 'M 94,20 C 68,19 44,7 16,9 C 9,11 7,38 9,68',
    hoverTiltDeg: 1.4,
  },
  {
    id: 'attributes-skills',
    label: 'Atributos\ne Perícias',
    vertical: false,
    topPercent: '23.8%',
    heightPercent: '15.2%',
    inactiveWidth: 126,
    activeWidth: 170,
    clipPathD:
      'M 1,0.15 C 0.80,0.22 0.62,0.21 0.38,0.11 C 0.24,0.05 0.15,0.04 0.10,0.08 L 0.06,0.11 L 0.04,0.43 L 0.07,0.47 L 0.03,0.52 C 0.03,0.68 0.05,0.80 0.08,0.84 C 0.24,0.89 0.58,0.87 0.80,0.92 C 0.91,0.94 0.96,0.95 1,0.94 Z',
    inkStrokeD:
      'M 100,15 C 80,22 62,21 38,11 C 24,5 15,4 10,8 L 6,11 L 4,43 L 7,47 L 3,52 C 3,68 5,80 8,84 C 24,89 58,87 80,92 C 91,94 96,95 100,94',
    highlightD: 'M 94,19 C 74,26 60,24 38,15 C 24,9 16,8 11,12',
    hoverTiltDeg: -1.1,
  },
  {
    id: 'features',
    label: 'Habilidades',
    vertical: true,
    topPercent: '41.2%',
    heightPercent: '15.6%',
    inactiveWidth: 96,
    activeWidth: 112,
    clipPathD:
      'M 1,0.05 C 0.70,0.06 0.38,0.07 0.14,0.09 C 0.07,0.10 0.05,0.26 0.07,0.48 L 0.12,0.51 L 0.06,0.55 C 0.06,0.74 0.08,0.89 0.14,0.92 C 0.42,0.95 0.72,0.92 1,0.91 Z',
    inkStrokeD:
      'M 100,5 C 70,6 38,7 14,9 C 7,10 5,26 7,48 L 12,51 L 6,55 C 6,74 8,89 14,92 C 42,95 72,92 100,91',
    highlightD: 'M 14,13 C 10,34 10,60 13,86',
    hoverTiltDeg: 1.2,
  },
  {
    id: 'spells',
    label: 'Magias',
    vertical: true,
    topPercent: '58.6%',
    heightPercent: '14.6%',
    inactiveWidth: 96,
    activeWidth: 112,
    clipPathD:
      'M 1,0.03 C 0.68,0.05 0.36,0.06 0.14,0.08 C 0.08,0.09 0.06,0.16 0.07,0.25 L 0.12,0.28 L 0.06,0.31 C 0.05,0.44 0.06,0.56 0.08,0.65 L 0.13,0.68 L 0.07,0.72 C 0.07,0.83 0.08,0.91 0.14,0.93 C 0.40,0.95 0.72,0.92 1,0.91 Z',
    inkStrokeD:
      'M 100,3 C 68,5 36,6 14,8 C 8,9 6,16 7,25 L 12,28 L 6,31 C 5,44 6,56 8,65 L 13,68 L 7,72 C 7,83 8,91 14,93 C 40,95 72,92 100,91',
    highlightD: 'M 14,12 C 10,32 10,58 13,86',
    hoverTiltDeg: -1.5,
  },
  {
    id: 'inventory',
    label: 'Inventário',
    vertical: true,
    topPercent: '75.0%',
    heightPercent: '15.6%',
    inactiveWidth: 96,
    activeWidth: 112,
    clipPathD:
      'M 1,0.04 C 0.70,0.06 0.38,0.05 0.14,0.08 C 0.07,0.09 0.05,0.28 0.07,0.52 C 0.08,0.64 0.09,0.70 0.09,0.72 L 0.15,0.76 L 0.08,0.80 C 0.08,0.88 0.10,0.93 0.18,0.94 C 0.44,0.96 0.74,0.93 1,0.92 Z',
    inkStrokeD:
      'M 100,4 C 70,6 38,5 14,8 C 7,9 5,28 7,52 C 8,64 9,70 9,72 L 15,76 L 8,80 C 8,88 10,93 18,94 C 44,96 74,93 100,92',
    highlightD: 'M 14,12 C 11,34 11,58 14,88',
    hoverTiltDeg: 1.4,
  },
];

const PRELOAD_TEXTURES = [
  './textures/book-open-clean.webp',
  './textures/attribute-cartouche.webp',
  './textures/page-left-vellum.jpg',
  './textures/page-right-vellum.jpg',
  './textures/page-turn-left.jpg',
  './textures/page-turn-right.jpg',
  './textures/tab-vellum.jpg',
];

const CASCADE_TIMES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1] as const;
const CASCADE_ROOT_ANGLES = [0, -8.5, -30, -60, -93, -126, -153, -172.5, -180] as const;
const CASCADE_FLEX_BELL = [0, -6.5, -12.5, -14.5, -13, -9.5, -5.5, -2.0, 0] as const;
const CASCADE_FLEX_WEIGHTS = [0, 0.95, 1.35] as const;
const CASCADE_SEGMENTS = 3;

interface CascadeLeafSpec {
  id: string;
  delay: number;
  duration: number;
  zOffset: number;
  chapterHint: string;
  accentColor: string;
  isFinal?: boolean;
}

const DESKTOP_CASCADE_LEAVES: readonly CascadeLeafSpec[] = [
  { id: 'c1', delay: 0.22, duration: 0.52, zOffset: 6, chapterHint: 'Inventário', accentColor: 'rgba(122, 24, 24, 0.16)' },
  { id: 'c2', delay: 0.38, duration: 0.56, zOffset: 3, chapterHint: 'Magias', accentColor: 'rgba(69, 36, 102, 0.16)' },
  { id: 'c3', delay: 0.54, duration: 0.66, zOffset: 0, chapterHint: 'Atributos', accentColor: 'rgba(36, 26, 17, 0.16)', isFinal: true },
];

const FlyleafPaperVisual: React.FC<{ side: 'front' | 'back'; chapterHint: string; accentColor: string }> = ({
  side,
  chapterHint,
  accentColor,
}) => (
  <div className="relative h-full w-full p-[6%] flex flex-col justify-between select-none">
    {/* Moldura dupla sutil evocando texto/tinta passando rapidamente no folheio */}
    <div
      className="h-full w-full border border-[#3a2819]/20 p-[6%] flex flex-col justify-between"
      style={{ boxShadow: 'inset 0 0 0 3px rgba(235, 217, 184, 0.35), inset 0 0 0 4px rgba(58, 40, 25, 0.12)' }}
    >
      <div className="flex items-center justify-between border-b pb-1" style={{ borderColor: accentColor }}>
        <span className="font-calligraphy text-xs tracking-wider text-[#2c1d10]/45">
          {side === 'front' ? chapterHint : 'Códice'}
        </span>
        <span className="h-1.5 w-1.5 rotate-45 border border-[#5e4427]/30" />
      </div>

      <div
        className="flex-1 my-3 opacity-65"
        style={{
          backgroundImage:
            'repeating-linear-gradient(180deg, rgba(60, 42, 24, 0.13) 0px, rgba(60, 42, 24, 0.13) 1px, transparent 1px, transparent 18px)',
        }}
      />

      <div className="h-[1px] w-full bg-[#3a2819]/18" />
    </div>
  </div>
);

interface CascadeLeafChainProps {
  index: number;
  spec: CascadeLeafSpec;
  onFinalComplete?: () => void;
}

const CascadeLeafChain: React.FC<CascadeLeafChainProps> = ({ index, spec, onFinalComplete }) => {
  const isRoot = index === 0;
  const weight = CASCADE_FLEX_WEIGHTS[index];

  const rotateYKeyframes = isRoot
    ? [...CASCADE_ROOT_ANGLES]
    : CASCADE_FLEX_BELL.map((deg) => deg * weight);

  const frontLeftPercent = -(index * 100);
  const backLeftPercent = -((CASCADE_SEGMENTS - 1 - index) * 100);

  const frontShadeOpacity = [0.02, 0.07 + index * 0.015, 0.14 + index * 0.02, 0.24, 0.3, 0.34, 0.28, 0.18, 0.08];
  const backShadeOpacity = [0.34, 0.34, 0.3, 0.24, 0.18, 0.12, 0.06, 0.02, 0];
  const crestHighlightOpacity = [0, 0.08, 0.16, 0.24, 0.28, 0.2, 0.1, 0.03, 0];

  const hingeStyle: React.CSSProperties = isRoot
    ? {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: '50%',
        width: '16.6667%',
        transformOrigin: 'left center',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
      }
    : {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 'calc(100% - 0.5px)',
        width: '100%',
        transformOrigin: 'left center',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
      };

  const leafContent = (
    <motion.div
      style={hingeStyle}
      initial={{ rotateY: 0 }}
      animate={{ rotateY: rotateYKeyframes }}
      transition={{
        duration: spec.duration,
        delay: spec.delay,
        times: [...CASCADE_TIMES],
        ease: 'linear',
      }}
      onAnimationComplete={isRoot && spec.isFinal ? onFinalComplete : undefined}
    >
      {/* Face Frontal da Folha Passando */}
      <div
        className="turn-strip-face absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(0deg) translateZ(0.3px)',
        }}
        aria-hidden="true"
      >
        <div
          className="absolute top-0 bottom-0"
          style={{
            left: `${frontLeftPercent}%`,
            width: '300%',
            backgroundColor: '#e5d1ab',
            backgroundImage: 'url(./textures/page-turn-right.jpg)',
            backgroundSize: '100% 100%',
          }}
        >
          <FlyleafPaperVisual side="front" chapterHint={spec.chapterHint} accentColor={spec.accentColor} />
        </div>

        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to right, rgba(255,244,214,0.06), rgba(255,244,214,0.34) 52%, rgba(255,244,214,0.08))',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: crestHighlightOpacity }}
          transition={{ duration: spec.duration, delay: spec.delay, times: [...CASCADE_TIMES], ease: 'linear' }}
        />

        <motion.div
          className="absolute inset-0 pointer-events-none bg-[#170c05]"
          initial={{ opacity: 0.02 }}
          animate={{ opacity: frontShadeOpacity }}
          transition={{ duration: spec.duration, delay: spec.delay, times: [...CASCADE_TIMES], ease: 'linear' }}
        />
      </div>

      {/* Verso da Folha Passando */}
      <div
        className="turn-strip-face absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(180deg) translateZ(0.3px)',
        }}
        aria-hidden="true"
      >
        <div
          className="absolute top-0 bottom-0"
          style={{
            left: `${backLeftPercent}%`,
            width: '300%',
            backgroundColor: '#e5d1ab',
            backgroundImage: 'url(./textures/page-turn-left.jpg)',
            backgroundSize: '100% 100%',
          }}
        >
          <FlyleafPaperVisual side="back" chapterHint={spec.chapterHint} accentColor={spec.accentColor} />
        </div>

        <motion.div
          className="absolute inset-0 pointer-events-none bg-[#160b05]"
          initial={{ opacity: 0.34 }}
          animate={{ opacity: backShadeOpacity }}
          transition={{ duration: spec.duration, delay: spec.delay, times: [...CASCADE_TIMES], ease: 'linear' }}
        />
      </div>

      {index < CASCADE_SEGMENTS - 1 && (
        <CascadeLeafChain index={index + 1} spec={spec} onFinalComplete={onFinalComplete} />
      )}
    </motion.div>
  );

  if (isRoot && spec.zOffset !== 0) {
    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          transform: `translateZ(${spec.zOffset}px)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {leafContent}
      </div>
    );
  }

  return leafContent;
};

export const GrimoireFrame: React.FC<GrimoireFrameProps> = React.memo(({
  activeTab,
  theme,
  pageTone = 'classic',
  turnSeq: _turnSeq = 0,
  turnDirection: _turnDirection = 1,
  openingKey = 0,
  coverState = 'open',
  characterName,
  characterSubtitle,
  bookActions,
  onOpenCover,
  onReturnToCover,
  onCompleteOpening,
  onTabChange,
  onOpenLegal,
  children,
}) => {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const openingFinishedRef = useRef(false);
  const isGothic = theme === 'gothic-dark';
  const pageToneOverlayStyle: React.CSSProperties | null = (() => {
    switch (pageTone) {
      case 'ivory':
        return { backgroundColor: 'rgba(255, 250, 236, 0.28)', mixBlendMode: 'soft-light' };
      case 'sepia':
        return { backgroundColor: 'rgba(138, 92, 34, 0.16)', mixBlendMode: 'multiply' };
      case 'moonlit':
        return {
          backgroundColor: 'rgba(62, 92, 128, 0.22)',
          mixBlendMode: 'color',
          boxShadow: 'inset 0 0 42px rgba(24, 38, 58, 0.16)',
        };
      default:
        return null;
    }
  })();
  const [isCoverHovered, setIsCoverHovered] = useState(false);
  const [isMobileHeaderOpen, setIsMobileHeaderOpen] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktopViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isClosed = coverState === 'closed';
  const coverHovered = isClosed && isCoverHovered;
  const isOpening = coverState === 'opening';
  const showDesktopCoverOpening = isOpening && isDesktopViewport;
  const showMobileCoverOpening = isOpening && !isDesktopViewport;

  const handleCoverClick = useCallback(() => {
    setIsCoverHovered(false);
    onOpenCover?.();
  }, [onOpenCover]);

  const completeOpeningOnce = useCallback(() => {
    if (openingFinishedRef.current) return;
    openingFinishedRef.current = true;
    onCompleteOpening?.();
  }, [onCompleteOpening]);

  useEffect(() => {
    if (!isOpening) {
      openingFinishedRef.current = false;
      return;
    }
    // Timer de segurança caso reducedMotion ou aba em segundo plano pulem callbacks
    const fallbackMs = isDesktopViewport ? 1450 : 1220;
    const timer = window.setTimeout(completeOpeningOnce, fallbackMs);
    return () => window.clearTimeout(timer);
  }, [isOpening, openingKey, isDesktopViewport, completeOpeningOnce]);

  // Pré-carrega texturas do miolo enquanto o Códice repousa fechado sobre a mesa
  useEffect(() => {
    if (typeof window === 'undefined') return;
    PRELOAD_TEXTURES.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const handleTabNavKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let targetIdx: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      targetIdx = (idx + 1) % TABS.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      targetIdx = (idx - 1 + TABS.length) % TABS.length;
    } else if (e.key === 'Home') {
      targetIdx = 0;
    } else if (e.key === 'End') {
      targetIdx = TABS.length - 1;
    }

    if (targetIdx !== null) {
      e.preventDefault();
      const targetTab = TABS[targetIdx];
      onTabChange(targetTab.id);
      window.requestAnimationFrame(() => {
        tabRefs.current[targetIdx]?.focus();
      });
    }
  };

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-clip flex flex-col items-center select-none ${
        isClosed
          ? 'justify-center py-4 px-3 lg:py-3 lg:px-4'
          : 'justify-start lg:justify-center p-0 lg:py-3 lg:px-4'
      }`}
      style={{
        backgroundColor: '#0b0806',
        backgroundImage:
          'radial-gradient(ellipse at 52% 52%, rgba(38, 25, 14, 0.32) 0%, rgba(11, 8, 6, 0.94) 72%, #060403 100%), url(./textures/wood-desk.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Escurecimento sutil da mesa para contraste com o couro */}
      <div className="pointer-events-none fixed inset-0 bg-[#070504]/68" />

      {/* CAPA FECHADA NO MOBILE/TABLET (< lg) — TOQUE PARA ABRIR O TOMO */}
      {isClosed && !isDesktopViewport && (
        <div
          className="relative z-20 flex w-full max-w-[360px] flex-col items-center justify-center py-2"
          style={{ perspective: '2400px' }}
        >
          <div className="relative w-full aspect-[664/732]" style={{ perspective: '2400px' }}>
            {/* Bloco lateral de folhas empilhadas recuado atrás da tampa */}
            <div
              className="pointer-events-none absolute top-[6px] bottom-[-6px] left-2 right-[-7px] rounded-r-xl border-r-[5px] border-b-[5px] border-[#24160c] shadow-[0_28px_60px_rgba(0,0,0,0.92)]"
              style={{
                backgroundColor: '#d7c39c',
                backgroundImage:
                  'repeating-linear-gradient(180deg, rgba(62,42,24,0.18) 0px, rgba(62,42,24,0.18) 1px, transparent 1px, transparent 3px)',
                transform: 'translateZ(-3px)',
              }}
            />

            <motion.div
              className="pointer-events-none relative h-full w-full"
              style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
              initial={false}
              animate={{
                rotateY: coverHovered ? -4 : 0,
                scale: coverHovered ? 1.008 : 1,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 38, mass: 0.9 }}
            >
              <LeatherCoverFace
                characterName={characterName}
              />
            </motion.div>

            <button
              type="button"
              onClick={handleCoverClick}
              onMouseEnter={() => setIsCoverHovered(true)}
              onMouseLeave={() => setIsCoverHovered(false)}
              className="absolute inset-0 cursor-pointer focus:outline-none bg-transparent"
              style={{ transform: 'translateZ(20px)' }}
              aria-label="Abrir Códice do Aventureiro"
            />
          </div>

          <p className="mt-4 font-serif italic text-xs tracking-wide text-[#cbb286]/80">
            Toque no tomo para abrir
          </p>
        </div>
      )}

      {/* Palco Central do Grimório (Capa Fechada no Desktop -> Abertura 3D -> Livro Aberto + Abas) */}
      {!(isClosed && !isDesktopViewport) && (
        <div className="relative z-10 w-full max-w-[1360px] lg:pl-[104px] flex-1 lg:flex-none flex flex-col">
          {/* MENU RETRÁTIL SUPERIOR EM PERGAMINHO ORNAMENTADO (< lg) */}
          {!isClosed && (
            <>
              {/* Lingueta ornamentada fixa no topo para abrir o menu sem ocupar a tela */}
              {!isMobileHeaderOpen && (
                <div className="no-print fixed top-0 left-1/2 -translate-x-1/2 z-40 flex lg:hidden">
                  <MobilePullTab
                    direction="down"
                    onClick={() => setIsMobileHeaderOpen(true)}
                    ariaLabel="Abrir menu superior do grimório"
                  />
                </div>
              )}

              <AnimatePresence>
                {isMobileHeaderOpen && (
                  <>
                    <motion.div
                      key="mobile-header-backdrop"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      onClick={() => setIsMobileHeaderOpen(false)}
                      className="no-print fixed inset-0 z-40 lg:hidden bg-black/40"
                    />
                    <motion.header
                      key="mobile-header-bar"
                      initial={{ y: '-100%', opacity: 0.9 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: '-100%', opacity: 0.9 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.72 }}
                      className="no-print fixed top-0 inset-x-0 z-50 lg:hidden border-b-2 border-[var(--ink-border)] shadow-[0_14px_36px_rgba(0,0,0,0.78)] text-[#1c1209]"
                      style={{
                        backgroundColor: '#e9d8b6',
                        backgroundImage: 'url(./textures/tab-vellum.jpg)',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      {/* Moldura interna e cantoneiras barrocas */}
                      <div className="pointer-events-none absolute inset-[4px] border border-[var(--ink-border-soft)]" />
                      <BaroqueCorner
                        position="top-left"
                        size={20}
                        className="absolute top-0.5 left-0.5 opacity-80 text-[var(--ink-border)]"
                      />
                      <BaroqueCorner
                        position="top-right"
                        size={20}
                        className="absolute top-0.5 right-0.5 opacity-80 text-[var(--ink-border)]"
                      />
                      <BaroqueCorner
                        position="bottom-left"
                        size={20}
                        className="absolute bottom-0.5 left-0.5 opacity-80 text-[var(--ink-border)]"
                      />
                      <BaroqueCorner
                        position="bottom-right"
                        size={20}
                        className="absolute bottom-0.5 right-0.5 opacity-80 text-[var(--ink-border)]"
                      />

                      <div className="relative z-10 px-4 pt-2.5 pb-2 ink-multiply">
                        {/* Identidade centralizada em caligrafia */}
                        <div className="text-center pb-2 border-b border-[var(--ink-border-soft)]/70">
                          <div className="truncate font-calligraphy text-[21px] leading-tight text-[var(--ink-accent)] tracking-wide">
                            {characterName?.trim() || 'Códice do Aventureiro'}
                          </div>
                          {characterSubtitle && (
                            <div className="truncate font-serif italic text-[11px] leading-tight text-[#5c462e] mt-0.5">
                              {characterSubtitle}
                            </div>
                          )}
                        </div>

                        {/* Ações claras em faixa manuscrita */}
                        <div className="grid grid-cols-5 divide-x divide-[var(--ink-border-soft)]/50 pt-1.5">
                          {(bookActions?.onReturnToPortal || onReturnToCover) && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsMobileHeaderOpen(false);
                                if (bookActions?.onReturnToPortal) {
                                  bookActions.onReturnToPortal();
                                } else {
                                  onReturnToCover?.();
                                }
                              }}
                              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[#3b2816] hover:text-[var(--ink-accent)] active:scale-95 transition-all cursor-pointer"
                            >
                              <BookOpen className="h-4 w-4 text-[var(--ink-accent)]" />
                              <span className="font-serif italic text-[10.5px] font-semibold">
                                {bookActions?.onReturnToPortal ? 'Início' : 'Capa'}
                              </span>
                            </button>
                          )}

                          {bookActions?.onOpenOnlineModal && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsMobileHeaderOpen(false);
                                bookActions.onOpenOnlineModal?.();
                              }}
                              className={`flex flex-col items-center justify-center gap-0.5 py-1 active:scale-95 transition-all cursor-pointer ${
                                bookActions.isOnlineConnected
                                  ? 'text-[#1c5937]'
                                  : 'text-[#3b2816] hover:text-[var(--ink-accent)]'
                              }`}
                            >
                              <Wifi
                                className={`h-4 w-4 ${
                                  bookActions.isOnlineConnected
                                    ? 'text-[#1c5937]'
                                    : 'text-[var(--ink-accent)]'
                                }`}
                              />
                              <span className="font-serif italic text-[10.5px] font-semibold">
                                {bookActions.isOnlineConnected ? 'Online' : 'Mesa'}
                              </span>
                            </button>
                          )}

                          {bookActions && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsMobileHeaderOpen(false);
                                bookActions.onOpenSheetDrawer();
                              }}
                              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[#3b2816] hover:text-[var(--ink-accent)] active:scale-95 transition-all cursor-pointer"
                            >
                              <ScrollText className="h-4 w-4 text-[var(--ink-accent)]" />
                              <span className="font-serif italic text-[10.5px] font-semibold">
                                Fichas ({bookActions.sheetCount})
                              </span>
                            </button>
                          )}

                          {bookActions?.onOpenColors && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsMobileHeaderOpen(false);
                                bookActions.onOpenColors?.();
                              }}
                              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[#3b2816] hover:text-[var(--ink-accent)] active:scale-95 transition-all cursor-pointer"
                            >
                              <Palette className="h-4 w-4 text-[var(--ink-accent)]" />
                              <span className="font-serif italic text-[10.5px] font-semibold">Cores</span>
                            </button>
                          )}

                          {bookActions && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsMobileHeaderOpen(false);
                                bookActions.onExportJson();
                              }}
                              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[#3b2816] hover:text-[var(--ink-accent)] active:scale-95 transition-all cursor-pointer"
                            >
                              <Download className="h-4 w-4 text-[var(--ink-accent)]" />
                              <span className="font-serif italic text-[10.5px] font-semibold">Salvar</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Lingueta inferior ornamentada para recolher */}
                      <div className="absolute left-1/2 -translate-x-1/2 -bottom-[24px] flex">
                        <MobilePullTab
                          direction="up"
                          onClick={() => setIsMobileHeaderOpen(false)}
                          ariaLabel="Recolher menu superior"
                        />
                      </div>
                    </motion.header>
                  </>
                )}
              </AnimatePresence>
            </>
          )}

          {/* O LIVRO FÍSICO ABERTO / FECHADO (1328 x 732 NO DESKTOP — FÓLIO DE BOLSO NO MOBILE) */}
          <motion.div
            className="relative mx-auto w-full flex-1 lg:flex-none lg:aspect-[1328/732] max-w-[1260px] lg:max-h-[calc(100vh-28px)] flex flex-col lg:block"
            initial={false}
            animate={
              isClosed && isDesktopViewport
                ? { x: 'calc(-25% - 52px)', scale: 0.96 }
                : { x: 0, scale: 1 }
            }
            transition={{
              duration: 0.98,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {/* Sombra realista projetada pelo livro aberto sobre a mesa (oculta enquanto fechado) */}
            {!isClosed && (
              <motion.div
                initial={showDesktopCoverOpening ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.42, delay: showDesktopCoverOpening ? 0.18 : 0, ease: 'easeOut' }}
                className="pointer-events-none hidden lg:block absolute inset-[2%] rounded-xl shadow-[0_26px_65px_rgba(0,0,0,0.95)]"
              />
            )}

            {/* ABAS LATERAIS EM PERGAMINHO ORGÂNICO INTEGRADAS ÀS PÁGINAS (EMERGEM AO FINAL DA CASCATA NO PERFIL) */}
            {!isClosed && (
              <motion.nav
                aria-label="Abas do Grimório"
                role="tablist"
                aria-orientation="vertical"
                initial={showDesktopCoverOpening ? { opacity: 0, x: 16 } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.36,
                  delay: showDesktopCoverOpening ? 0.78 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="no-print hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-full"
              >
                {/* ClipPaths SVG normalizados (0..1) preservando curvas orgânicas e entalhes de papel */}
                <svg className="absolute h-0 w-0 pointer-events-none" aria-hidden="true">
                  <defs>
                    {TABS.map((tab) => (
                      <clipPath key={`clip-${tab.id}`} id={`grimoire-tab-clip-${tab.id}`} clipPathUnits="objectBoundingBox">
                        <path d={tab.clipPathD} />
                      </clipPath>
                    ))}
                  </defs>
                </svg>

                {TABS.map((tab, idx) => {
                  const isActive = activeTab === tab.id;

                  return (
                    <div
                      key={tab.id}
                      className="pointer-events-none absolute"
                      style={{
                        top: tab.topPercent,
                        height: tab.heightPercent,
                        width: tab.activeWidth,
                        right: '95.1%',
                        zIndex: isActive ? 24 : 18,
                        perspective: '800px',
                        filter: 'drop-shadow(-3px 4px 5px rgba(0, 0, 0, 0.74))',
                        WebkitMaskImage: isActive
                          ? 'linear-gradient(to right, #000 0%, #000 84%, transparent 100%)'
                          : 'linear-gradient(to right, #000 0%, #000 80%, rgba(0,0,0,0.4) 90%, transparent 98%)',
                        maskImage: isActive
                          ? 'linear-gradient(to right, #000 0%, #000 84%, transparent 100%)'
                          : 'linear-gradient(to right, #000 0%, #000 80%, rgba(0,0,0,0.4) 90%, transparent 98%)',
                      }}
                    >
                      <motion.button
                        ref={(el) => {
                          tabRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => onTabChange(tab.id)}
                        onKeyDown={(e) => handleTabNavKeyDown(e, idx)}
                        initial={false}
                        animate={{
                          x: isActive ? -5 : 13,
                          rotateY: isActive ? -2 : 0,
                          rotateZ: 0,
                        }}
                        whileHover={{
                          x: isActive ? -10 : 1,
                          rotateY: isActive ? -4 : -7,
                          rotateZ: tab.hoverTiltDeg,
                        }}
                        whileTap={{
                          scale: 0.98,
                          x: isActive ? -3 : 7,
                        }}
                        transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.6 }}
                        className="pointer-events-auto relative h-full w-full flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#c79d58]"
                        style={{
                          transformOrigin: 'right center',
                          willChange: 'transform',
                          clipPath: `url(#grimoire-tab-clip-${tab.id})`,
                          backgroundColor: isActive ? '#efe0bf' : '#c8a979',
                          backgroundImage: 'url(./textures/tab-vellum.jpg)',
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }}
                        title={`Ir para ${tab.label.replace('\n', ' ')}`}
                      >
                        {/* Dobra/encaixe realista onde o marca-página entra entre as folhas */}
                        <span
                          className="pointer-events-none absolute inset-0 transition-opacity duration-150"
                          style={{
                            background: isActive
                              ? 'linear-gradient(to left, rgba(46,28,12,0.20) 0%, rgba(255,248,230,0.22) 22%, transparent 65%, rgba(36,22,10,0.10) 100%)'
                              : 'linear-gradient(to left, rgba(16,8,3,0.72) 0%, rgba(42,24,10,0.44) 22%, rgba(92,58,24,0.22) 55%, rgba(68,42,18,0.26) 100%)',
                          }}
                          aria-hidden="true"
                        />

                        {/* Contorno externo e filetes internos de marca-página */}
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="pointer-events-none absolute inset-0 h-full w-full"
                          aria-hidden="true"
                        >
                          <path
                            d={tab.highlightD}
                            fill="none"
                            stroke={isActive ? 'var(--ink-accent)' : 'var(--ink-border-soft)'}
                            strokeWidth={isActive ? '1.35' : '0.95'}
                            strokeOpacity={isActive ? 0.8 : 0.65}
                            vectorEffect="non-scaling-stroke"
                          />
                          <path
                            d={tab.inkStrokeD}
                            fill="none"
                            stroke={isActive ? 'var(--ink-border)' : 'var(--ink-border)'}
                            strokeWidth={isActive ? '1.6' : '1.25'}
                            strokeOpacity={isActive ? 0.95 : 0.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            vectorEffect="non-scaling-stroke"
                          />
                        </svg>

                        {/* Rótulo caligráfico legível na faixa visível do marca-página */}
                        <span
                          className={`relative z-10 font-calligraphy leading-[1.08] text-center whitespace-pre-line select-none ${
                            tab.vertical ? 'tab-vertical-text text-[14.5px] xl:text-[16px]' : 'text-[14.5px] xl:text-[16px]'
                          } ${
                            isActive
                              ? 'font-bold text-[var(--ink-accent)]'
                              : 'font-semibold text-[#1c130b] opacity-90'
                          }`}
                          style={
                            tab.vertical
                              ? {
                                  paddingLeft: isActive ? '44px' : '42px',
                                  paddingRight: '8px',
                                }
                              : {
                                  paddingLeft: '14px',
                                  paddingRight: isActive ? '54px' : '48px',
                                }
                          }
                        >
                          {tab.label}
                        </span>
                      </motion.button>
                    </div>
                  );
                })}
              </motion.nav>
            )}

            {/* CAMADA BASE DO LIVRO ABERTO: PNG EM 2K (CAPA + PILHAS DE FOLHAS + LOMBADA) */}
            {!isClosed && (
              <>
                <motion.img
                  src="./textures/book-open-clean.webp"
                  alt=""
                  draggable={false}
                  initial={showDesktopCoverOpening ? { clipPath: 'inset(0% 0% 0% 50%)' } : false}
                  animate={
                    showDesktopCoverOpening
                      ? { clipPath: ['inset(0% 0% 0% 50%)', 'inset(0% 0% 0% 50%)', 'inset(0% 0% 0% 0%)'] }
                      : { clipPath: 'none' }
                  }
                  transition={
                    showDesktopCoverOpening
                      ? { duration: 0.78, times: [0, 0.28, 0.56], ease: [0.22, 1, 0.36, 1] }
                      : { duration: 0 }
                  }
                  className={`hidden lg:block pointer-events-none absolute inset-0 w-full h-full object-fill z-[8] select-none ${
                    isGothic ? 'brightness-90 contrast-105' : ''
                  }`}
                />

                {/* CONTEÚDO ÚNICO DO LIVRO: z-[12] + folhas de guarda opacas que dão lugar à aba Perfil ao final do folheio */}
                {showDesktopCoverOpening ? (
                  <motion.div
                    initial={{ clipPath: 'inset(0% 0% 0% 50%)' }}
                    animate={{
                      clipPath: ['inset(0% 0% 0% 50%)', 'inset(0% 0% 0% 50%)', 'inset(0% 0% 0% 0%)'],
                    }}
                    transition={{
                      duration: 0.78,
                      times: [0, 0.28, 0.56],
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="relative z-20 lg:z-[12] flex-1 lg:flex-none mobile-vellum-surface border-t-[3px] border-l-[6px] border-r-[3px] border-[#24170d] px-1.5 pt-5 pb-[84px] shadow-[inset_10px_0_18px_-10px_rgba(24,13,5,0.45)] lg:rounded-none lg:border-0 lg:p-0 lg:shadow-none lg:bg-none lg:absolute lg:top-[3.6%] lg:bottom-[4.4%] lg:left-[4.2%] lg:right-[4.2%]"
                    style={
                      !isDesktopViewport
                        ? {
                            backgroundImage: 'url(./textures/mobile-folio-vellum.jpg)',
                            backgroundSize: '100% 100%',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat',
                          }
                        : undefined
                    }
                  >
                    {children}

                    {/* Folha de guarda esquerda: opaca até a 5ª folha pousar revelando Identidade do Personagem */}
                    <motion.div
                      className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 right-1/2 z-[15]"
                      style={{
                        backgroundColor: '#e5d1ab',
                        backgroundImage: 'url(./textures/page-turn-left.jpg)',
                        backgroundSize: '100% 100%',
                      }}
                      initial={{ opacity: 1 }}
                      animate={{ opacity: [1, 1, 0] }}
                      transition={{ duration: 1.18, times: [0, 0.74, 1], ease: [0.22, 1, 0.36, 1] }}
                    >
                      <FlyleafPaperVisual
                        side="back"
                        chapterHint="Prólogo"
                        accentColor="rgba(58, 40, 25, 0.16)"
                      />
                    </motion.div>

                    {/* Folha de guarda direita: opaca até a última folha começar a levantar revelando Crônicas & Aparência */}
                    <motion.div
                      className="pointer-events-none hidden lg:block absolute inset-y-0 left-1/2 right-0 z-[15]"
                      style={{
                        backgroundColor: '#e5d1ab',
                        backgroundImage: 'url(./textures/page-turn-right.jpg)',
                        backgroundSize: '100% 100%',
                      }}
                      initial={{ opacity: 1 }}
                      animate={{ opacity: [1, 1, 0] }}
                      transition={{ duration: 0.76, times: [0, 0.72, 1], ease: [0.22, 1, 0.36, 1] }}
                    >
                      <FlyleafPaperVisual
                        side="front"
                        chapterHint="Índice"
                        accentColor="rgba(58, 40, 25, 0.16)"
                      />
                    </motion.div>
                  </motion.div>
                ) : (
                  <div
                    className="relative z-20 lg:z-auto flex-1 lg:flex-none mobile-vellum-surface border-t-[3px] border-l-[6px] border-r-[3px] border-[#24170d] px-1.5 pt-5 pb-[84px] shadow-[inset_10px_0_18px_-10px_rgba(24,13,5,0.45)] lg:rounded-none lg:border-0 lg:p-0 lg:shadow-none lg:bg-none lg:absolute lg:top-[3.6%] lg:bottom-[4.4%] lg:left-[4.2%] lg:right-[4.2%]"
                    style={
                      !isDesktopViewport
                        ? {
                            backgroundImage: 'url(./textures/mobile-folio-vellum.jpg)',
                            backgroundSize: '100% 100%',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat',
                          }
                        : undefined
                    }
                  >
                    {children}
                    {pageToneOverlayStyle && (
                      <div
                        className="no-print pointer-events-none lg:hidden absolute inset-0 z-[21]"
                        style={pageToneOverlayStyle}
                      />
                    )}
                    {isGothic && (
                      <div className="no-print pointer-events-none lg:hidden absolute inset-0 z-[22] bg-[#160d06]/18 mix-blend-multiply" />
                    )}
                  </div>
                )}

                {pageToneOverlayStyle && (
                  <div
                    className="no-print pointer-events-none hidden lg:block absolute inset-[3.6%_4.2%_4.4%_4.2%] z-[21]"
                    style={pageToneOverlayStyle}
                  />
                )}

                {/* Penumbra quente do modo noturno aplicada só como película para jamais achatar preserve-3d */}
                {isGothic && (
                  <div className="no-print pointer-events-none hidden lg:block absolute inset-[3.6%_4.2%_4.4%_4.2%] z-[22] bg-[#160d06]/18 mix-blend-multiply" />
                )}
              </>
            )}

            {/* CAPA FECHADA INTERATIVA (DESKTOP — CENTRALIZADA NA MESA; CLIQUE ABRE O TOMO) */}
            {isClosed && isDesktopViewport && (
              <div
                className="no-print hidden lg:block absolute inset-0 z-50"
                style={{ perspective: '3500px' }}
              >
                {/* Maço fechado de folhas empilhadas recuado no eixo Z (-3px) para não colidir com a tampa */}
                <div
                  className="pointer-events-none absolute top-[8px] bottom-[-5px] left-[51%] right-[-6px] rounded-r-xl border-r-[5px] border-b-[5px] border-[#211309] shadow-[0_32px_75px_rgba(0,0,0,0.96)]"
                  style={{
                    backgroundColor: '#d7c39c',
                    backgroundImage:
                      'repeating-linear-gradient(180deg, rgba(62,42,24,0.18) 0px, rgba(62,42,24,0.18) 1px, transparent 1px, transparent 3px)',
                    transform: 'translateZ(-3px)',
                  }}
                />

                {/* Capa visual animada em 3D diretamente sob o contexto de perspectiva (sem botão pai achatando) */}
                <motion.div
                  className="pointer-events-none absolute top-0 bottom-0 left-[50%] right-0"
                  style={{
                    transformOrigin: 'left center',
                    transformStyle: 'preserve-3d',
                  }}
                  initial={false}
                  animate={{
                    rotateY: coverHovered ? -3.5 : 0,
                  }}
                  transition={{ type: 'spring', stiffness: 320, damping: 38, mass: 0.9 }}
                >
                  <LeatherCoverFace
                characterName={characterName}
              />
                </motion.div>

                {/* Área de clique/hover estacionária (não encolhe na inclinação nem dispara flicker na borda) */}
                <button
                  type="button"
                  onClick={handleCoverClick}
                  onMouseEnter={() => setIsCoverHovered(true)}
                  onMouseLeave={() => setIsCoverHovered(false)}
                  className="absolute top-0 bottom-0 left-[50%] right-0 cursor-pointer focus:outline-none bg-transparent"
                  style={{ transform: 'translateZ(20px)' }}
                  aria-label="Abrir Códice do Aventureiro"
                />
              </div>
            )}

            {/* ANIMAÇÃO DE ABERTURA FÍSICA MOBILE (< lg) COM PÁGINAS PASSANDO ATÉ O PERFIL */}
            {showMobileCoverOpening && (
              <motion.div
                key={`mobile-cover-opening-${openingKey}`}
                className="no-print lg:hidden pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
                style={{ perspective: '2400px' }}
                initial={{ opacity: 1 }}
                animate={{ opacity: [1, 1, 0] }}
                transition={{ duration: 1.02, times: [0, 0.78, 1], ease: 'easeOut' }}
              >
                <div
                  className="relative w-full max-w-[390px] aspect-[664/732]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Folha base do fólio mobile sob a cascata */}
                  <div
                    className="absolute inset-0 rounded-r-xl border-[3px] border-[#24160c] shadow-2xl"
                    style={{
                      backgroundImage: 'url(./textures/page-right-vellum.jpg)',
                      backgroundSize: 'cover',
                    }}
                  >
                    <FlyleafPaperVisual
                      side="front"
                      chapterHint="Perfil"
                      accentColor="rgba(58, 40, 25, 0.2)"
                    />
                  </div>

                  {/* Três páginas rápidas passando em cascata no fólio mobile */}
                  {[0, 1, 2].map((leafIdx) => (
                    <motion.div
                      key={`mob-leaf-${leafIdx}`}
                      className="absolute inset-0 rounded-r-xl border border-[#3a2819]/40 shadow-lg"
                      style={{
                        transformOrigin: 'left center',
                        transformStyle: 'preserve-3d',
                        backgroundImage: 'url(./textures/page-turn-right.jpg)',
                        backgroundSize: '100% 100%',
                        willChange: 'transform, opacity',
                      }}
                      initial={{ rotateY: 0, opacity: 1 }}
                      animate={{ rotateY: -124, opacity: [1, 1, 0] }}
                      transition={{
                        rotateY: {
                          duration: 0.44,
                          delay: 0.16 + leafIdx * 0.13,
                          ease: [0.28, 0.05, 0.2, 1],
                        },
                        opacity: {
                          duration: 0.44,
                          delay: 0.16 + leafIdx * 0.13,
                          times: [0, 0.65, 1],
                        },
                      }}
                      onAnimationComplete={leafIdx === 2 ? completeOpeningOnce : undefined}
                    >
                      <FlyleafPaperVisual
                        side="front"
                        chapterHint={['Inventário', 'Magias', 'Perícias'][leafIdx]}
                        accentColor="rgba(122, 24, 24, 0.18)"
                      />
                    </motion.div>
                  ))}

                  {/* Capa frontal em couro abrindo primeiro */}
                  <motion.div
                    className="absolute inset-0"
                    style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
                    initial={{ rotateY: 0, scale: 1, opacity: 1 }}
                    animate={{ rotateY: -130, scale: 1.02, opacity: [1, 1, 0] }}
                    transition={{
                      rotateY: { duration: 0.5, ease: [0.28, 0.05, 0.2, 1] },
                      scale: { duration: 0.5, ease: 'easeOut' },
                      opacity: { duration: 0.5, times: [0, 0.7, 1], ease: 'easeOut' },
                    }}
                  >
                    <LeatherCoverFace
                characterName={characterName}
              />
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* ANIMAÇÃO DE ABERTURA FÍSICA DA CAPA + CASCATA DE PÁGINAS PASSANDO ATÉ INICIAR EM PERFIL */}
            {showDesktopCoverOpening && (
              <div
                key={`cover-opening-${openingKey}`}
                onClick={completeOpeningOnce}
                role="presentation"
                title="Clique para finalizar abertura imediatamente"
                className="no-print hidden lg:block absolute inset-0 z-50 cursor-pointer"
                style={{ perspective: '4000px', transformStyle: 'preserve-3d' }}
              >
                {/* Sombra suave varrendo o livro conforme a capa e as páginas passam para a esquerda */}
                <motion.div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse at 36% 50%, rgba(10,6,3,0.44) 0%, rgba(10,6,3,0.16) 46%, transparent 76%)',
                  }}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: [0.4, 0.68, 0.55, 0] }}
                  transition={{ duration: 1.48, times: [0, 0.28, 0.72, 1], ease: 'easeOut' }}
                />

                {/* Cascata 3D de 4 folhas em pergaminho articuladas passando em sequência contínua até o Perfil */}
                <div
                  className="pointer-events-none absolute top-[3.6%] bottom-[4.4%] left-[4.2%] right-[4.2%]"
                  style={{ perspective: '4600px', transformStyle: 'preserve-3d' }}
                >
                  {DESKTOP_CASCADE_LEAVES.map((spec) => (
                    <CascadeLeafChain
                      key={spec.id}
                      index={0}
                      spec={spec}
                      onFinalComplete={spec.isFinal ? completeOpeningOnce : undefined}
                    />
                  ))}
                </div>

                {/* Capa Frontal de Couro Antigo abrindo primeiro (0deg -> -180deg) com arco fluido contínuo */}
                <motion.div
                  className="pointer-events-none absolute top-0 bottom-0 left-[50%] right-0"
                  style={{
                    transformOrigin: 'left center',
                    transformStyle: 'preserve-3d',
                    willChange: 'transform',
                    zIndex: 55,
                  }}
                  initial={{ rotateY: 0, scale: 1 }}
                  animate={{
                    rotateY: -180,
                    scale: [1, 1.022, 1],
                  }}
                  transition={{
                    rotateY: { duration: 0.78, ease: [0.3, 0.05, 0.18, 1] },
                    scale: { duration: 0.78, times: [0, 0.42, 1], ease: 'easeInOut' },
                  }}
                >
                  {/* Face Externa da Capa idêntica à capa fechada */}
                  <div
                    className="absolute inset-0"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(0deg) translateZ(0.4px)',
                    }}
                  >
                    <LeatherCoverFace
                characterName={characterName}
              />
                  </div>

                  {/* Verso Interno da Capa dissolvendo suavemente antes das folhas pousarem */}
                  <motion.div
                    className="absolute inset-0 rounded-l-xl border-[6px] border-[#211309] shadow-inner p-5"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg) translateZ(0.4px)',
                      backgroundColor: '#d9c5a0',
                      backgroundImage: 'url(./textures/page-left-vellum.jpg)',
                      backgroundSize: 'cover',
                    }}
                    initial={{ opacity: 1 }}
                    animate={{ opacity: [1, 1, 0] }}
                    transition={{ duration: 0.88, times: [0, 0.62, 0.96], ease: 'easeOut' }}
                  >
                    <div className="w-full h-full border border-[#543c24]/40" />
                  </motion.div>
                </motion.div>
              </div>
            )}
          </motion.div>

          {/* DOCA INFERIOR EM PERGAMINHO ORNAMENTADO & FILIGRANA (< lg) */}
          {!isClosed && (
            <nav
              aria-label="Navegação Mobile do Grimório"
              role="tablist"
              className="no-print fixed bottom-0 inset-x-0 z-40 lg:hidden border-t-2 border-[var(--ink-border)] px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-10px_26px_rgba(18,10,4,0.42)]"
              style={{
                backgroundColor: '#e8d7b5',
                backgroundImage: 'url(./textures/tab-vellum.jpg)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {/* Filete interno e cantoneiras barrocas na borda superior da doca */}
              <div className="pointer-events-none absolute inset-x-[4px] top-[3px] bottom-[3px] border border-[var(--ink-border-soft)]/70" />
              <BaroqueCorner
                position="top-left"
                size={16}
                className="pointer-events-none absolute top-0.5 left-0.5 opacity-75 text-[var(--ink-border)]"
              />
              <BaroqueCorner
                position="top-right"
                size={16}
                className="pointer-events-none absolute top-0.5 right-0.5 opacity-75 text-[var(--ink-border)]"
              />

              <div className="relative z-10 mx-auto grid max-w-[540px] grid-cols-5 gap-1 ink-multiply">
                {MOBILE_NAV_ITEMS.map(({ id, shortLabel, Icon }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => onTabChange(id)}
                      className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 transition-all duration-150 cursor-pointer focus:outline-none ${
                        isActive
                          ? '-translate-y-1.5 text-[var(--ink-accent)]'
                          : 'text-[#4c3823] hover:text-[var(--ink-accent)] active:scale-95'
                      }`}
                      style={
                        isActive
                          ? { filter: 'drop-shadow(0 -3px 6px rgba(18, 10, 4, 0.28))' }
                          : undefined
                      }
                    >
                      {isActive && (
                        <>
                          {/* Silhueta em pergaminho claro com ponta ornamental no topo */}
                          <span
                            className="pointer-events-none absolute inset-0"
                            style={{
                              clipPath: 'polygon(50% 0%, 94% 16%, 100% 100%, 0% 100%, 6% 16%)',
                              backgroundColor: '#f5ead2',
                              backgroundImage: 'url(./textures/tab-vellum.jpg)',
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                            }}
                            aria-hidden="true"
                          />
                          <svg
                            viewBox="0 0 100 56"
                            preserveAspectRatio="none"
                            className="pointer-events-none absolute inset-0 h-full w-full"
                            aria-hidden="true"
                          >
                            <path
                              d="M 1 55 L 6.5 9.5 L 50 1.2 L 93.5 9.5 L 99 55"
                              fill="none"
                              stroke="var(--ink-border)"
                              strokeWidth="1.6"
                              strokeLinejoin="round"
                              vectorEffect="non-scaling-stroke"
                            />
                            <path
                              d="M 5 53 L 10 12.5 L 50 5 L 90 12.5 L 95 53"
                              fill="none"
                              stroke="var(--ink-border-soft)"
                              strokeWidth="0.9"
                              strokeLinejoin="round"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                        </>
                      )}

                      <Icon
                        className={`relative z-10 h-[17px] w-[17px] mt-0.5 ${
                          isActive ? 'stroke-[2.2]' : 'stroke-[1.65] opacity-85'
                        }`}
                      />
                      <span
                        className={`relative z-10 font-serif text-[10.5px] leading-none tracking-tight ${
                          isActive ? 'font-bold italic' : 'italic font-medium'
                        }`}
                      >
                        {shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>
          )}
        </div>
      )}

      {isClosed && onOpenLegal && (
        <footer className="no-print relative z-30 mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 px-3 text-center font-serif italic text-[11px] text-[#9b8870]/85">
          <button
            type="button"
            onClick={() => onOpenLegal('license')}
            className="underline hover:text-[#e5d2af] cursor-pointer transition-colors"
          >
            Licença
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="underline hover:text-[#e5d2af] cursor-pointer transition-colors"
          >
            Privacidade
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="underline hover:text-[#e5d2af] cursor-pointer transition-colors"
          >
            Termos
          </button>
        </footer>
      )}
    </div>
  );
});
