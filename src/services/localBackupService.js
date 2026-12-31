/**
 * localBackupService.js
 * Versioned local backup, validation, checksum verification, merge/replace restore,
 * and safe local data reset for Project Operations Daily v7.0.0.
 *
 * Strictly allowlists app-owned data keys and NEVER reads, exports, or modifies
 * Supabase session/auth keys (sb-*) or temporary OAuth state.
 */

import { CHALLENGE_KEYS } from './dailyChallengesService.js';
import {
  ACHIEVEMENTS_STORAGE_KEY,
  emitAchievementsUpdated,
} from './achievements/achievementStore.js';
import {
  NOTIF_STATE_KEY,
  LAST_SEEN_VERSION_KEY,
  emitNotificationsUpdated,
} from './notificationService.js';
import {
  SHARE_INBOX_CACHE_KEY,
  SHARE_INBOX_UPDATED_EVENT,
} from './shareService.js';
import { getActiveOngoingQuiz } from './quiz/quizSessionStore.js';
import { APP_RELEASE_VERSION } from '../../shared/releaseNotes.js';

export const BACKUP_FORMAT = 'POD_LOCAL_BACKUP';
export const BACKUP_SCHEMA_VERSION = 1;
export const LOCAL_DATA_RESTORED_EVENT = 'pod:local-data-restored';

export const SOLVE_HISTORY_KEY = 'operations_daily_solve_history';
export const VISUALS_HISTORY_KEY = 'operations_daily_visuals_history';
export const QUIZ_HISTORY_KEY = 'operations_daily_quiz_history';
export const RATINGS_KEY = 'operations_daily_ratings';
export const THEME_KEY = 'op_theme';
export const NUMBER_MODE_KEY = 'op_number_display_mode';
export const DECIMAL_PLACES_KEY = 'op_decimal_places';
export const REMINDER_NUDGE_DISMISSED_KEY = 'op_reminder_nudge_dismissed';

export const CHALLENGE_KEY_LIST = Object.freeze(
  Array.from(new Set(Object.values(CHALLENGE_KEYS).filter(Boolean)))
);

export const PREFERENCE_KEYS = Object.freeze([
  THEME_KEY,
  NUMBER_MODE_KEY,
  DECIMAL_PLACES_KEY,
  RATINGS_KEY,
  NOTIF_STATE_KEY,
  LAST_SEEN_VERSION_KEY,
  REMINDER_NUDGE_DISMISSED_KEY,
]);

export const LOCAL_BACKUP_KEYS = Object.freeze({
  solvers: SOLVE_HISTORY_KEY,
  challenges: CHALLENGE_KEY_LIST,
  visuals: VISUALS_HISTORY_KEY,
  quizzes: QUIZ_HISTORY_KEY,
  achievements: ACHIEVEMENTS_STORAGE_KEY,
  sharedInbox: SHARE_INBOX_CACHE_KEY,
  preferences: PREFERENCE_KEYS,
});

export const ALL_ALLOWLISTED_KEYS = Object.freeze(
  Array.from(
    new Set([
      SOLVE_HISTORY_KEY,
      ...CHALLENGE_KEY_LIST,
      VISUALS_HISTORY_KEY,
      QUIZ_HISTORY_KEY,
      ACHIEVEMENTS_STORAGE_KEY,
      SHARE_INBOX_CACHE_KEY,
      ...PREFERENCE_KEYS,
    ])
  )
);

const ALLOWLIST_SET = new Set(ALL_ALLOWLISTED_KEYS);
const CHALLENGE_KEY_SET = new Set(CHALLENGE_KEY_LIST);
const PREFERENCE_ONLY_SET = new Set([
  THEME_KEY,
  NUMBER_MODE_KEY,
  DECIMAL_PLACES_KEY,
  LAST_SEEN_VERSION_KEY,
  REMINDER_NUDGE_DISMISSED_KEY,
]);

const ARRAY_KEYS = new Set([
  SOLVE_HISTORY_KEY,
  VISUALS_HISTORY_KEY,
  QUIZ_HISTORY_KEY,
  RATINGS_KEY,
]);

const OBJECT_KEYS = new Set([
  ...CHALLENGE_KEY_LIST,
  ACHIEVEMENTS_STORAGE_KEY,
  SHARE_INBOX_CACHE_KEY,
  NOTIF_STATE_KEY,
]);

