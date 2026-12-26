import type { Project, Tier } from './types';
import { t } from '../app/messages';

export const tierColors = ['#edaaa8', '#efc198', '#ecda98', '#bed3af', '#a9cbd9'];
const newTierColor = '#c9c2e1';
export const tierPalette = [
  ...tierColors,
  '#8fdac5', '#96b9ed', newTierColor, '#dda7db', '#f3b9cc',
  '#ef766b', '#f5b838', '#3ab5a4', '#8994dc', '#9ca7b9',
];
export function createTier(name = t.newTier, background = newTierColor): Tier {
  return { id: crypto.randomUUID(), name, background, foreground: '#252c29', itemIds: [], minHeight: 104, locked: false };
}

export function createProject(): Project {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1, id: crypto.randomUUID(), title: t.projectDefault, description: '',
    createdAt: now, updatedAt: now,
    tiers: ['S', 'A', 'B', 'C', 'D'].map((name, index) => createTier(name, tierColors[index])),
    unrankedItemIds: [], items: {}, assets: {},
    style: { background: '#ffffff', fontFamily: 'sans-serif', labelWidth: 96, itemSize: 76,
      gap: 8, radius: 8, imageFit: 'contain', showItemNames: true, showTitle: true, borderColor: '#e3e6e2' },
  };
}
