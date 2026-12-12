import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Backpack, BookOpen, Shield, Sparkles, Swords, User, X } from 'lucide-react';
import type { ActiveTab, CharacterSheet } from '../../types/dnd';
import type { CampaignMember } from '../../types/campaign';
import { BaroqueCorner, RightPageBaroqueFrame } from '../common/GrimoireIcons';
import { ProfileTab } from '../tabs/ProfileTab';
import { AttributesAndSkillsTab } from '../tabs/AttributesAndSkillsTab';
import { FeaturesAndActionsTab } from '../tabs/FeaturesAndActionsTab';
import { SpellsTab } from '../tabs/SpellsTab';
import { InventoryTab } from '../tabs/InventoryTab';

interface DmSheetInspectorModalProps {
  member: CampaignMember | null;
  onClose: () => void;
  onUpdateSheet: (memberId: string, updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onNotify: (text: string, type?: 'error' | 'info') => void;
}

const INSPECTOR_TABS: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
  { id: 'profile', label: 'Perfil', icon: <User size={13} /> },
  { id: 'attributes-skills', label: 'Atributos', icon: <Shield size={13} /> },
  { id: 'features', label: 'Habilidades', icon: <Swords size={13} /> },
  { id: 'spells', label: 'Magias', icon: <Sparkles size={13} /> },
  { id: 'inventory', label: 'Inventário', icon: <Backpack size={13} /> },
];

export const DmSheetInspectorModal: React.FC<DmSheetInspectorModalProps> = ({
  member,
  onClose,
  onUpdateSheet,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('profile');
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);

  useEffect(() => {
    if (!member) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [member, onClose]);

  if (!member || typeof document === 'undefined') return null;

  const sheet = member.sheetData;
  const handleUpdate = (updater: (prev: CharacterSheet) => CharacterSheet) => {
    onUpdateSheet(member.id, updater);
  };

  const noopRoll = () => {
    onNotify('Use os dados rápidos do Escudo do Mestre para rolar para a mesa.');
  };

  const charName = sheet.profile.name?.trim() || 'Personagem sem nome';
  const subtitle = [
    sheet.profile.level > 0 ? `Nv ${sheet.profile.level}` : '',
    sheet.profile.characterClass,
    sheet.profile.race,
  ]
    .filter(Boolean)
    .join(' · ');

  return createPortal(
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/75 p-2 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Editar ficha de ${charName}`}
    >
      <div
        className="relative flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden border border-[var(--ink-border)] bg-[#e8d7b5] text-[#1c1209] shadow-[0_28px_80px_rgba(0,0,0,0.9)]"
        style={{
          backgroundImage: 'url(./textures/mobile-folio-vellum.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <RightPageBaroqueFrame cornerSize={24} insetPx={4} />
        <BaroqueCorner
          position="top-left"
          size={20}
          className="pointer-events-none absolute top-0.5 left-0.5 z-20 opacity-80 text-[var(--ink-border)]"
        />
        <BaroqueCorner
          position="top-right"
          size={20}
          className="pointer-events-none absolute top-0.5 right-0.5 z-20 opacity-80 text-[var(--ink-border)]"
        />

        {/* Cabeçalho em pergaminho ornamentado */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ink-border-soft)]/80 bg-[#e4cfa6]/75 px-5 py-3 ink-multiply">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen size={18} className="shrink-0 text-[var(--ink-accent)]" />
            <div className="min-w-0">
              <h2 className="truncate font-calligraphy text-2xl leading-tight text-[var(--ink-accent)]">
                {charName}
              </h2>
              <p className="truncate font-serif text-xs italic text-[#5c462e]">
                {subtitle || 'Ficha completa'} · Edição direta do Mestre (sincroniza ao vivo)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 border border-[var(--ink-border)] bg-[#f4e8cd]/80 px-3 py-1.5 font-serif italic text-xs font-semibold text-[var(--ink-accent)] transition-colors hover:bg-[var(--ink-accent)] hover:text-[#f7ecd7] cursor-pointer"
          >
            <X size={14} />
            Fechar
          </button>
        </div>

        {/* Abas estilo marca-páginas */}
        <div className="relative z-10 flex items-center gap-1 overflow-x-auto border-b border-[var(--ink-border-soft)]/70 bg-[#ebd9b8]/75 px-4 py-2">
          {INSPECTOR_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 border px-3 py-1 font-serif italic text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--ink-border)] bg-[var(--ink-accent)] text-[#f7ecd7]'
                    : 'border-[var(--ink-border-soft)] bg-[#f4e8cd]/70 text-[#3c2716] hover:border-[var(--ink-border)] hover:text-[var(--ink-accent)]'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Conteúdo da Ficha */}
        <div className="flex-1 overflow-y-auto antique-scrollbar px-4 py-5 sm:px-8">
          <div className="mx-auto max-w-4xl">
            {activeTab === 'profile' && (
              <ProfileTab
                sheet={sheet}
                page="both"
                onUpdate={handleUpdate}
                onNotify={onNotify}
              />
            )}
            {activeTab === 'attributes-skills' && (
              <AttributesAndSkillsTab
                sheet={sheet}
                page="both"
                onUpdate={handleUpdate}
                onRollSkill={noopRoll}
                onRollAbility={noopRoll}
                onRollSavingThrow={noopRoll}
                onRollInitiative={noopRoll}
                onNotify={onNotify}
              />
            )}
            {activeTab === 'features' && (
              <FeaturesAndActionsTab
                sheet={sheet}
                page="both"
                selectedFeatureId={selectedFeatureId}
                onSelectFeature={setSelectedFeatureId}
                onUpdate={handleUpdate}
                onNotify={onNotify}
                onShowRollResult={() => noopRoll()}
              />
            )}
            {activeTab === 'spells' && (
              <SpellsTab
                sheet={sheet}
                page="both"
                onUpdate={handleUpdate}
                onNotify={onNotify}
                onShowRollResult={() => noopRoll()}
              />
            )}
            {activeTab === 'inventory' && (
              <InventoryTab sheet={sheet} page="both" onUpdate={handleUpdate} />
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