const STRING_KEYS = new Set([
  THEME_KEY,
  NUMBER_MODE_KEY,
  DECIMAL_PLACES_KEY,
  LAST_SEEN_VERSION_KEY,
  REMINDER_NUDGE_DISMISSED_KEY,
]);

const FORBIDDEN_EXACT_KEYS = new Set([
  'op_accounts',
  'op_user',
  'pod_oauth_return_hash',
  'operations_daily_active_quiz',
]);

export function isForbiddenKey(key) {
  const k = String(key || '');
  if (!k) return true;
  if (k.startsWith('sb-')) return true;
  if (FORBIDDEN_EXACT_KEYS.has(k)) return true;
  return !ALLOWLIST_SET.has(k);
}

function getSafeStorage(override = null) {
  if (override) return override;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function safeParseJson(raw, fallback = null) {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Deterministic canonical JSON serializer (sorted object keys recursively)
 * so checksum computation is identical regardless of key insertion order.
 */
function canonicalize(value) {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.map(canonicalize);
  if (typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value).sort()) {
      if (value[k] !== undefined) {
        out[k] = canonicalize(value[k]);
      }
    }
    return out;
  }
  return value;
}

/**
 * Synchronous deterministic 64-bit integrity checksum (dual FNV-1a 32-bit lanes)
 * over canonical JSON of backup `data`.
 */
export function computeDataChecksum(dataObj) {
  const serialized = JSON.stringify(canonicalize(dataObj ?? {}));
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < serialized.length; i++) {
    const ch = serialized.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `fnv64:${part1}${part2}`;
}

function countSolvedChallengesFromData(dataObj) {
  let count = 0;
  for (const key of CHALLENGE_KEY_LIST) {
    const bucket = dataObj?.[key];
    if (isPlainObject(bucket)) {
      count += Object.values(bucket).filter(Boolean).length;
    }
  }
  return count;
}

function countAchievementsFromData(dataObj) {
  const ach = dataObj?.[ACHIEVEMENTS_STORAGE_KEY];
  if (isPlainObject(ach) && isPlainObject(ach.unlocked)) {
    return Object.keys(ach.unlocked).length;
  }
  return 0;
}

function countSharedInboxFromData(dataObj) {
  const inbox = dataObj?.[SHARE_INBOX_CACHE_KEY];
  if (!isPlainObject(inbox)) return 0;
  const received = Array.isArray(inbox.received) ? inbox.received.length : 0;
  const sent = Array.isArray(inbox.sent) ? inbox.sent.length : 0;
  return received + sent;
}

function computeSummaryFromData(dataObj) {
  return {
    solvers: Array.isArray(dataObj?.[SOLVE_HISTORY_KEY]) ? dataObj[SOLVE_HISTORY_KEY].length : 0,
    challenges: countSolvedChallengesFromData(dataObj),
    visuals: Array.isArray(dataObj?.[VISUALS_HISTORY_KEY]) ? dataObj[VISUALS_HISTORY_KEY].length : 0,
    quizzes: Array.isArray(dataObj?.[QUIZ_HISTORY_KEY]) ? dataObj[QUIZ_HISTORY_KEY].length : 0,
    achievements: countAchievementsFromData(dataObj),
    sharedInbox: countSharedInboxFromData(dataObj),
    ratings: Array.isArray(dataObj?.[RATINGS_KEY]) ? dataObj[RATINGS_KEY].length : 0,
  };
}

function collectAllowlistedData(store) {
  const data = {};
  let sizeBytes = 0;
  let totalKeys = 0;

  if (!store) return { data, sizeBytes, totalKeys };

  for (const key of ALL_ALLOWLISTED_KEYS) {
    if (isForbiddenKey(key)) continue;
    let raw;
    try {
      raw = store.getItem(key);
    } catch {
      raw = null;
    }
    if (raw === null || raw === undefined) continue;

    totalKeys += 1;
    sizeBytes += (key.length + raw.length) * 2; // UTF-16 estimate in browser storage

    if (STRING_KEYS.has(key)) {
      data[key] = String(raw);
    } else if (ARRAY_KEYS.has(key)) {
      const parsed = safeParseJson(raw, null);
      if (Array.isArray(parsed)) data[key] = parsed;
    } else if (OBJECT_KEYS.has(key)) {
      const parsed = safeParseJson(raw, null);
      if (isPlainObject(parsed)) data[key] = parsed;
    }
  }

  return { data, sizeBytes, totalKeys };
}

