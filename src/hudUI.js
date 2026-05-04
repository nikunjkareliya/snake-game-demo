import { state } from './state.js';
import { formatNumber } from './utils.js';
import { onStatsChanged } from './gameEvents.js';

const hudCurrencyEl = document.getElementById('hudCurrency');
const foodCollectedEl = document.getElementById('foodCollected');
const hudScoreEl = document.getElementById('hudScore');
const highScoreEl = document.getElementById('highScore');

let hudInitialized = false;
let lastCurrency = 0;

export function updateStats() {
  if (hudCurrencyEl) {
    const formattedCurrency = formatNumber(state.currency);
    if (state.currency !== lastCurrency) {
      hudCurrencyEl.textContent = formattedCurrency;
      hudCurrencyEl.parentElement?.classList.add('coin-pop');
      setTimeout(() => {
        hudCurrencyEl.parentElement?.classList.remove('coin-pop');
      }, 400);
      lastCurrency = state.currency;
    } else {
      hudCurrencyEl.textContent = formattedCurrency;
    }
  }

  if (hudScoreEl) {
    hudScoreEl.textContent = formatNumber(state.score);
  }

  if (foodCollectedEl) {
    foodCollectedEl.textContent = String(state.foodCollected || 0);
  }

  if (highScoreEl) {
    highScoreEl.textContent = formatNumber(state.highScore);
  }
}

export function initHUDUI() {
  if (hudInitialized) return;

  onStatsChanged(updateStats);
  hudInitialized = true;
  updateStats();
}
