let notified = false;

export function notifyWavedashLoaded(): void {
  if (typeof window === 'undefined') return;

  const wd = (window as Window & { Wavedash?: WavedashApi }).Wavedash;
  if (!wd || typeof wd.init !== 'function') return;
  if (notified) return;

  notified = true;
  try {
    wd.init();
  } catch {
    // Wavedash may be present but fail on itch.io / GitHub Pages builds.
  }
}
