// Whether and how this device can install the app. Import it early: the browser offers the
// install prompt once per page load, and it is only caught after this module has loaded.

type InstallPromptEvent = Event & { prompt(): Promise<unknown> };
export type InstallState = "installed" | "prompt" | "ios" | "android" | "other";

const STANDALONE = "(display-mode: standalone)";
const listeners = new Set<() => void>();
let promptEvent: InstallPromptEvent | null = null;
let installed = false;

function update(change: () => void) {
  change();
  listeners.forEach((notify) => notify());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // shown from the button in Profil instead
    update(() => { promptEvent = event as InstallPromptEvent; });
  });
  window.addEventListener("appinstalled", () => update(() => { promptEvent = null; installed = true; }));
}

export function installState(): InstallState {
  const iosStandalone = "standalone" in navigator && navigator.standalone === true;
  if (installed || iosStandalone || window.matchMedia(STANDALONE).matches) return "installed";
  if (promptEvent) return "prompt";
  // iPadOS reports itself as a Mac.
  if (/iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return "ios";
  return /Android/.test(navigator.userAgent) ? "android" : "other";
}

export function subscribeInstall(notify: () => void) {
  const standalone = window.matchMedia(STANDALONE);
  listeners.add(notify);
  standalone.addEventListener("change", notify);
  return () => {
    listeners.delete(notify);
    standalone.removeEventListener("change", notify);
  };
}

/** Opens the browser's own install dialog. The event works once; afterwards the card shows the manual steps. */
export async function promptInstall() {
  const event = promptEvent;
  if (!event) return;
  update(() => { promptEvent = null; });
  await event.prompt().catch(() => undefined);
}