export function getLocalDataSummary(storageOverride = null) {
  const store = getSafeStorage(storageOverride);
  const { data, sizeBytes, totalKeys } = collectAllowlistedData(store);
  const counts = computeSummaryFromData(data);
  return {
    ...counts,
    totalKeys,
    sizeBytes,
    sizeKB: Number((sizeBytes / 1024).toFixed(2)),
  };
}

export function getBackupFilename(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `operations-daily-backup-${y}-${m}-${d}.json`;
}

export function buildBackupEnvelope(storageOverride = null, { now = new Date() } = {}) {
  const store = getSafeStorage(storageOverride);
  const { data } = collectAllowlistedData(store);
  const summary = computeSummaryFromData(data);
  const checksum = computeDataChecksum(data);

  return {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: APP_RELEASE_VERSION,
    exportedAt: now.toISOString(),
    summary,
    checksum,
    data,
  };
}

export function exportBackupToFile(storageOverride = null) {
  const now = new Date();
  const envelope = buildBackupEnvelope(storageOverride, { now });
  const filename = getBackupFilename(now);
  const json = JSON.stringify(envelope, null, 2);

  if (typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return { ok: true, filename, envelope, sizeBytes: json.length };
}

/**
 * Parses and strictly validates an imported backup JSON string or object.
 */
export function parseAndValidateBackup(rawInput) {
  let parsed = rawInput;
  if (typeof rawInput === 'string') {
    if (!rawInput.trim()) {
      return { ok: false, error: 'THE SELECTED FILE IS EMPTY.' };
    }
    try {
      parsed = JSON.parse(rawInput);
    } catch {
      return { ok: false, error: 'INVALID JSON FILE. PLEASE SELECT A VALID .JSON BACKUP EXPORT.' };
    }
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'BACKUP ROOT MUST BE A JSON OBJECT.' };
  }

  if (parsed.format !== BACKUP_FORMAT) {
    return {
      ok: false,
      error: `UNSUPPORTED BACKUP FORMAT. EXPECTED "${BACKUP_FORMAT}".`,
    };
  }

  if (Number(parsed.schemaVersion) !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `UNSUPPORTED BACKUP SCHEMA VERSION (${parsed.schemaVersion ?? 'UNKNOWN'}).`,
    };
  }

  if (!isPlainObject(parsed.data)) {
    return { ok: false, error: 'BACKUP FILE IS MISSING A VALID "data" SECTION.' };
  }

  // Strictly reject forbidden auth keys or unallowlisted keys
  const keys = Object.keys(parsed.data);
  for (const key of keys) {
    if (key.startsWith('sb-') || FORBIDDEN_EXACT_KEYS.has(key)) {
      return {
        ok: false,
        error: `BACKUP REJECTED: CONTAINS RESTRICTED SESSION/AUTH KEY "${key}".`,
      };
    }
    if (!ALLOWLIST_SET.has(key)) {
      return {
        ok: false,
        error: `BACKUP REJECTED: CONTAINS UNRECOGNIZED KEY "${key}".`,
      };
    }

    const val = parsed.data[key];
    if (ARRAY_KEYS.has(key) && !Array.isArray(val)) {
      return { ok: false, error: `INVALID DATA TYPE FOR "${key}" (EXPECTED ARRAY).` };
    }
    if (OBJECT_KEYS.has(key) && !isPlainObject(val)) {
      return { ok: false, error: `INVALID DATA TYPE FOR "${key}" (EXPECTED OBJECT).` };
    }
    if (STRING_KEYS.has(key) && typeof val !== 'string') {
      return { ok: false, error: `INVALID DATA TYPE FOR "${key}" (EXPECTED STRING).` };
    }
  }

  // Validate theme / decimal preference values when present
  if (parsed.data[THEME_KEY] !== undefined && !['dark', 'light'].includes(parsed.data[THEME_KEY])) {
    return { ok: false, error: `INVALID THEME VALUE "${parsed.data[THEME_KEY]}".` };
  }
  if (
    parsed.data[NUMBER_MODE_KEY] !== undefined &&
    !['DECIMAL', 'FRACTION', 'decimal', 'fraction'].includes(parsed.data[NUMBER_MODE_KEY])
  ) {
    return { ok: false, error: `INVALID NUMBER DISPLAY MODE "${parsed.data[NUMBER_MODE_KEY]}".` };
  }

  // Integrity checksum check
  const expectedChecksum = computeDataChecksum(parsed.data);
  if (!parsed.checksum || typeof parsed.checksum !== 'string') {
    return {
      ok: false,
      integrity: 'MISSING',
      error: 'BACKUP FILE IS MISSING AN INTEGRITY CHECKSUM.',
    };
  }
  if (parsed.checksum !== expectedChecksum) {
    return {
      ok: false,
      integrity: 'MISMATCH',
      error: 'BACKUP INTEGRITY CHECK FAILED. THE FILE MAY BE CORRUPTED OR MODIFIED.',
    };
  }

  const summary = computeSummaryFromData(parsed.data);
  return {
    ok: true,
    backup: {
      format: parsed.format,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      appVersion: String(parsed.appVersion || 'UNKNOWN'),
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null,
      summary,
      checksum: parsed.checksum,
      data: parsed.data,
      integrity: 'VERIFIED',
      keyCount: keys.length,
    },
  };
}

