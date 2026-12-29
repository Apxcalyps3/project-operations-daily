/**
 * shareService.js
 * Unified Send & Share engine for Project Operations Daily v6.0.0.
 * Supports:
 * - Mode A: Short Supabase share links (/#/share/:code) + stateless compressed URL fallback (/#/share/inline/:encoded)
 * - Mode B: Direct user-to-user send & inbox (/#/history/shared)
 * Enforces anti-cheat rules for ongoing quizzes and active Daily Challenges.
 */

import { supabase } from './supabase.js';
import { checkMatchesCurrentDailyProblem } from './dailyChallengesService.js';
import { getActiveOngoingQuiz } from './quiz/quizSessionStore.js';
import { getSolverCourse, getSolverLabel, normalizeSolverType } from './solverRoutes.js';
import { resolveVisualCourse, VISUAL_MODULE_META } from './visual/visualModulesRegistry.js';
import { incrementSocialStat } from './achievements/achievementStore.js';
import { evaluateAchievements } from './achievements/achievementEngine.js';
import { emitNotificationsUpdated } from './notificationService.js';

export const SHARE_INBOX_CACHE_KEY = 'operations_daily_share_inbox_cache_v1';
export const SHARE_INBOX_UPDATED_EVENT = 'od:share-inbox-updated';
export const MAX_INLINE_ENCODED_LEN = 8000;

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function getSafeStorage() {
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

function emitInboxUpdated() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(SHARE_INBOX_UPDATED_EVENT));
  }
  emitNotificationsUpdated();
}

async function getAccessToken() {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch {
    return null;
  }
}

/* ── Envelope Builders ── */

export function buildSolverShareEnvelope({
  solverType,
  model = {},
  mode = 'TRY_IT',
  summary = '',
  title = '',
  note = '',
} = {}) {
  const normType = normalizeSolverType(solverType);
  const cleanModel = isPlainObject(model) ? { ...model } : {};
  if (mode === 'TRY_IT') {
    delete cleanModel.results;
    delete cleanModel.solution;
  }
  return {
    v: 1,
    kind: 'SOLVER',
    mode: mode === 'WITH_SOLUTION' ? 'WITH_SOLUTION' : 'TRY_IT',
    course: getSolverCourse(normType),
    title: String(title || getSolverLabel(normType)).trim().slice(0, 120),
    note: String(note || '').trim().slice(0, 400),
    payload: {
      solverType: normType,
      model: cleanModel,
      ...(mode === 'WITH_SOLUTION' && summary ? { summary: String(summary).slice(0, 400) } : {}),
    },
  };
}

export function buildVisualShareEnvelope({
  moduleId,
  config = {},
  title = '',
  note = '',
} = {}) {
  const slug = String(moduleId || '').trim();
  const meta = VISUAL_MODULE_META[slug];
  const course = resolveVisualCourse(slug, config || {}) || 'GENERAL';
  return {
    v: 1,
    kind: 'VISUAL',
    mode: 'VISUAL_SNAPSHOT',
    course,
    title: String(title || meta?.title || slug).trim().slice(0, 120),
    note: String(note || '').trim().slice(0, 400),
    payload: {
      moduleId: slug,
      title: String(title || meta?.title || slug).trim().slice(0, 120),
      config: isPlainObject(config) ? config : {},
    },
  };
}

