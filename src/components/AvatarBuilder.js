import React, { useState } from 'react';
import { Avatar } from './Avatar';
import {
  SKIN_COLORS, HAIR_COLORS, AVATAR_PARTS, DEFAULT_AVATAR, RARITY_COLORS, isCosmeticUnlocked, getCosmeticInfo,
} from '../constants/avatarParts';
import { useApp } from '../context/AppContext';
import { ACHIEVEMENTS } from '../constants';
import { formatAchievementProgress } from '../utils/achievementDisplay';
import useDialog from '../utils/useDialog';
import './AvatarBuilder.css';

const TOP_COLORS = [
  { id: 'teal', color: '#00d4aa', label: 'Teal' },
  { id: 'blue', color: '#4169e1', label: 'Blue' },
  { id: 'red', color: '#e63946', label: 'Red' },
  { id: 'orange', color: '#ff6b35', label: 'Orange' },
  { id: 'purple', color: '#8b5cf6', label: 'Purple' },
  { id: 'green', color: '#22c55e', label: 'Green' },
];
const PART_LABELS = {
  head: 'Head', hair: 'Hair', eyes: 'Eyes', mouth: 'Mouth', accessory: 'On your head',
  outfit: 'Top', pants: 'Pants', heldItem: 'In your hand', pet: 'Pet',
};
const BODY_PARTS = ['outfit', 'pants', 'heldItem', 'pet'];
const nameOf = option => { const words = option.replace(/_/g, ' '); return words[0].toUpperCase() + words.slice(1); };

const Colors = ({ title, options, chosen, onChoose }) => <section>
  <h3>{title}</h3>
  <div className="rc-draw-colors" role="group" aria-label={title}>{options.map(({ id, color, label, value = id }) => (
    <button key={id} type="button" aria-label={label} title={label} aria-pressed={chosen === value} style={{ background: color }} onClick={() => onChoose(value)} />))}</div>
</section>;

const Lock = () => <svg className="rc-draw-lock" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" focusable="false">
  <path fill="currentColor" d="M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2ZM8.9 6a3.1 3.1 0 0 1 6.2 0v2H8.9Z" /></svg>;

// Only there while it is open, so it always starts from the avatar that is saved now.
export default function AvatarBuilder() {
  return useApp().showAvatarBuilder ? <Builder /> : null;
}

function Builder() {
  const { setShowAvatarBuilder, currentUser, userProfile, saveAvatar, getAchievementProgress } = useApp();
  const [config, setConfig] = useState(() => ({ ...DEFAULT_AVATAR, ...(userProfile?.avatar || {}) }));
  const [locked, setLocked] = useState(null);

  const unlockedBadges = userProfile?.unlockedAchievements || {};
  const update = (key, value) => { setConfig(previous => ({ ...previous, [key]: value })); setLocked(null); };
  const close = () => setShowAvatarBuilder(false);
  const dialog = useDialog(true, close);
  const explain = (part, option, info) => {
    const badge = ACHIEVEMENTS.find(item => item.id === info.achievementId);
    const progress = badge && currentUser ? getAchievementProgress(currentUser.uid, badge) : null;
    setLocked({ part, text: `${nameOf(option)} is ${info.rarity}. ${badge
      ? `Earn the badge “${badge.name}” to use it: ${badge.desc} ${progress ? `You’re at ${formatAchievementProgress(badge, progress)}.` : ''}` : `Earn “${info.achievementName}” to use it.`}` });
  };

  return <div className="modal-overlay" onClick={close}>
    <div className="modal rc-draw" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="draw-title" onClick={event => event.stopPropagation()}>
      <button type="button" className="modal-close" aria-label="Close without saving" onClick={close}>✕</button>
      <h2 id="draw-title">Draw your avatar</h2>
      <div className="rc-draw-top">
        <Avatar config={config} size={132} showBody />
        <button type="button" className="rc-btn" onClick={() => { saveAvatar(config); close(); }}>Save avatar</button>
      </div>
      <Colors title="Skin" options={SKIN_COLORS} chosen={config.skinColor} onChoose={value => update('skinColor', value)} />
      <Colors title="Hair color" options={HAIR_COLORS} chosen={config.hairColor} onChoose={value => update('hairColor', value)} />
      <Colors title="Color of your top" options={TOP_COLORS.map(item => ({ ...item, value: item.color }))} chosen={config.outfitColor} onChoose={value => update('outfitColor', value)} />
      {Object.entries(AVATAR_PARTS).map(([part, options]) => <section key={part}>
        <h3>{PART_LABELS[part]}</h3>
        <div className="rc-draw-options" role="group" aria-label={PART_LABELS[part]}>{options.map(option => {
          const info = getCosmeticInfo(part, option);
          const free = isCosmeticUnlocked(part, option, unlockedBadges);
          return <button key={option} type="button" aria-pressed={config[part] === option} className={free ? '' : 'is-locked'}
            onClick={() => free ? update(part, option) : explain(part, option, info)}>
            {/* Each choice on your own avatar, so you see what you get. */}
            <span><Avatar config={{ ...config, [part]: option }} size={BODY_PARTS.includes(part) ? 44 : 52} showBody={BODY_PARTS.includes(part)} />
              {free && info.rarity !== 'common' && <i style={{ background: RARITY_COLORS[info.rarity] }} title={nameOf(info.rarity)} />}</span>
            {!free && <Lock />}{nameOf(option)}{!free && <span className="rc-sr">, locked</span>}
          </button>;
        })}</div>
        {locked?.part === part && <p role="status">{locked.text}</p>}
      </section>)}
    </div>
  </div>;
}
