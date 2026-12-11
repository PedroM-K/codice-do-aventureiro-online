import React, { useState } from 'react';
import { Crown, Dices, EyeOff } from 'lucide-react';
import type { CampaignRollEntry } from '../../types/campaign';
import { formatModifier } from '../../utils/dndRules';

interface TableRollFeedProps {
  rolls: CampaignRollEntry[];
  isDmView?: boolean;
  secretRollMode?: boolean;
  onToggleSecretMode?: (next: boolean) => void;
  onQuickRollDie?: (sides: number, isSecret: boolean) => void;
  maxHeightClass?: string;
}

const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100];

function formatRollTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const TableRollFeed: React.FC<TableRollFeedProps> = ({
  rolls,
  isDmView = false,
  secretRollMode = false,
  onToggleSecretMode,
  onQuickRollDie,
  maxHeightClass = 'max-h-[420px]',
}) => {
  const [filterCharacter, setFilterCharacter] = useState<string>('all');

  const uniqueCharacters = Array.from(new Set(rolls.map((r) => r.characterName))).sort();
  const filteredRolls =
    filterCharacter === 'all'
      ? rolls
      : rolls.filter((r) => r.characterName === filterCharacter);

  return (
    <div className="flex flex-col space-y-2.5 text-[#1c1209]">
      {/* Barra de rolagem rápida + modo secreto */}
      {(onQuickRollDie || onToggleSecretMode) && (
        <div className="space-y-1.5 border-b border-[var(--ink-border-soft)]/70 pb-2">
          {onQuickRollDie && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-serif italic text-[11px] text-[#5c462e] mr-1 inline-flex items-center gap-1">
                <Dices className="h-3 w-3 text-[var(--ink-accent)]" />
                Rolar:
              </span>
              {QUICK_DICE.map((sides) => (
                <button
                  key={sides}
                  type="button"
                  onClick={() => onQuickRollDie(sides, secretRollMode)}
                  className="border border-[var(--ink-border-soft)] bg-[#f6ecd4]/75 hover:bg-[var(--ink-accent)] hover:text-[#f6ebd4] px-1.5 py-0.5 font-ink-num text-[11px] font-bold text-[#1c1209] transition-colors cursor-pointer"
                >
                  d{sides}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {onToggleSecretMode ? (
              <label className="inline-flex items-center gap-1.5 font-serif italic text-[#4a3622] cursor-pointer">
                <input
                  type="checkbox"
                  checked={secretRollMode}
                  onChange={(e) => onToggleSecretMode(e.target.checked)}
                  className="accent-[var(--ink-accent)] cursor-pointer"
                />
                <EyeOff className="h-3 w-3 text-[#452466]" />
                <span>
                  {isDmView
                    ? 'Rolagem secreta (atrás do escudo)'
                    : 'Rolagem secreta (só para o Mestre)'}
                </span>
              </label>
            ) : (
              <span />
            )}

            {uniqueCharacters.length > 1 && (
              <select
                value={filterCharacter}
                onChange={(e) => setFilterCharacter(e.target.value)}
                aria-label="Filtrar rolagens por personagem"
                className="folio-select text-[10.5px] font-serif italic py-0.5 pl-1.5 cursor-pointer"
              >
                <option value="all">Todos ({rolls.length})</option>
                {uniqueCharacters.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {/* Lista cronológica de rolagens */}
      <div className={`${maxHeightClass} overflow-y-auto antique-scrollbar space-y-2 pr-1`}>
        {filteredRolls.length === 0 ? (
          <div className="py-8 text-center font-serif italic text-xs text-[#6e5843]">
            Nenhuma rolagem registrada na mesa ainda.
          </div>
        ) : (
          filteredRolls.map((entry) => {
            const r = entry.rollData;
            const isCrit = r.isNat20;
            const isFumble = r.isNat1;
            const modeLabel =
              r.mode === 'advantage'
                ? 'Vantagem'
                : r.mode === 'disadvantage'
                  ? 'Desvantagem'
                  : '';

            return (
              <div
                key={entry.id}
                className={`border px-2.5 py-2 transition-colors ${
                  isCrit
                    ? 'border-[#8c5e14] bg-[#f4e4bc]/80'
                    : isFumble
                      ? 'border-[#7a1818]/75 bg-[#ecd3ca]/70'
                      : entry.isSecret
                        ? 'border-[#452466]/55 bg-[#e5d8eb]/55'
                        : 'border-[var(--ink-border-soft)]/70 bg-[#f6ecd6]/55'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-serif font-bold text-xs text-[#181009] truncate">
                        {entry.characterName}
                      </span>
                      {entry.senderRole === 'dm' && (
                        <span className="inline-flex items-center gap-0.5 border border-[#8c5e14]/50 bg-[#8c5e14]/15 px-1 py-[0.5px] font-serif italic text-[9.5px] font-bold text-[#6e460d]">
                          <Crown className="h-2.5 w-2.5" />
                          Mestre
                        </span>
                      )}
                      {entry.isSecret && (
                        <span className="inline-flex items-center gap-0.5 border border-[#452466]/45 bg-[#452466]/12 px-1 py-[0.5px] font-serif italic text-[9.5px] font-bold text-[#452466]">
                          <EyeOff className="h-2.5 w-2.5" />
                          Secreta
                        </span>
                      )}
                      <span className="font-ink-num text-[9.5px] text-[#75624e]">
                        {formatRollTime(entry.createdAt)}
                      </span>
                    </div>

                    <div className="font-serif italic text-[11px] text-[#4a3622] mt-0.5">
                      {r.skillName}
                      {modeLabel ? ` · ${modeLabel}` : ''}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span
                      className={`font-ink-num text-xl font-bold leading-none ${
                        isCrit
                          ? 'text-[#8c5e14]'
                          : isFumble
                            ? 'text-[#8b1414]'
                            : 'text-[var(--ink-accent)]'
                      }`}
                    >
                      {r.total}
                    </span>
                    {isCrit && (
                      <span className="block font-serif italic text-[9px] font-bold uppercase text-[#8c5e14]">
                        Crítico!
                      </span>
                    )}
                    {isFumble && (
                      <span className="block font-serif italic text-[9px] font-bold uppercase text-[#8b1414]">
                        Falha 1
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#3a2819]/15 pt-1 text-[10.5px] font-ink-num text-[#5c462e]">
                  <span>
                    d{r.dieSides || 20}:{' '}
                    <strong className="text-[#181009]">
                      {r.rolls && r.rolls.length > 1
                        ? `[${r.rolls.join(', ')}] → ${r.naturalRoll}`
                        : r.naturalRoll}
                    </strong>
                    {r.modifier !== 0 ? ` ${formatModifier(r.modifier)}` : ''}
                  </span>

                  {r.damageRoll && (
                    <span className="text-[#7a1818] font-bold">
                      Dano: {r.damageRoll.total} ({r.damageRoll.formula})
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
