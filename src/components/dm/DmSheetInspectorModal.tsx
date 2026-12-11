import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Backpack, BookOpen, Shield, Sparkles, Swords, User, X } from 'lucide-react';
import type { ActiveTab, CharacterSheet } from '../../types/dnd';
import type { CampaignMember } from '../../types/campaign';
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
        className="relative flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[6px] border-2 border-[#7a5a3a] bg-[#f3e7cf] text-[#1e160f] shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        style={{
          backgroundImage: 'url(./textures/mobile-folio-vellum.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8c6b48]/45 bg-[#23150d]/95 px-4 py-3 text-[#f3e7cf]">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen size={18} className="shrink-0 text-[#d8b173]" />
            <div className="min-w-0">
              <h2 className="truncate font-serif text-lg font-bold tracking-wide text-[#f6e8cc]">
                {charName}
              </h2>
              <p className="truncate font-serif text-xs italic text-[#cbb692]">
                {subtitle || 'Ficha completa'} · Edição direta do Mestre (sincroniza ao vivo)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#b48f5a]/50 bg-[#3a2417] px-3 py-1.5 font-serif text-xs font-semibold text-[#f3e7cf] transition-colors hover:bg-[#4e311f]"
          >
            <X size={14} />
            Fechar
          </button>
        </div>

        {/* Abas */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#8c6b48]/35 bg-[#e8d7b6]/90 px-3 py-2">
          {INSPECTOR_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border px-3 py-1.5 font-serif text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#7a1818] bg-[#7a1818] text-[#fdf7ea] shadow-sm'
                    : 'border-[#8c6b48]/40 bg-[#f6ebd4]/80 text-[#3c2716] hover:bg-[#efe0c0]'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Conteúdo da Ficha */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-8">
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
