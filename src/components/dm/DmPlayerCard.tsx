import React, { useState } from 'react';
import {
  Edit3,
  Heart,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import type { CharacterSheet } from '../../types/dnd';
import type { CampaignMember } from '../../types/campaign';
import {
  applyDamageRule,
  applyHealingRule,
  calcACTotal,
  calcClassSpeedBonusMeters,
  calcEffectiveSpeed,
  calcInitiativeTotal,
  calcPassivePerception,
  calcProficiencyBonus,
  calcSheetD20Options,
  executeLongRest,
  executeShortRest,
  formatModifier,
} from '../../utils/dndRules';
import { COMBAT_CONDITIONS } from '../../constants/srd2024Data';
import { RightPageBaroqueFrame } from '../common/GrimoireIcons';

interface DmPlayerCardProps {
  member: CampaignMember;
  onUpdateSheet: (memberId: string, updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onInspectSheet: (member: CampaignMember) => void;
  onRemoveMember: (memberId: string) => void;
}

export const DmPlayerCard: React.FC<DmPlayerCardProps> = ({
  member,
  onUpdateSheet,
  onInspectSheet,
  onRemoveMember,
}) => {
  const [hpInput, setHpInput] = useState('');
  const sheet = member.sheetData;

  const profBonus = calcProficiencyBonus(sheet.profile.level, sheet.overrideProficiencyBonus);
  const d20Opts = calcSheetD20Options(sheet);
  const acInfo = calcACTotal(sheet.acBase, sheet.acBonuses, sheet.overrideAc);
  const initInfo = calcInitiativeTotal(sheet.abilities, sheet.initiativeOverride, d20Opts);
  const passivePerc = calcPassivePerception(
    sheet.skills,
    sheet.abilities,
    profBonus,
    sheet.passivePerceptionOverride,
    d20Opts
  );
  const speedInfo = calcEffectiveSpeed(
    sheet.speed,
    sheet.exhaustionLevel,
    false,
    calcClassSpeedBonusMeters(sheet)
  );

  const hpPercent =
    sheet.hpMax > 0 ? Math.max(0, Math.min(100, Math.round((sheet.hpCurrent / sheet.hpMax) * 100))) : 0;
  const isCritical = sheet.hpMax > 0 && sheet.hpCurrent <= 0;
  const isLow = sheet.hpMax > 0 && sheet.hpCurrent > 0 && sheet.hpCurrent / sheet.hpMax <= 0.35;

  const activeConditions = sheet.conditions || [];
  const activeSpellSlots = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    .map((c) => sheet.spellSlots?.[c])
    .filter((s): s is NonNullable<typeof s> => Boolean(s && s.total > 0));

  const applyDamage = (amount: number) => {
    if (amount <= 0) return;
    onUpdateSheet(member.id, (prev) => {
      const res = applyDamageRule(prev.hpCurrent, prev.tempHpActive, prev.tempHpCurrent, amount);
      return {
        ...prev,
        hpCurrent: res.newCurrentHp,
        tempHpActive: res.newTempHpActive,
        tempHpCurrent: res.newTempHpCurrent,
      };
    });
  };

  const applyHeal = (amount: number) => {
    if (amount <= 0) return;
    onUpdateSheet(member.id, (prev) => {
      const nextHp = applyHealingRule(prev.hpCurrent, prev.hpMax, amount);
      return {
        ...prev,
        hpCurrent: nextHp,
        deathSaves: nextHp > 0 ? { successes: 0, failures: 0 } : prev.deathSaves,
      };
    });
  };

  const toggleCondition = (condId: string) => {
    onUpdateSheet(member.id, (prev) => {
      const cur = prev.conditions || [];
      return {
        ...prev,
        conditions: cur.includes(condId) ? cur.filter((c) => c !== condId) : [...cur, condId],
      };
    });
  };

  const parsedAmount = Math.max(0, parseInt(hpInput, 10) || 0);

  return (
    <article
      style={{
        backgroundColor: isCritical ? '#edd2c8' : isLow ? '#efe0cc' : '#ead9b8',
        backgroundImage: 'url(./textures/tab-vellum.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
      className="relative px-4 py-3 text-[#1c1209] shadow-[0_12px_28px_rgba(0,0,0,0.42)] transition-colors"
    >
      <RightPageBaroqueFrame cornerSize={22} insetPx={3} />

      <div className="relative z-10 space-y-2.5 ink-multiply">
        {/* Cabeçalho: Retrato + Identidade + Ações */}
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--ink-border-soft)] pb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[var(--ink-border)] bg-[#dfd0b1] flex items-center justify-center">
              {sheet.profile.portrait ? (
                <img
                  src={sheet.profile.portrait}
                  alt={sheet.profile.name || member.playerName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-5 w-5 text-[#6e5843]" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-calligraphy text-xl font-semibold text-[var(--ink-accent)] leading-tight">
                {sheet.profile.name?.trim() || member.playerName || 'Sem Nome'}
              </h3>
              <p className="truncate font-serif italic text-[11px] text-[#5c462e]">
                {[
                  sheet.profile.level > 0 ? `Nv ${sheet.profile.level}` : '',
                  sheet.profile.characterClass,
                  sheet.profile.race,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Ficha em preparação'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onInspectSheet(member)}
              className="inline-flex items-center gap-1 border border-[var(--ink-border)] bg-[var(--ink-accent)] px-2 py-1 font-serif italic text-[11px] font-bold text-[#f6ebd4] hover:opacity-90 cursor-pointer"
              title="Abrir e editar todos os campos desta ficha"
            >
              <Edit3 className="h-3 w-3" />
              <span>Editar Ficha</span>
            </button>
            <button
              type="button"
              onClick={() => onRemoveMember(member.id)}
              aria-label={`Remover ${sheet.profile.name || member.playerName} da campanha`}
              title="Remover da campanha"
              className="p-1 text-[#6e5843] hover:text-[#7a1818] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Vitalidade + Controle Rápido de Dano/Cura */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Heart
                className={`h-4 w-4 ${
                  isCritical
                    ? 'text-[#8b1414]'
                    : isLow
                      ? 'text-[#a13b14]'
                      : 'text-[var(--ink-accent)]'
                }`}
              />
              <span className="font-ink-num text-xl font-bold text-[#181009]">
                {sheet.hpCurrent}
                <span className="text-sm font-normal text-[#5c462e]">/{sheet.hpMax} PV</span>
              </span>
              {sheet.tempHpActive && sheet.tempHpCurrent > 0 && (
                <span className="font-ink-num text-xs font-bold text-[#8c5e14]">
                  (+{sheet.tempHpCurrent} Temp)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-ink-num">
              <span className="inline-flex items-center gap-0.5 font-bold text-[#1f444f]" title="Classe de Armadura">
                <Shield className="h-3.5 w-3.5" />
                {acInfo.total > 0 || acInfo.isOverridden ? acInfo.total : '—'}
              </span>
              <span className="text-[#5c462e]" title="Percepção Passiva">
                PP <strong className="text-[#181009]">{passivePerc.total || '—'}</strong>
              </span>
              <span className="text-[#5c462e]" title="Iniciativa">
                Inic <strong className="text-[#181009]">{formatModifier(initInfo.total)}</strong>
              </span>
            </div>
          </div>

          <div className="h-[5px] w-full border border-[#3a2819]/40 overflow-hidden bg-[#f6ecd6]/45">
            <div
              className={`h-full transition-[width] duration-300 ${
                isCritical ? 'bg-[#8b1414]' : isLow ? 'bg-[#a13b14]' : 'bg-[var(--ink-accent)]'
              }`}
              style={{ width: `${hpPercent}%` }}
            />
          </div>

          {/* Dano / Cura Rápida pelo Mestre */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-serif pt-0.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyDamage(5)}
                className="font-ink-num font-bold text-[#7a1818] hover:underline cursor-pointer"
              >
                −5
              </button>
              <button
                type="button"
                onClick={() => applyDamage(1)}
                className="font-ink-num font-bold text-[#7a1818] hover:underline cursor-pointer"
              >
                −1
              </button>
              <input
                type="number"
                min={1}
                value={hpInput}
                onChange={(e) => setHpInput(e.target.value)}
                placeholder="qtd"
                aria-label="Quantidade de dano ou cura"
                className="w-10 bg-[#f6ecd6]/70 border-b border-[#3a2819]/45 text-center font-ink-num text-[11px] font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
              />
              <button
                type="button"
                onClick={() => {
                  if (parsedAmount > 0) {
                    applyDamage(parsedAmount);
                    setHpInput('');
                  }
                }}
                className="italic font-bold text-[#7a1818] hover:underline cursor-pointer"
              >
                Dano
              </button>
              <button
                type="button"
                onClick={() => {
                  if (parsedAmount > 0) {
                    applyHeal(parsedAmount);
                    setHpInput('');
                  }
                }}
                className="italic font-bold text-[#1f4b57] hover:underline cursor-pointer"
              >
                Cura
              </button>
              <button
                type="button"
                onClick={() => applyHeal(1)}
                className="font-ink-num font-bold text-[#1f4b57] hover:underline cursor-pointer"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => applyHeal(5)}
                className="font-ink-num font-bold text-[#1f4b57] hover:underline cursor-pointer"
              >
                +5
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateSheet(member.id, (p) => ({
                    ...p,
                    heroicInspiration: !p.heroicInspiration,
                  }))
                }
                className={`inline-flex items-center gap-0.5 italic cursor-pointer ${
                  sheet.heroicInspiration
                    ? 'font-bold text-[#8c5e14]'
                    : 'text-[#6e5843] hover:text-[#181009]'
                }`}
                title="Alternar Inspiração Heroica"
              >
                <Sparkles className="h-3 w-3" />
                <span>Insp.</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSheet(member.id, (p) => executeShortRest(p).updatedSheet)
                }
                className="inline-flex items-center gap-0.5 italic text-[#6e460d] hover:underline cursor-pointer"
                title="Aplicar Descanso Curto"
              >
                <Sun className="h-3 w-3" />
                <span>Curto</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSheet(member.id, (p) => executeLongRest(p))}
                className="inline-flex items-center gap-0.5 italic text-[#452466] hover:underline cursor-pointer"
                title="Aplicar Descanso Longo"
              >
                <Moon className="h-3 w-3" />
                <span>Longo</span>
              </button>
            </div>
          </div>
        </div>

        {/* Detalhes rápidos: Deslocamento, Exaustão, Concentração e Espaços */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--ink-border-soft)]/60 pt-1.5 text-[10.5px] font-serif text-[#5c462e]">
          <span>
            Desloc.: <strong className="font-ink-num text-[#181009]">{speedInfo.label}</strong>
          </span>
          {(sheet.exhaustionLevel || 0) > 0 && (
            <span className="font-bold text-[#7a1818]">
              Exaustão: {sheet.exhaustionLevel}
            </span>
          )}
          {sheet.concentratingOn && (
            <span className="font-semibold text-[#452466]">
              ✦ Conc.: {sheet.concentratingOn}
            </span>
          )}
          {activeSpellSlots.length > 0 && (
            <span className="font-ink-num text-[#452466]">
              Magias:{' '}
              {activeSpellSlots
                .map((s) => `${s.circle}º(${Math.max(0, s.total - s.used)}/${s.total})`)
                .join(' ')}
            </span>
          )}
        </div>

        {/* Condições clicáveis */}
        <div className="grid grid-cols-3 gap-1 pt-0.5">
          {COMBAT_CONDITIONS.map((cond) => {
            const active = activeConditions.includes(cond.id);
            return (
              <button
                key={cond.id}
                type="button"
                onClick={() => toggleCondition(cond.id)}
                className={`py-[1px] text-center font-serif italic text-[9.5px] border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f6ebd4] font-bold'
                    : 'border-[var(--ink-border-soft)]/55 text-[#5c462e] hover:border-[var(--ink-accent)]'
                }`}
              >
                {cond.name}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
};