export function buildQuizShareEnvelope({
  quiz = {},
  mode = 'CHALLENGE_FRIEND',
  note = '',
} = {}) {
  const safeMode = mode === 'REVIEW_SNAPSHOT' ? 'REVIEW_SNAPSHOT' : 'CHALLENGE_FRIEND';
  const items = Array.isArray(quiz?.items) ? quiz.items : [];
  const name = String(quiz?.name || `${quiz?.config?.testType || 'MIXED'} Quiz`).trim().slice(0, 80);

  const courses = new Set();
  for (const item of items) {
    if (item?.course && ['OR1', 'OR2', 'OM', 'ERGO'].includes(item.course)) {
      courses.add(item.course);
    }
  }
  const course = courses.size === 1 ? [...courses][0] : courses.size > 1 ? 'MIXED' : 'GENERAL';

  const payload =
    safeMode === 'CHALLENGE_FRIEND'
      ? {
          name,
          config: isPlainObject(quiz?.config) ? { ...quiz.config } : {},
          items,
        }
      : {
          name,
          config: isPlainObject(quiz?.config) ? { ...quiz.config } : {},
          items,
          userAnswers: isPlainObject(quiz?.userAnswers) ? quiz.userAnswers : {},
          grading: isPlainObject(quiz?.grading) ? quiz.grading : null,
          elapsedSeconds: Number(quiz?.elapsedSeconds) || 0,
          completedAt: quiz?.completedAt || new Date().toISOString(),
        };

  return {
    v: 1,
    kind: 'QUIZ',
    mode: safeMode,
    course,
    title: name,
    note: String(note || '').trim().slice(0, 400),
    payload,
    _sourceStatus: quiz?.status || null,
    _sourceId: quiz?.id || null,
  };
}

/* ── Anti-Cheat Checks ── */

export function validateShareAntiCheat(envelope) {
  if (!envelope || !isPlainObject(envelope)) {
    return { ok: false, error: 'INVALID SHARE ENVELOPE.' };
  }

  if (envelope.kind === 'SOLVER' && envelope.mode === 'WITH_SOLUTION') {
    const type = envelope.payload?.solverType;
    const model = envelope.payload?.model || {};
    const check = checkMatchesCurrentDailyProblem(type, model);
    if (check?.isMatch) {
      return {
        ok: false,
        reason: 'DAILY_CHALLENGE_LOCKED',
        error: 'WITH SOLUTION sharing is disabled because this problem matches today’s active Daily Challenge. Use TRY IT (Inputs Only) instead.',
      };
    }
  }

  if (envelope.kind === 'QUIZ' && envelope.mode === 'REVIEW_SNAPSHOT') {
    const ongoing = getActiveOngoingQuiz();
    if (
      envelope._sourceStatus === 'ONGOING' ||
      (ongoing && envelope._sourceId && ongoing.id === envelope._sourceId)
    ) {
      return {
        ok: false,
        reason: 'ONGOING_QUIZ_LOCKED',
        error: 'REVIEW SNAPSHOT is locked while a quiz is still ongoing. Complete the quiz or share in CHALLENGE A FRIEND mode.',
      };
    }
  }

  return { ok: true };
}

/* ── Stateless Inline URL Codec (UTF-8 Base64URL Fallback) ── */

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function' ? btoa(binary) : globalThis.Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url) {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  }
  return new Uint8Array(globalThis.Buffer.from(padded, 'base64'));
}

export function encodeInlineShare(envelope) {
  const clean = {
    v: 1,
    kind: envelope.kind,
    mode: envelope.mode,
    course: envelope.course,
    title: envelope.title,
    note: envelope.note,
    payload: envelope.payload,
  };
  const json = JSON.stringify(clean);
  const bytes = new TextEncoder().encode(json);
  const encoded = bytesToBase64Url(bytes);
  if (encoded.length > MAX_INLINE_ENCODED_LEN) {
    return {
      ok: false,
      error: 'ITEM IS TOO LARGE FOR AN OFFLINE INLINE LINK. CONFIGURE SUPABASE SHARE LINKS FOR LARGE QUIZZES.',
    };
  }
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : '';
  return {
    ok: true,
    isInline: true,
    code: `inline:${encoded}`,
    encoded,
    shareUrl: `${origin}/#/share/inline/${encoded}`,
  };
}

export function decodeInlineShare(encoded) {
  try {
    const raw = String(encoded || '').trim();
    if (!raw || raw.length > MAX_INLINE_ENCODED_LEN + 200) {
      return { ok: false, error: 'INVALID OR OVER-LENGTH INLINE SHARE LINK.' };
    }
    const bytes = base64UrlToBytes(raw);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!isPlainObject(parsed) || !['SOLVER', 'VISUAL', 'QUIZ'].includes(parsed.kind)) {
      return { ok: false, error: 'CORRUPTED SHARE PAYLOAD.' };
    }
    return {
      ok: true,
      share: {
        code: 'INLINE',
        kind: parsed.kind,
        mode: parsed.mode,
        course: parsed.course || 'GENERAL',
        title: parsed.title || '',
        note: parsed.note || '',
        senderName: 'Shared Link',
        payload: parsed.payload || {},
        createdAt: null,
        expiresAt: null,
        isInline: true,
      },
    };
  } catch {
    return { ok: false, error: 'UNABLE TO DECODE INLINE SHARE LINK.' };
  }
}

