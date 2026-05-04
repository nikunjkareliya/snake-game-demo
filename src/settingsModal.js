import { state } from './state.js';
import { UI_FOCUS_DELAY } from './config.js';
import { resetProgress, saveSettings } from './persistence.js';

let settingsBackdrop = null;
let soundEl = null;
let musicEl = null;
let closeBtn = null;
let saveBtn = null;
let cancelBtn = null;
let resetBtn = null;
let lastFocusedEl = null;

function getAriaLiveElement() {
  return document.getElementById('ariaLive');
}

function announce(message) {
  const ariaLive = getAriaLiveElement();
  if (!ariaLive) return;

  ariaLive.textContent = message;
}

function trapFocus(e) {
  const focusable = settingsBackdrop.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
  );
  const list = Array.from(focusable).filter((element) => !element.hasAttribute('disabled'));
  if (list.length === 0) return;

  const first = list[0];
  const last = list[list.length - 1];

  if (e.shiftKey && document.activeElement === first) {
    last.focus();
    e.preventDefault();
  } else if (!e.shiftKey && document.activeElement === last) {
    first.focus();
    e.preventDefault();
  }
}

function handleBackdropClick(e) {
  if (e.target === settingsBackdrop) {
    hideSettingsModal();
  }
}

function handleKeyDown(e) {
  if (e.key === 'Escape') {
    hideSettingsModal();
    return;
  }

  if (e.key === 'Tab') {
    trapFocus(e);
  }
}

function handleSave() {
  const newSettings = {
    ...state.settings,
    soundOn: !!soundEl.checked,
    musicOn: !!musicEl.checked,
  };

  state.settings = newSettings;
  saveSettings(newSettings);
  hideSettingsModal();
}

function handleResetProgress() {
  const confirmed = confirm(
    'Are you sure you want to reset all progress?\n\n' +
      'This will clear:\n' +
      '- High score\n' +
      '- Currency (coins)\n' +
      '- Owned skins\n' +
      '- Selected skin\n\n' +
      'This action cannot be undone!',
  );

  if (!confirmed) return;

  announce('Progress reset. Reloading game...');
  setTimeout(() => resetProgress(), 500);
}

function createSettingsModalIfNeeded() {
  if (settingsBackdrop) return settingsBackdrop;

  settingsBackdrop = document.createElement('div');
  settingsBackdrop.className = 'modal-backdrop';
  settingsBackdrop.setAttribute('aria-hidden', 'true');
  settingsBackdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="settingsTitle">
      <div class="modal-header">
        <h2 id="settingsTitle">Settings</h2>
        <button id="settingsCloseBtn" class="btn btn-close" aria-label="Close settings">✕</button>
      </div>
      <div class="modal-body">
        <label class="row">
          <input id="toggleSound" type="checkbox" />
          <span>Sound Effects</span>
        </label>
        <label class="row">
          <input id="toggleMusic" type="checkbox" />
          <span>Music</span>
        </label>
        <div class="danger-zone">
          <div class="row column">
            <button id="resetProgressBtn" class="btn btn-danger">Reset Progress</button>
            <div class="hint">Clear all saved data (high score, currency, owned skins)</div>
          </div>
        </div>
      </div>
      <div class="modal-footer centered">
        <button id="settingsCancelBtn" class="btn">Cancel</button>
        <button id="settingsSaveBtn" class="btn neon">Save</button>
      </div>
    </div>
  `;

  const stageWrap = document.getElementById('stage-wrap');
  stageWrap?.appendChild(settingsBackdrop);

  soundEl = settingsBackdrop.querySelector('#toggleSound');
  musicEl = settingsBackdrop.querySelector('#toggleMusic');
  closeBtn = settingsBackdrop.querySelector('#settingsCloseBtn');
  saveBtn = settingsBackdrop.querySelector('#settingsSaveBtn');
  cancelBtn = settingsBackdrop.querySelector('#settingsCancelBtn');
  resetBtn = settingsBackdrop.querySelector('#resetProgressBtn');

  closeBtn?.addEventListener('click', hideSettingsModal);
  cancelBtn?.addEventListener('click', hideSettingsModal);
  saveBtn?.addEventListener('click', handleSave);
  resetBtn?.addEventListener('click', handleResetProgress);
  settingsBackdrop.addEventListener('keydown', handleKeyDown);
  settingsBackdrop.addEventListener('click', handleBackdropClick);

  return settingsBackdrop;
}

export function showSettingsModal() {
  createSettingsModalIfNeeded();
  lastFocusedEl = document.activeElement;

  soundEl.checked = !!state.settings?.soundOn;
  musicEl.checked = !!state.settings?.musicOn;

  settingsBackdrop.classList.add('show');
  settingsBackdrop.setAttribute('aria-hidden', 'false');

  setTimeout(() => soundEl?.focus(), UI_FOCUS_DELAY);
}

export function hideSettingsModal() {
  if (!settingsBackdrop) return;

  settingsBackdrop.classList.remove('show');
  settingsBackdrop.setAttribute('aria-hidden', 'true');

  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus();
  }
}
