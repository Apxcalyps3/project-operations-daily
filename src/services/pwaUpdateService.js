/**
 * pwaUpdateService.js
 * Manages Service Worker registration, update detection, waiting-worker
 * activation (SKIP_WAITING), and manual cache-clearing refreshes.
 */

let registration = null;
let waitingWorker = null;
let updateAvailable = false;
let initialized = false;
let reloading = false;
const listeners = new Set();

function notify() {
  const snapshot = getPwaUpdateState();
  listeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      // ignore subscriber errors
    }
  });
}

function setWaitingWorker(worker) {
  waitingWorker = worker || null;
  updateAvailable = Boolean(worker);
  notify();
}

export function getPwaUpdateState() {
  return {
    updateAvailable,
    hasRegistration: Boolean(registration),
  };
}

export function subscribePwaUpdate(listener) {
  listeners.add(listener);
  listener(getPwaUpdateState());
  return () => {
    listeners.delete(listener);
  };
}

function watchInstallingWorker(worker) {
  if (!worker) return;
  worker.addEventListener('statechange', () => {
    if (worker.state === 'installed' && navigator.serviceWorker.controller) {
      setWaitingWorker(worker);
    }
  });
}

function bindRegistration(reg) {
  registration = reg;
  if (reg.waiting) {
    setWaitingWorker(reg.waiting);
  }
  reg.addEventListener('updatefound', () => {
    watchInstallingWorker(reg.installing);
  });
  notify();
}

export function initPwaUpdates() {
  if (initialized) return;
  initialized = true;
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });

  const register = () => {
    try {
      sessionStorage.removeItem('pod_preload_reloaded');
    } catch {
      // ignore storage errors
    }
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        bindRegistration(reg);
      })
      .catch(() => {
        // Non-fatal: app remains functional without service worker
      });
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}

export function applyPwaUpdate() {
  if (waitingWorker) {
    try {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } catch {
      window.location.reload();
      return;
    }
    window.setTimeout(() => {
      if (!reloading) {
        reloading = true;
        window.location.reload();
      }
    }, 1500);
    return;
  }
  if (!reloading) {
    reloading = true;
    window.location.reload();
  }
}

export async function checkForPwaUpdate() {
  if (!('serviceWorker' in navigator)) return 'unsupported';
  let reg = registration;
  if (!reg) {
    try {
      reg = await navigator.serviceWorker.getRegistration();
      if (reg) bindRegistration(reg);
    } catch {
      return 'unsupported';
    }
  }
  if (!reg) return 'unsupported';

  try {
    await reg.update();
  } catch {
    return 'up-to-date';
  }

  if (reg.waiting) {
    setWaitingWorker(reg.waiting);
    applyPwaUpdate();
    return 'updating';
  }

  if (reg.installing) {
    const installed = await new Promise((resolve) => {
      const worker = reg.installing;
      let done = false;
      const finish = (val) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        resolve(val);
      };
      const timer = window.setTimeout(() => finish(false), 3000);
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          setWaitingWorker(worker);
          finish(true);
        } else if (worker.state === 'redundant' || worker.state === 'activated') {
          finish(worker.state === 'activated');
        }
      });
    });
    if (installed) {
      applyPwaUpdate();
      return 'updating';
    }
  }

  return 'up-to-date';
}

export async function forceClearAndReload() {
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith('pod-pwa-')).map((key) => caches.delete(key))
      );
    }
  } catch {
    // ignore cache errors
  }
  if (registration) {
    try {
      await registration.update();
    } catch {
      // ignore update errors
    }
  }
  if (!reloading) {
    reloading = true;
    window.location.reload();
  }
}