/* ── Merge Helpers ── */

function getRecordTimestamp(item) {
  const ts = item?.updatedAt || item?.completedAt || item?.createdAt || item?.timestamp || 0;
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  const parsed = Date.parse(String(ts));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getRecordIdentity(item, keyName) {
  if (item?.id !== undefined && item?.id !== null && String(item.id) !== '') {
    return `id:${String(item.id)}`;
  }
  if (keyName === SOLVE_HISTORY_KEY) {
    return `s:${item?.timestamp || item?.createdAt || ''}|${item?.type || ''}|${item?.summary || item?.title || ''}`;
  }
  if (keyName === VISUALS_HISTORY_KEY) {
    return `v:${item?.timestamp || item?.createdAt || ''}|${item?.moduleId || item?.type || ''}|${item?.title || ''}`;
  }
  if (keyName === QUIZ_HISTORY_KEY) {
    return `q:${item?.createdAt || item?.completedAt || item?.timestamp || ''}|${item?.name || ''}`;
  }
  if (keyName === RATINGS_KEY) {
    return `r:${item?.timestamp || item?.createdAt || ''}|${item?.rating ?? ''}`;
  }
  return `raw:${JSON.stringify(canonicalize(item))}`;
}

function mergeArrayRecords(existingArr, incomingArr, keyName) {
  const byKey = new Map();
  const addItem = (item) => {
    if (!item || typeof item !== 'object') return;
    const identity = getRecordIdentity(item, keyName);
    const prev = byKey.get(identity);
    if (!prev) {
      byKey.set(identity, item);
      return;
    }
    const prevTs = getRecordTimestamp(prev);
    const nextTs = getRecordTimestamp(item);
    if (nextTs >= prevTs) {
      byKey.set(identity, { ...prev, ...item });
    }
  };
  (Array.isArray(existingArr) ? existingArr : []).forEach(addItem);
  (Array.isArray(incomingArr) ? incomingArr : []).forEach(addItem);

  return Array.from(byKey.values()).sort((a, b) => getRecordTimestamp(b) - getRecordTimestamp(a));
}

function mergeChallengeBuckets(existingObj, incomingObj) {
  const merged = {};
  const existing = isPlainObject(existingObj) ? existingObj : {};
  const incoming = isPlainObject(incomingObj) ? incomingObj : {};
  for (const dateKey of new Set([...Object.keys(existing), ...Object.keys(incoming)])) {
    merged[dateKey] = existing[dateKey] ?? incoming[dateKey];
  }
  return merged;
}

function mergeAchievements(existingObj, incomingObj) {
  const ex = isPlainObject(existingObj) ? existingObj : {};
  const inc = isPlainObject(incomingObj) ? incomingObj : {};

  const exUnlocked = isPlainObject(ex.unlocked) ? ex.unlocked : {};
  const incUnlocked = isPlainObject(inc.unlocked) ? inc.unlocked : {};
  const unlocked = {};

  for (const id of new Set([...Object.keys(exUnlocked), ...Object.keys(incUnlocked)])) {
    const a = exUnlocked[id];
    const b = incUnlocked[id];
    if (a && !b) {
      unlocked[id] = a;
    } else if (!a && b) {
      unlocked[id] = b;
    } else if (a && b) {
      const tA = a.unlockedAt ? Date.parse(a.unlockedAt) : Infinity;
      const tB = b.unlockedAt ? Date.parse(b.unlockedAt) : Infinity;
      unlocked[id] = {
        unlockedAt: tA <= tB ? a.unlockedAt : b.unlockedAt,
        progress: Math.max(Number(a.progress) || 0, Number(b.progress) || 0),
        target: Math.max(1, Number(a.target) || 1, Number(b.target) || 1),
      };
    }
  }

  const exProgress = isPlainObject(ex.progress) ? ex.progress : {};
  const incProgress = isPlainObject(inc.progress) ? inc.progress : {};
  const progress = {};

  for (const id of new Set([...Object.keys(exProgress), ...Object.keys(incProgress)])) {
    const a = exProgress[id];
    const b = incProgress[id];
    progress[id] = {
      progress: Math.max(Number(a?.progress) || 0, Number(b?.progress) || 0),
      target: Math.max(1, Number(a?.target) || 1, Number(b?.target) || 1),
    };
  }

  return {
    version: 1,
    unlocked,
    progress,
    stats: {
      shareCount: Math.max(Number(ex?.stats?.shareCount) || 0, Number(inc?.stats?.shareCount) || 0),
      receivedCount: Math.max(Number(ex?.stats?.receivedCount) || 0, Number(inc?.stats?.receivedCount) || 0),
    },
  };
}

function mergeShareInbox(existingObj, incomingObj) {
  const ex = isPlainObject(existingObj) ? existingObj : {};
  const inc = isPlainObject(incomingObj) ? incomingObj : {};
  const received = mergeArrayRecords(ex.received, inc.received, SHARE_INBOX_CACHE_KEY);
  const sent = mergeArrayRecords(ex.sent, inc.sent, SHARE_INBOX_CACHE_KEY);
  const unreadCount = received.filter((item) => !item?.isRead && !item?.isDismissed).length;
  return { received, sent, unreadCount };
}

function capIds(list, max = 60) {
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const id = String(raw || '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= max) break;
  }
  return out;
}

function mergeNotificationState(existingObj, incomingObj, includePreferences) {
  const ex = isPlainObject(existingObj) ? existingObj : {};
  const inc = isPlainObject(incomingObj) ? incomingObj : {};
  return {
    enabled: includePreferences && typeof inc.enabled === 'boolean'
      ? inc.enabled
      : typeof ex.enabled === 'boolean'
        ? ex.enabled
        : true,
    readIds: capIds([...(Array.isArray(ex.readIds) ? ex.readIds : []), ...(Array.isArray(inc.readIds) ? inc.readIds : [])]),
    dismissedIds: capIds([...(Array.isArray(ex.dismissedIds) ? ex.dismissedIds : []), ...(Array.isArray(inc.dismissedIds) ? inc.dismissedIds : [])]),
    urgentToastDateKey: String(ex.urgentToastDateKey || inc.urgentToastDateKey || ''),
  };
}

function emitRestoreEvents(detail) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  emitAchievementsUpdated();
  emitNotificationsUpdated();
  window.dispatchEvent(new CustomEvent(SHARE_INBOX_UPDATED_EVENT));
  window.dispatchEvent(new CustomEvent(LOCAL_DATA_RESTORED_EVENT, { detail }));
}

