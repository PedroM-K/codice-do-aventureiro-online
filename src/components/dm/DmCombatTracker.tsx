import React, { useState } from 'react';
import {
  ArrowDownWideNarrow,
  ChevronLeft,
  ChevronRight,
  Plus,
  Shield,
  Skull,
  Swords,
  Trash2,
  Users,
} from 'lucide-react';
import type { CampaignMember, CombatTrackerState, CombatantEntry } from '../../types/campaign';
import { EMPTY_COMBAT_STATE } from '../../types/campaign';
import { calcACTotal, calcInitiativeTotal, calcSheetD20Options } from '../../utils/dndRules';

interface DmCombatTrackerProps {
  combatState: CombatTrackerState;
  members: CampaignMember[];
  onUpdateCombat: (updater: (prev: CombatTrackerState) => CombatTrackerState) => void;
}

export const DmCombatTracker: React.FC<DmCombatTrackerProps> = ({
  combatState,
  members,
  onUpdateCombat,
}) => {
  const [nameInput, setNameInput] = useState('');
  const [initInput, setInitInput] = useState('12');
  const [hpInput, setHpInput] = useState('20');
  const [acInput, setAcInput] = useState('13');

  const handlePullPlayers = () => {
    if (members.length === 0) return;
    onUpdateCombat((prev) => {
      const existingMemberIds = new Set(
        prev.combatants.map((c) => c.memberId).filter(Boolean) as string[]
      );
      const added: CombatantEntry[] = [];
      for (const m of members) {
        if (existingMemberIds.has(m.id)) continue;
        const d20Opts = calcSheetD20Options(m.sheetData);
        const initBonus = calcInitiativeTotal(
          m.sheetData.abilities,
          m.sheetData.initiativeOverride,
          d20Opts
        ).total;
        const acTotal = calcACTotal(
          m.sheetData.acBase,
          m.sheetData.acBonuses,
          m.sheetData.overrideAc
        ).total;
        const rolled = Math.floor(Math.random() * 20) + 1 + initBonus;
        added.push({
          id: `cmb_p_${m.id}`,
          name: m.sheetData.profile.name?.trim() || m.playerName || 'Jogador',
          initiative: rolled,
          hpCurrent: m.sheetData.hpCurrent,
          hpMax: m.sheetData.hpMax,
          ac: acTotal,
          isPlayer: true,
          memberId: m.id,
        });
      }
      const merged = [...prev.combatants, ...added].sort((a, b) => b.initiative - a.initiative);
      return {
        ...prev,
        active: merged.length > 0,
        combatants: merged,
        turnIndex: Math.min(prev.turnIndex, Math.max(0, merged.length - 1)),
      };
    });
  };

  const handleAddMonster = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (!cleanName) return;
    const init = Number.parseInt(initInput, 10);
    const hp = Number.parseInt(hpInput, 10);
    const ac = Number.parseInt(acInput, 10);

    const entry: CombatantEntry = {
      id: `cmb_m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      initiative: Number.isNaN(init) ? 10 : init,
      hpCurrent: Number.isNaN(hp) ? undefined : Math.max(0, hp),
      hpMax: Number.isNaN(hp) ? undefined : Math.max(1, hp),
      ac: Number.isNaN(ac) ? undefined : Math.max(0, ac),
      isPlayer: false,
    };

    onUpdateCombat((prev) => {
      const nextList = [...prev.combatants, entry].sort((a, b) => b.initiative - a.initiative);
      return {
        ...prev,
        active: true,
        combatants: nextList,
      };
    });

    setNameInput('');
  };

  const handleSort = () => {
    onUpdateCombat((prev) => ({
      ...prev,
      combatants: [...prev.combatants].sort((a, b) => b.initiative - a.initiative),
      turnIndex: 0,
    }));
  };

  const handleNextTurn = () => {
    onUpdateCombat((prev) => {
      if (prev.combatants.length === 0) return prev;
      const nextIdx = (prev.turnIndex + 1) % prev.combatants.length;
      const nextRound = nextIdx === 0 ? prev.round + 1 : prev.round;
      return {
        ...prev,
        active: true,
        turnIndex: nextIdx,
        round: nextRound,
      };
    });
  };

  const handlePrevTurn = () => {
    onUpdateCombat((prev) => {
      if (prev.combatants.length === 0) return prev;
      const prevIdx =
        prev.turnIndex - 1 < 0 ? prev.combatants.length - 1 : prev.turnIndex - 1;
      const prevRound =
        prev.turnIndex === 0 ? Math.max(1, prev.round - 1) : prev.round;
      return {
        ...prev,
        turnIndex: prevIdx,
        round: prevRound,
      };
    });
  };

  const handleUpdateInitiative = (id: string, value: number) => {
    onUpdateCombat((prev) => ({
      ...prev,
      combatants: prev.combatants.map((c) =>
        c.id === id ? { ...c, initiative: value } : c
      ),
    }));
  };

  const handleAdjustNpcHp = (id: string, delta: number) => {
    onUpdateCombat((prev) => ({
      ...prev,
      combatants: prev.combatants.map((c) => {
        if (c.id !== id || c.hpCurrent === undefined) return c;
        const max = c.hpMax ?? c.hpCurrent;
        return {
          ...c,
          hpCurrent: Math.max(0, Math.min(max, c.hpCurrent + delta)),
        };
      }),
    }));
  };

  const handleRemove = (id: string) => {
    onUpdateCombat((prev) => {
      const nextList = prev.combatants.filter((c) => c.id !== id);
      return {
        ...prev,
        active: nextList.length > 0,
        combatants: nextList,
        turnIndex: Math.min(prev.turnIndex, Math.max(0, nextList.length - 1)),
      };
    });
  };

  const handleClear = () => {
    onUpdateCombat(() => ({ ...EMPTY_COMBAT_STATE }));
  };

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Cabeçalho e Controles de Turno */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ink-border-soft)]/80 pb-2">
        <div className="flex items-center gap-2">
          <Swords size={15} className="text-[var(--ink-accent)]" />
          <span className="font-serif italic text-xs font-bold uppercase tracking-wider text-[#2c1a0e]">
            Rodada {combatState.round}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevTurn}
            disabled={combatState.combatants.length === 0}
            className="border border-[var(--ink-border-soft)] bg-[#f4e8cd]/70 px-2 py-1 text-xs text-[#2c1a0e] hover:border-[var(--ink-border)] disabled:opacity-40 cursor-pointer"
            title="Turno anterior"
          >
            <ChevronLeft size={13} />
          </button>
          <button
            type="button"
            onClick={handleNextTurn}
            disabled={combatState.combatants.length === 0}
            className="inline-flex items-center gap-1 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-2.5 py-1 font-serif italic text-xs font-semibold text-[#f7ecd7] hover:opacity-90 disabled:opacity-40 cursor-pointer"
          >
            Próximo
            <ChevronRight size={13} />
          </button>
        </div>
      </div>

      {/* Ações rápidas */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handlePullPlayers}
          disabled={members.length === 0}
          className="inline-flex items-center gap-1 border border-[var(--ink-border-soft)] bg-[#f4e8cd]/65 px-2.5 py-1 font-serif italic text-[11px] font-semibold text-[#2c1a0e] hover:border-[var(--ink-border)] hover:text-[var(--ink-accent)] disabled:opacity-40 cursor-pointer"
        >
          <Users size={12} />
          Puxar Jogadores
        </button>
        <button
          type="button"
          onClick={handleSort}
          disabled={combatState.combatants.length < 2}
          className="inline-flex items-center gap-1 border border-[var(--ink-border-soft)] bg-[#f4e8cd]/65 px-2.5 py-1 font-serif italic text-[11px] font-semibold text-[#2c1a0e] hover:border-[var(--ink-border)] hover:text-[var(--ink-accent)] disabled:opacity-40 cursor-pointer"
        >
          <ArrowDownWideNarrow size={12} />
          Ordenar
        </button>
        {combatState.combatants.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="ml-auto inline-flex items-center gap-1 border border-[var(--ink-border-soft)] bg-[#f4e8cd]/65 px-2 py-1 font-serif italic text-[11px] font-semibold text-[#7a1818] hover:border-[#7a1818] cursor-pointer"
          >
            <Trash2 size={11} />
            Limpar
          </button>
        )}
      </div>

      {/* Formulário para adicionar Monstro / NPC */}
      <form
        onSubmit={handleAddMonster}
        className="grid grid-cols-12 gap-1.5 border border-[var(--ink-border-soft)]/70 bg-[#f4e8cd]/40 p-2"
      >
        <input
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          placeholder="Monstro ou NPC..."
          className="col-span-5 border-0 border-b border-[var(--ink-border-soft)] bg-transparent px-1.5 py-1 font-serif text-xs text-[#1c1209] placeholder:italic placeholder:text-[#7c6549]/75 outline-none focus:border-[var(--ink-accent)]"
        />
        <input
          type="number"
          value={initInput}
          onChange={(e) => setInitInput(e.target.value)}
          placeholder="Inic"
          title="Iniciativa"
          className="col-span-2 border-0 border-b border-[var(--ink-border-soft)] bg-transparent px-1 py-1 text-center font-ink-num text-xs text-[#1c1209] outline-none focus:border-[var(--ink-accent)]"
        />
        <input
          type="number"
          value={hpInput}
          onChange={(e) => setHpInput(e.target.value)}
          placeholder="PV"
          title="Pontos de Vida"
          className="col-span-2 border-0 border-b border-[var(--ink-border-soft)] bg-transparent px-1 py-1 text-center font-ink-num text-xs text-[#1c1209] outline-none focus:border-[var(--ink-accent)]"
        />
        <input
          type="number"
          value={acInput}
          onChange={(e) => setAcInput(e.target.value)}
          placeholder="CA"
          title="Classe de Armadura"
          className="col-span-2 border-0 border-b border-[var(--ink-border-soft)] bg-transparent px-1 py-1 text-center font-ink-num text-xs text-[#1c1209] outline-none focus:border-[var(--ink-accent)]"
        />
        <button
          type="submit"
          title="Adicionar combatente"
          className="col-span-1 flex items-center justify-center border border-[var(--ink-border)] bg-[var(--ink-accent)] text-[#f7ecd7] hover:opacity-90 cursor-pointer"
        >
          <Plus size={14} />
        </button>
      </form>

      {/* Lista de Iniciativa */}
      <div className="flex-1 space-y-1.5 overflow-y-auto antique-scrollbar pr-0.5">
        {combatState.combatants.length === 0 ? (
          <div className="rounded-[4px] border border-dashed border-[#8c6b48]/40 bg-[#f6ebd4]/50 p-4 text-center font-serif text-xs italic text-[#5e442c]">
            Nenhum combatente na ordem ainda. Puxe os jogadores da campanha ou adicione monstros acima.
          </div>
        ) : (
          combatState.combatants.map((c, index) => {
            const isCurrent = index === combatState.turnIndex;
            const linkedMember = c.memberId
              ? members.find((m) => m.id === c.memberId)
              : undefined;
            const liveHpCurrent = linkedMember ? linkedMember.sheetData.hpCurrent : c.hpCurrent;
            const liveHpMax = linkedMember ? linkedMember.sheetData.hpMax : c.hpMax;
            const liveAc = linkedMember
              ? calcACTotal(
                  linkedMember.sheetData.acBase,
                  linkedMember.sheetData.acBonuses,
                  linkedMember.sheetData.overrideAc
                ).total
              : c.ac;

            return (
              <div
                key={c.id}
                className={`flex items-center gap-2 rounded-[4px] border px-2.5 py-2 transition-colors ${
                  isCurrent
                    ? 'border-[#7a1818] bg-[#f8e7d3] shadow-sm'
                    : 'border-[#8c6b48]/35 bg-[#f7edd9]/80'
                }`}
              >
                <input
                  type="number"
                  value={c.initiative}
                  onChange={(e) => {
                    const n = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) handleUpdateInitiative(c.id, n);
                  }}
                  aria-label={`Iniciativa de ${c.name}`}
                  className="w-10 shrink-0 rounded-[3px] border border-[#8c6b48]/45 bg-[#fdf8ed] py-0.5 text-center font-serif text-xs font-bold text-[#7a1818]"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {!c.isPlayer && <Skull size={12} className="shrink-0 text-[#6e3a1c]" />}
                    <span className="truncate font-serif text-xs font-bold text-[#1e160f]">
                      {linkedMember?.sheetData.profile.name?.trim() || c.name}
                    </span>
                    {isCurrent && (
                      <span className="rounded bg-[#7a1818] px-1.5 py-0.5 font-serif text-[9px] font-semibold uppercase tracking-wider text-[#fdf7ea]">
                        Turno
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 font-serif text-[11px] text-[#5e442c]">
                    {liveAc !== undefined && (
                      <span className="inline-flex items-center gap-0.5">
                        <Shield size={10} /> CA {liveAc}
                      </span>
                    )}
                    {liveHpCurrent !== undefined && (
                      <span>
                        PV {liveHpCurrent}
                        {liveHpMax !== undefined ? `/${liveHpMax}` : ''}
                      </span>
                    )}
                  </div>
                </div>

                {!c.isPlayer && c.hpCurrent !== undefined && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleAdjustNpcHp(c.id, -5)}
                      className="rounded border border-[#8c2d2d]/45 bg-[#f9e6e6] px-1.5 py-0.5 font-serif text-[10px] font-bold text-[#7a1818] hover:bg-[#f2d0d0]"
                    >
                      -5
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustNpcHp(c.id, -1)}
                      className="rounded border border-[#8c2d2d]/45 bg-[#f9e6e6] px-1.5 py-0.5 font-serif text-[10px] font-bold text-[#7a1818] hover:bg-[#f2d0d0]"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustNpcHp(c.id, 1)}
                      className="rounded border border-[#2f6b3e]/45 bg-[#e6f4ea] px-1.5 py-0.5 font-serif text-[10px] font-bold text-[#1e522b] hover:bg-[#d3ebd9]"
                    >
                      +1
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleRemove(c.id)}
                  className="rounded p-1 text-[#7a5a3a] hover:bg-[#e8d5b3] hover:text-[#7a1818]"
                  title="Remover do combate"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
