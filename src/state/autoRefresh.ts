const CHECK_MS = 60 * 1000;

/**
 * Calls `load` whenever the data is older than `everyMs` and the page is visible. It also checks
 * as soon as the page becomes visible again, so nobody comes back to stale data. Returns the cleanup.
 */
export function startAutoRefresh(load: () => void, everyMs: number, lastRun: () => number): () => void {
  const check = () => {
    if (document.visibilityState === 'visible' && Date.now() - lastRun() >= everyMs) load();
  };
  const id = setInterval(check, CHECK_MS);
  document.addEventListener('visibilitychange', check);
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', check); };
}