/**
 * Restores a validated backup envelope (or raw JSON/object) into localStorage.
 * Mode: 'MERGE' (recommended default) | 'REPLACE'
 */
export function restoreLocalBackup(
  input,
  {
    mode = 'MERGE',
    includePreferences = true,
    storageOverride = null,
    bypassQuizGuard = false,
    skipEvents = false,
  } = {}
) {
  if (!bypassQuizGuard && getActiveOngoingQuiz()) {
    return {
      ok: false,
      reason: 'ONGOING_QUIZ_ACTIVE',
      error: 'RESTORE BLOCKED WHILE A QUIZ IS ONGOING. FINISH OR ABANDON YOUR ACTIVE QUIZ FIRST.',
    };
  }

  const store = getSafeStorage(storageOverride);
  if (!store) {
    return { ok: false, error: 'LOCAL STORAGE IS NOT AVAILABLE IN THIS ENVIRONMENT.' };
  }

  let verifiedBackup;
  if (isPlainObject(input) && input.integrity === 'VERIFIED' && isPlainObject(input.data)) {
    const check = computeDataChecksum(input.data);
    if (check !== input.checksum) {
      return { ok: false, integrity: 'MISMATCH', error: 'BACKUP CHECKSUM MISMATCH ON RESTORE.' };
    }
    verifiedBackup = input;
  } else {
    const validated = parseAndValidateBackup(input);
    if (!validated.ok) return validated;
    verifiedBackup = validated.backup;
  }

  const safeMode = mode === 'REPLACE' ? 'REPLACE' : 'MERGE';
  const incomingData = verifiedBackup.data;

  try {
    if (safeMode === 'REPLACE') {
      for (const key of ALL_ALLOWLISTED_KEYS) {
        if (!includePreferences && PREFERENCE_ONLY_SET.has(key)) continue;
        store.removeItem(key);
      }
      for (const [key, value] of Object.entries(incomingData)) {
        if (isForbiddenKey(key)) continue;
        if (!includePreferences && PREFERENCE_ONLY_SET.has(key)) continue;
        if (STRING_KEYS.has(key)) {
          store.setItem(key, String(value));
        } else {
          store.setItem(key, JSON.stringify(value));
        }
      }
    } else {
      for (const [key, value] of Object.entries(incomingData)) {
        if (isForbiddenKey(key)) continue;
        if (PREFERENCE_ONLY_SET.has(key)) {
          if (includePreferences) {
            store.setItem(key, String(value));
          }
          continue;
        }

        const existingRaw = store.getItem(key);
        if (ARRAY_KEYS.has(key)) {
          const existingArr = safeParseJson(existingRaw, []);
          const merged = mergeArrayRecords(existingArr, value, key);
          store.setItem(key, JSON.stringify(merged));
        } else if (CHALLENGE_KEY_SET.has(key)) {
          const existingObj = safeParseJson(existingRaw, {});
          const merged = mergeChallengeBuckets(existingObj, value);
          store.setItem(key, JSON.stringify(merged));
        } else if (key === ACHIEVEMENTS_STORAGE_KEY) {
          const existingObj = safeParseJson(existingRaw, {});
          const merged = mergeAchievements(existingObj, value);
          store.setItem(key, JSON.stringify(merged));
        } else if (key === SHARE_INBOX_CACHE_KEY) {
          const existingObj = safeParseJson(existingRaw, {});
          const merged = mergeShareInbox(existingObj, value);
          store.setItem(key, JSON.stringify(merged));
        } else if (key === NOTIF_STATE_KEY) {
          const existingObj = safeParseJson(existingRaw, {});
          const merged = mergeNotificationState(existingObj, value, includePreferences);
          store.setItem(key, JSON.stringify(merged));
        }
      }
    }
  } catch (err) {
    return {
      ok: false,
      error: err?.message?.includes('Quota')
        ? 'BROWSER STORAGE QUOTA EXCEEDED. CLEAR OLD RECORDS AND TRY AGAIN.'
        : 'FAILED TO WRITE RESTORED DATA TO LOCAL STORAGE.',
    };
  }

  const summary = getLocalDataSummary(store);
  const restoredAt = new Date().toISOString();

  if (!skipEvents) {
    emitRestoreEvents({
      mode: safeMode,
      includePreferences,
      restoredAt,
      summary,
      cleared: false,
    });
  }

  return {
    ok: true,
    mode: safeMode,
    includePreferences,
    restoredAt,
    summary,
  };
}

