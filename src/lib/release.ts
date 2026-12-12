// Only a full navigation normally checks the SW. A long-lived tab or an
// installed PWA can return to the foreground without navigating at all.
export function safeToRefresh() {
  return !document.querySelector("dialog[open], .log-form, .atlas-hero.immersive, .atlas.cinema");
}

export function watchRelease(registration: ServiceWorkerRegistration) {
  let lastCheck = -Infinity;
  let pending = false;
  const check = async () => {
    if (document.hidden || !navigator.onLine || !registration.active ||
        registration.installing || pending || !safeToRefresh()) return;
    if (Date.now() - lastCheck < 60_000) return;
    pending = true;
    lastCheck = Date.now();
    try {
      // Ask the browser for the actual worker, not the precached app shell.
      await registration.update();
    } catch {
      // A transient failure must leave the offline guide and local data intact.
      lastCheck = -Infinity;
    } finally {
      pending = false;
    }
  };
  const restored = (event: PageTransitionEvent) => { if (event.persisted) void check(); };
  document.addEventListener("visibilitychange", check);
  window.addEventListener("online", check);
  window.addEventListener("pageshow", restored);
  return () => {
    document.removeEventListener("visibilitychange", check);
    window.removeEventListener("online", check);
    window.removeEventListener("pageshow", restored);
  };
}
