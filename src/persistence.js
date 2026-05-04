import { DEFAULT_SKIN_ID, SKINS } from './config.js';
import { TESTING } from './gameConfig.js';
import {
  getStoredJSON,
  getStoredNumber,
  setStoredJSON,
  setStoredValue,
} from './utils.js';

export const STORAGE_KEYS = Object.freeze({
  highScore: 'neonSnakeHighScore',
  currency: 'neonSnakeCurrency',
  ownedSkins: 'neonSnakeOwnedSkins',
  selectedSkin: 'neonSnakeSelectedSkin',
  settings: 'neonSnakeSettings',
});

export const DEFAULT_SETTINGS = Object.freeze({
  soundOn: true,
  musicOn: true,
  speedMs: 120,
});

function getFreeSkinIds() {
  return SKINS.filter((skin) => skin.price === 0).map((skin) => skin.id);
}

function sanitizeOwnedSkins(ownedSkins) {
  const validIds = new Set(SKINS.map((skin) => skin.id));
  return (ownedSkins || []).filter((id) => validIds.has(id));
}

export function loadPersistentState() {
  const ownedSkins = sanitizeOwnedSkins(
    getStoredJSON(STORAGE_KEYS.ownedSkins, []),
  );
  const mergedOwnedSkins = Array.from(
    new Set([...ownedSkins, ...getFreeSkinIds()]),
  );
  const runtimeOwnedSkins = TESTING?.unlockAllSkins
    ? SKINS.map((skin) => skin.id)
    : mergedOwnedSkins;

  if (!(TESTING && TESTING.unlockAllSkins)) {
    setStoredJSON(STORAGE_KEYS.ownedSkins, mergedOwnedSkins);
  }

  return {
    highScore: getStoredNumber(STORAGE_KEYS.highScore, '0'),
    currency: getStoredNumber(STORAGE_KEYS.currency, '0'),
    ownedSkins: runtimeOwnedSkins,
    selectedSkinId: getStoredJSON(STORAGE_KEYS.selectedSkin, DEFAULT_SKIN_ID),
    settings: {
      ...DEFAULT_SETTINGS,
      ...getStoredJSON(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
    },
  };
}

export function saveCurrency(currency) {
  return setStoredValue(STORAGE_KEYS.currency, currency);
}

export function saveHighScore(highScore) {
  return setStoredValue(STORAGE_KEYS.highScore, highScore);
}

export function saveOwnedSkins(ownedSkins) {
  return setStoredJSON(STORAGE_KEYS.ownedSkins, ownedSkins);
}

export function saveSelectedSkin(selectedSkinId) {
  return setStoredJSON(STORAGE_KEYS.selectedSkin, selectedSkinId);
}

export function saveSettings(settings) {
  return setStoredJSON(STORAGE_KEYS.settings, settings);
}

function removeStoredKey(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`removeStoredKey failed for ${key}:`, error);
    return false;
  }
}

export function resetProgress(options = {}) {
  const { reload = true } = options;

  removeStoredKey(STORAGE_KEYS.highScore);
  removeStoredKey(STORAGE_KEYS.currency);
  removeStoredKey(STORAGE_KEYS.ownedSkins);
  removeStoredKey(STORAGE_KEYS.selectedSkin);

  if (reload && typeof window !== 'undefined') {
    window.location.reload();
  }
}
