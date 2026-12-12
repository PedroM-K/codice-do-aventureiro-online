import React, { useRef } from 'react';
import { ArrowLeft, BookOpen, Download, Palette, Scale, Upload, Wifi } from 'lucide-react';

export interface GrimoireBookActions {
  syncStatus: 'synced' | 'saving';
  sheetCount: number;
  onReturnToPortal?: () => void;
  onOpenSheetDrawer: () => void;
  onOpenColors?: () => void;
  onOpenOnlineModal?: () => void;
  isOnlineConnected?: boolean;
  onlineCampaignCode?: string;
  onOpenLegal?: () => void;
  onExportJson: () => void;
  onImportJson: (json: string) => void;
}

interface GrimoireColophonControlsProps {
  actions?: GrimoireBookActions;
  className?: string;
}

/**
 * Controles manuscritos discretos integrados diretamente no rodapé da página esquerda
 * do grimório, mantendo a mesa ao redor do livro totalmente livre de elementos extras.
 */
export const GrimoireColophonControls: React.FC<GrimoireColophonControlsProps> = ({
  actions,
  className = '',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!actions) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        actions.onImportJson(content);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className={`no-print hidden lg:block border-t border-[#3a2819]/25 pt-1.5 select-none ink-multiply ${className}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-serif text-[11.5px] text-[#4d3926]/85">
          {actions.onReturnToPortal && (
            <>
              <button
                type="button"
                onClick={actions.onReturnToPortal}
                className="inline-flex items-center gap-1 hover:text-[var(--ink-accent)] cursor-pointer transition-colors active:translate-y-[0.5px]"
                title="Voltar à tela inicial (Escolher Jogador ou Mestre)"
              >
                <ArrowLeft className="h-2.5 w-2.5 opacity-80" />
                <span>Início</span>
              </button>
              <span className="text-[#75624e]/60" aria-hidden="true">·</span>
            </>
          )}

          <button
            type="button"
            onClick={actions.onOpenSheetDrawer}
            className="inline-flex items-center gap-1 hover:text-[var(--ink-accent)] cursor-pointer transition-colors active:translate-y-[0.5px]"
            title="Gerenciar múltiplas fichas, PDF, luz e abertura do tomo"
          >
            <BookOpen className="h-2.5 w-2.5 opacity-80" />
            <span>Fichas ({actions.sheetCount})</span>
          </button>

          {actions.onOpenColors && (
            <>
              <span className="text-[#75624e]/60" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={actions.onOpenColors}
                className="inline-flex items-center gap-1 hover:text-[var(--ink-accent)] cursor-pointer transition-colors active:translate-y-[0.5px]"
                title="Cor dos detalhes"
              >
                <Palette className="h-2.5 w-2.5 opacity-80" />
                <span>Cores</span>
              </button>
            </>
          )}

          <span className="text-[#75624e]/60" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={actions.onExportJson}
            className="inline-flex items-center gap-1 hover:text-[var(--ink-accent)] cursor-pointer transition-colors active:translate-y-[0.5px]"
            title="Salvar ficha atual em arquivo (.JSON)"
          >
            <Download className="h-2.5 w-2.5 opacity-80" />
            <span>Salvar</span>
          </button>

          <span className="text-[#75624e]/60" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 hover:text-[var(--ink-accent)] cursor-pointer transition-colors active:translate-y-[0.5px]"
            title="Importar ficha a partir de arquivo (.JSON)"
          >
            <Upload className="h-2.5 w-2.5 opacity-80" />
            <span>Importar</span>
          </button>

          {actions.onOpenOnlineModal && (
            <>
              <span className="text-[#75624e]/60" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={actions.onOpenOnlineModal}
                className={`inline-flex items-center gap-1 hover:text-[var(--ink-accent)] cursor-pointer transition-colors active:translate-y-[0.5px] ${
                  actions.isOnlineConnected ? 'font-bold text-[#1c5937]' : ''
                }`}
                title={
                  actions.isOnlineConnected
                    ? `Conectado à campanha ${actions.onlineCampaignCode || ''} (abrir feed e opções)`
                    : 'Entrar em campanha online ou ver rolagens da mesa'
                }
              >
                <Wifi className="h-2.5 w-2.5 opacity-85" />
                <span>{actions.isOnlineConnected ? 'Online' : 'Mesa'}</span>
              </button>
            </>
          )}

          {actions.onOpenLegal && (
            <>
              <span className="text-[#75624e]/60" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={actions.onOpenLegal}
                className="inline-flex items-center gap-1 hover:text-[var(--ink-accent)] cursor-pointer transition-colors active:translate-y-[0.5px]"
                title="Licença SRD 5.2, Privacidade (LGPD) e Termos de Uso"
              >
                <Scale className="h-2.5 w-2.5 opacity-80" />
                <span>Legal</span>
              </button>
            </>
          )}
        </div>

        <span className="font-ink-num text-[9.5px] tracking-wider text-[#6e5843]/80">
          Salvo
        </span>
      </div>
    </div>
  );
};
