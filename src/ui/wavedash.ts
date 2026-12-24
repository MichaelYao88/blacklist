let notified = false;
let fullscreenAttempted = false;
let fullscreenSyncInstalled = false;

type FullscreenSync = () => void;

function wavedashApi(): WavedashApi | undefined {
  if (typeof window === 'undefined') return undefined;
  const host = window as Window & { Wavedash?: WavedashApi; WavedashJS?: WavedashApi };
  return host.Wavedash ?? host.WavedashJS;
}

function hostnameOf(value: string | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/\.$/, '');
}

function hostMatches(hostname: string, root: string): boolean {
  const host = hostnameOf(hostname);
  return host === root || host.endsWith(`.${root}`);
}

function pageHosts(): string[] {
  if (typeof window === 'undefined') return [];
  const hosts = [hostnameOf(window.location?.hostname)];
  try {
    if (document.referrer) hosts.push(hostnameOf(new URL(document.referrer).hostname));
  } catch {
    // Ignore malformed referrers.
  }
  return hosts.filter(Boolean);
}

function isItchOrGithubPages(): boolean {
  return pageHosts().some((host) => (
    hostMatches(host, 'itch.io')
    || hostMatches(host, 'itch.zone')
    || hostMatches(host, 'github.io')
  ));
}

function isWavedashHost(): boolean {
  return pageHosts().some((host) => (
    hostMatches(host, 'wavedashcdn.com')
    || hostMatches(host, 'wavedash.com')
  ));
}

export function isWavedashRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  if (isItchOrGithubPages()) return false;
  const wd = wavedashApi();
  if (wd && (typeof wd.init === 'function' || typeof wd.requestFullscreen === 'function')) {
    return true;
  }
  return isWavedashHost();
}

function isDesktopPointer(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    if (window.matchMedia('(pointer: coarse)').matches) return false;
    if (window.matchMedia('(hover: none)').matches) return false;
    if (window.matchMedia('(pointer: fine)').matches) return true;
  }
  return (navigator.maxTouchPoints ?? 0) === 0;
}

function swallow(result: unknown): void {
  if (result && typeof (result as Promise<unknown>).then === 'function') {
    void (result as Promise<unknown>).then(() => undefined, () => undefined);
  }
}

function requestNativeFullscreen(): void {
  const root = document.documentElement as HTMLElement & {
    requestFullscreen?: () => Promise<void> | void;
  };
  if (typeof root.requestFullscreen !== 'function') return;
  try {
    swallow(root.requestFullscreen());
  } catch {
    // Fullscreen can be unsupported or blocked; starting the run must continue.
  }
}

export function notifyWavedashLoaded(): void {
  if (typeof window === 'undefined') return;

  const wd = wavedashApi();
  if (!wd || typeof wd.init !== 'function') return;
  if (notified) return;

  notified = true;
  try {
    wd.init();
  } catch {
    // Wavedash may be present but fail on itch.io / GitHub Pages builds.
  }
}

/**
 * Enter fullscreen from a user-gesture handler on desktop Wavedash.
 * Browsers reject fullscreen outside a gesture, so callers must invoke this
 * synchronously from the Play / Start Run click. Failures never throw.
 */
export function maybeEnterWavedashFullscreen(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (fullscreenAttempted) return;
  if (!isWavedashRuntime() || !isDesktopPointer()) return;

  fullscreenAttempted = true;

  const wd = wavedashApi();
  if (wd && typeof wd.requestFullscreen === 'function') {
    try {
      swallow(wd.requestFullscreen(true));
      return;
    } catch {
      // Fall through to the native Fullscreen API.
    }
  }

  requestNativeFullscreen();
}

export function installWavedashFullscreenSync(onChange: FullscreenSync): void {
  if (typeof document === 'undefined' || fullscreenSyncInstalled) return;
  if (!isWavedashRuntime()) return;
  fullscreenSyncInstalled = true;

  const handle = (): void => {
    try {
      onChange();
    } catch {
      // Keep the run going if a layout refresh fails after leaving fullscreen.
    }
  };

  document.addEventListener('fullscreenchange', handle);
  document.addEventListener('webkitfullscreenchange', handle);
}