/* ── Mode A: Create & Retrieve Share Links ── */

export async function createShareLink(envelope, { expiryDays = 30 } = {}) {
  const antiCheat = validateShareAntiCheat(envelope);
  if (!antiCheat.ok) return antiCheat;

  const cleanBody = {
    kind: envelope.kind,
    mode: envelope.mode,
    course: envelope.course,
    title: envelope.title,
    note: envelope.note,
    payload: envelope.payload,
    expiryDays,
  };

  try {
    const token = await getAccessToken();
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const resp = await fetch('/api/share-create', {
      method: 'POST',
      headers,
      body: JSON.stringify(cleanBody),
    });

    const data = await resp.json().catch(() => null);
    if (resp.ok && data?.ok && data?.code) {
      const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
      const shareUrl = origin ? `${origin}/#/share/${data.code}` : data.shareUrl;
      incrementSocialStat('shareCount');
      evaluateAchievements({ trigger: 'SHARE_SENT' });
      return {
        ok: true,
        isInline: false,
        code: data.code,
        shareUrl,
        expiresAt: data.expiresAt,
      };
    }

    // Fall back to stateless inline link if server returned 503 or fallbackAllowed
    if (resp.status === 503 || resp.status === 404 || data?.fallbackAllowed) {
      const fallback = encodeInlineShare(cleanBody);
      if (fallback.ok) {
        incrementSocialStat('shareCount');
        evaluateAchievements({ trigger: 'SHARE_SENT' });
      }
      return fallback;
    }

    return { ok: false, error: data?.error || 'FAILED TO CREATE SHARE LINK.' };
  } catch {
    // Offline or local Vite dev server without /api runtime
    const fallback = encodeInlineShare(cleanBody);
    if (fallback.ok) {
      incrementSocialStat('shareCount');
      evaluateAchievements({ trigger: 'SHARE_SENT' });
    }
    return fallback;
  }
}

export async function fetchShareByCode(code, { trackOpen = true } = {}) {
  const clean = String(code || '').trim();
  if (!clean) return { ok: false, error: 'MISSING SHARE CODE.' };

  if (clean.startsWith('inline:')) {
    const res = decodeInlineShare(clean.slice('inline:'.length));
    if (res.ok && trackOpen) {
      incrementSocialStat('receivedCount');
      evaluateAchievements({ trigger: 'SHARE_OPENED' });
    }
    return res;
  }

  try {
    const resp = await fetch(`/api/share-get?code=${encodeURIComponent(clean)}`);
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data?.ok || !data?.share) {
      return { ok: false, error: data?.error || 'SHARED ITEM NOT FOUND.' };
    }
    if (trackOpen) {
      incrementSocialStat('receivedCount');
      evaluateAchievements({ trigger: 'SHARE_OPENED' });
    }
    return { ok: true, share: data.share };
  } catch {
    return { ok: false, error: 'NETWORK ERROR LOADING SHARED ITEM.' };
  }
}

