/**
 * solverUrlState.js
 * Reusable hash-query serialization & hydration utility for shareable solver URLs.
 * Preserves existing Supabase ShareModal & #/share/:id links without collision.
 */

export function encodeSolverState(stateObj) {
  try {
    const json = JSON.stringify(stateObj ?? {});
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  } catch {
    return '';
  }
}

export function decodeSolverState(encoded) {
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function buildSolverShareUrl(routePath, stateObj) {
  const encoded = encodeSolverState(stateObj);
  if (!encoded || typeof window === 'undefined') return '';
  const base = `${window.location.origin}${window.location.pathname}`;
  const cleanRoute = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return `${base}#${cleanRoute}?state=${encoded}`;
}

export function readSolverStateFromSearch(search = '') {
  try {
    const raw = search || (typeof window !== 'undefined' ? (window.location.hash.split('?')[1] || '') : '');
    const params = new URLSearchParams(raw);
    const stateParam = params.get('state');
    if (stateParam) return decodeSolverState(stateParam);
    return null;
  } catch {
    return null;
  }
}

export async function copyShareUrl(url) {
  if (!url) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
