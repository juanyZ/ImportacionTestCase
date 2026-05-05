/**
 * Estado en memoria de la ejecución de Playwright por release.
 * releaseId -> { running: boolean, startedAt: Date }
 */
const state = new Map();

export function setRunning(releaseId, running) {
  if (running) {
    state.set(releaseId.toString(), { running: true, startedAt: new Date() });
  } else {
    state.delete(releaseId.toString());
  }
}

export function isRunning(releaseId) {
  const entry = state.get(releaseId?.toString());
  return entry?.running ?? false;
}

export function getStatus(releaseId) {
  const entry = state.get(releaseId?.toString());
  return {
    running: entry?.running ?? false,
    startedAt: entry?.startedAt?.toISOString() ?? null,
  };
}
