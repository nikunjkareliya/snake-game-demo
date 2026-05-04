import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('settingsModal', () => {
  beforeEach(() => {
    vi.resetModules();
    document.body.innerHTML = `
      <div id="stage-wrap"></div>
      <div id="ariaLive"></div>
      <button id="trigger">Trigger</button>
    `;
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('does not duplicate save handlers across reopen cycles', async () => {
    const saveSettings = vi.fn();
    const resetProgress = vi.fn();

    vi.doMock('../src/persistence.js', async () => {
      const actual = await vi.importActual('../src/persistence.js');
      return {
        ...actual,
        saveSettings,
        resetProgress,
      };
    });

    const { state } = await import('../src/state.js');
    const { showSettingsModal, hideSettingsModal } = await import('../src/settingsModal.js');

    state.settings = { soundOn: true, musicOn: false, speedMs: 120 };

    document.getElementById('trigger').focus();
    showSettingsModal();
    hideSettingsModal();
    showSettingsModal();

    const musicToggle = document.getElementById('toggleMusic');
    musicToggle.checked = true;
    document.getElementById('settingsSaveBtn').click();

    expect(saveSettings).toHaveBeenCalledTimes(1);
    expect(state.settings.musicOn).toBe(true);
  });

  it('does not duplicate reset handlers across reopen cycles', async () => {
    vi.useFakeTimers();

    const saveSettings = vi.fn();
    const resetProgress = vi.fn();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    vi.doMock('../src/persistence.js', async () => {
      const actual = await vi.importActual('../src/persistence.js');
      return {
        ...actual,
        saveSettings,
        resetProgress,
      };
    });

    await import('../src/state.js');
    const { showSettingsModal, hideSettingsModal } = await import('../src/settingsModal.js');

    showSettingsModal();
    hideSettingsModal();
    showSettingsModal();

    document.getElementById('resetProgressBtn').click();
    vi.advanceTimersByTime(500);

    expect(resetProgress).toHaveBeenCalledTimes(1);
  });
});