/**
 * Clears all allowlisted local app data (NEVER removes Supabase sb-* auth keys).
 */
export function clearAllLocalBackupData({
  storageOverride = null,
  preservePreferences = true,
  bypassQuizGuard = false,
  skipEvents = false,
} = {}) {
  if (!bypassQuizGuard && getActiveOngoingQuiz()) {
    return {
      ok: false,
      reason: 'ONGOING_QUIZ_ACTIVE',
      error: 'CLEAR BLOCKED WHILE A QUIZ IS ONGOING. FINISH OR ABANDON YOUR ACTIVE QUIZ FIRST.',
    };
  }

  const store = getSafeStorage(storageOverride);
  if (!store) {
    return { ok: false, error: 'LOCAL STORAGE IS NOT AVAILABLE.' };
  }

  let removedCount = 0;
  for (const key of ALL_ALLOWLISTED_KEYS) {
    if (isForbiddenKey(key)) continue;
    if (preservePreferences && PREFERENCE_ONLY_SET.has(key)) continue;
    if (store.getItem(key) !== null) {
      store.removeItem(key);
      removedCount += 1;
    }
  }

  const summary = getLocalDataSummary(store);
  if (!skipEvents) {
    emitRestoreEvents({
      mode: 'CLEAR',
      includePreferences: !preservePreferences,
      restoredAt: new Date().toISOString(),
      summary,
      cleared: true,
    });
  }

  return { ok: true, removedCount, summary };
}