export function extractShareCodeFromInput(rawInput) {
  const text = String(rawInput || '').trim();
  if (!text) return '';
  const inlineMatch = text.match(/#\/share\/inline\/([a-zA-Z0-9_-]+)/);
  if (inlineMatch) return `inline:${inlineMatch[1]}`;
  const codeMatch = text.match(/#\/share\/([a-zA-Z0-9_-]+)/);
  if (codeMatch) return codeMatch[1];
  return text.replace(/[^a-zA-Z0-9:_-]/g, '');
}

/* ── Mode B: Direct User-to-User Send & Inbox ── */

export function getCachedShareInbox() {
  const store = getSafeStorage();
  if (!store) return { received: [], sent: [], unreadCount: 0 };
  try {
    const raw = store.getItem(SHARE_INBOX_CACHE_KEY);
    if (!raw) return { received: [], sent: [], unreadCount: 0 };
    const parsed = JSON.parse(raw);
    return {
      received: Array.isArray(parsed?.received) ? parsed.received : [],
      sent: Array.isArray(parsed?.sent) ? parsed.sent : [],
      unreadCount: Math.max(0, Number(parsed?.unreadCount) || 0),
    };
  } catch {
    return { received: [], sent: [], unreadCount: 0 };
  }
}

function writeInboxCache(inbox) {
  const store = getSafeStorage();
  if (!store) return;
  try {
    store.setItem(SHARE_INBOX_CACHE_KEY, JSON.stringify(inbox));
  } catch {
    // ignore quota errors
  }
}

export function clearLocalShareCache() {
  const store = getSafeStorage();
  if (store) {
    try {
      store.removeItem(SHARE_INBOX_CACHE_KEY);
    } catch {
      // ignore errors
    }
  }
  emitInboxUpdated();
}

export async function sendDirectShare({ recipientQuery, envelope }) {
  const antiCheat = validateShareAntiCheat(envelope);
  if (!antiCheat.ok) return antiCheat;

  const token = await getAccessToken();
  if (!token) {
    return { ok: false, error: 'SIGN IN WITH GOOGLE TO SEND DIRECTLY TO ANOTHER OPERATOR.' };
  }

  try {
    const resp = await fetch('/api/share-send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        recipientQuery: String(recipientQuery || '').trim(),
        kind: envelope.kind,
        mode: envelope.mode,
        course: envelope.course,
        title: envelope.title,
        note: envelope.note,
        payload: envelope.payload,
      }),
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data?.ok) {
      return { ok: false, error: data?.error || 'FAILED TO SEND SHARED ITEM.' };
    }
    incrementSocialStat('shareCount');
    evaluateAchievements({ trigger: 'SHARE_SENT' });
    return { ok: true, shareId: data.shareId, recipientName: data.recipientName };
  } catch {
    return { ok: false, error: 'NETWORK ERROR. DIRECT SEND REQUIRES THE DEPLOYED API.' };
  }
}

export async function fetchDirectShareInbox() {
  const token = await getAccessToken();
  if (!token) return getCachedShareInbox();

  try {
    const resp = await fetch('/api/share-inbox', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data?.ok) return getCachedShareInbox();
    const inbox = {
      received: Array.isArray(data.received) ? data.received : [],
      sent: Array.isArray(data.sent) ? data.sent : [],
      unreadCount: Math.max(0, Number(data.unreadCount) || 0),
    };
    writeInboxCache(inbox);
    emitInboxUpdated();
    return inbox;
  } catch {
    return getCachedShareInbox();
  }
}

export async function markDirectShareRead(id) {
  const token = await getAccessToken();
  if (!token || !id) return false;
  try {
    await fetch('/api/share-inbox', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id, isRead: true }),
    });
    const cached = getCachedShareInbox();
    const received = cached.received.map((item) => (item.id === id ? { ...item, isRead: true } : item));
    writeInboxCache({ ...cached, received, unreadCount: received.filter((i) => !i.isRead).length });
    emitInboxUpdated();
    return true;
  } catch {
    return false;
  }
}

export async function dismissDirectShare(id) {
  const token = await getAccessToken();
  if (!token || !id) return false;
  try {
    await fetch('/api/share-inbox', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id, isDismissed: true }),
    });
    const cached = getCachedShareInbox();
    const received = cached.received.filter((item) => item.id !== id);
    writeInboxCache({ ...cached, received, unreadCount: received.filter((i) => !i.isRead).length });
    emitInboxUpdated();
    return true;
  } catch {
    return false;
  }
}

export async function markAllDirectSharesRead() {
  const token = await getAccessToken();
  if (!token) return false;
  try {
    await fetch('/api/share-inbox', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ markAllRead: true }),
    });
    const cached = getCachedShareInbox();
    const received = cached.received.map((item) => ({ ...item, isRead: true }));
    writeInboxCache({ ...cached, received, unreadCount: 0 });
    emitInboxUpdated();
    return true;
  } catch {
    return false;
  }
}

export function recordDirectShareOpened() {
  incrementSocialStat('receivedCount');
  evaluateAchievements({ trigger: 'SHARE_OPENED' });
}
