const EVENT_NAMES = Object.freeze({
  statsChanged: 'game:statsChanged',
  gameOverRequested: 'game:gameOverRequested',
  stageTitleVisibilityChanged: 'game:stageTitleVisibilityChanged',
});

function addDocumentListener(eventName, listener) {
  document.addEventListener(eventName, listener);
  return () => document.removeEventListener(eventName, listener);
}

export function emitStatsChanged() {
  document.dispatchEvent(new CustomEvent(EVENT_NAMES.statsChanged));
}

export function onStatsChanged(listener) {
  return addDocumentListener(EVENT_NAMES.statsChanged, listener);
}

export function emitGameOverRequested(detail) {
  document.dispatchEvent(
    new CustomEvent(EVENT_NAMES.gameOverRequested, { detail }),
  );
}

export function onGameOverRequested(listener) {
  return addDocumentListener(EVENT_NAMES.gameOverRequested, listener);
}

export function emitStageTitleVisibilityChanged(isVisible) {
  document.dispatchEvent(
    new CustomEvent(EVENT_NAMES.stageTitleVisibilityChanged, {
      detail: { isVisible },
    }),
  );
}

export function onStageTitleVisibilityChanged(listener) {
  return addDocumentListener(EVENT_NAMES.stageTitleVisibilityChanged, listener);
}
