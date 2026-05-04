import { beforeEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  loadPersistentState,
  resetProgress,
  saveCurrency,
  saveHighScore,
  saveOwnedSkins,
  saveSelectedSkin,
  saveSettings,
} from '../src/persistence.js';

describe('persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loads defaults and always includes free skins', () => {
    localStorage.setItem(STORAGE_KEYS.ownedSkins, JSON.stringify(['electric']));

    const persisted = loadPersistentState();

    expect(persisted.currency).toBe(0);
    expect(persisted.highScore).toBe(0);
    expect(persisted.settings).toEqual(DEFAULT_SETTINGS);
    expect(persisted.ownedSkins).toContain('neon');
    expect(persisted.ownedSkins).toContain('electric');
  });

  it('saves values under the existing storage keys', () => {
    saveCurrency(25);
    saveHighScore(100);
    saveOwnedSkins(['neon', 'electric']);
    saveSelectedSkin('electric');
    saveSettings({ soundOn: false, musicOn: true, speedMs: 120 });

    expect(localStorage.getItem(STORAGE_KEYS.currency)).toBe('25');
    expect(localStorage.getItem(STORAGE_KEYS.highScore)).toBe('100');
    expect(localStorage.getItem(STORAGE_KEYS.ownedSkins)).toBe('["neon","electric"]');
    expect(localStorage.getItem(STORAGE_KEYS.selectedSkin)).toBe('"electric"');
    expect(localStorage.getItem(STORAGE_KEYS.settings)).toBe(
      '{"soundOn":false,"musicOn":true,"speedMs":120}',
    );
  });

  it('resets progress without clearing settings when reload is disabled', () => {
    localStorage.setItem(STORAGE_KEYS.highScore, '100');
    localStorage.setItem(STORAGE_KEYS.currency, '50');
    localStorage.setItem(STORAGE_KEYS.ownedSkins, '["neon","electric"]');
    localStorage.setItem(STORAGE_KEYS.selectedSkin, '"electric"');
    localStorage.setItem(STORAGE_KEYS.settings, '{"soundOn":false,"musicOn":true,"speedMs":120}');

    resetProgress({ reload: false });

    expect(localStorage.getItem(STORAGE_KEYS.highScore)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.currency)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.ownedSkins)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.selectedSkin)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.settings)).toBe(
      '{"soundOn":false,"musicOn":true,"speedMs":120}',
    );
  });
});
