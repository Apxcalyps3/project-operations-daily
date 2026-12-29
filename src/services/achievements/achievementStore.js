/**
 * achievementStore.js
 * Guest localStorage persistence + optional Supabase cloud sync (public.user_achievements).
 */

import { supabase } from '../supabase.js';

export const ACHIEVEMENTS_STORAGE_KEY = 'operations_daily_achievements_v1';
export const ACHIEVEMENT_UNLOCKED_EVENT = 'od:achievement-unlocked';
export const ACHIEVEMENTS_UPDATED_EVENT = 'od:achievements-updated';

const DEFAULT_STATE = {
  version: 1,
  unlocked: {}, // { [id]: { unlockedAt, progress, target } }
  progress: {}, // { [id]: { progress, target } }
  stats: {
    shareCount: 0,
    receivedCount: 0,
  },
};

function getSafeStorage(override) {
  if (override) return override;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

export function readAchievementState(storageOverride = null) {
  const store = getSafeStorage(storageOverride);
  if (!store) {
    return {
      version: 1,
      unlocked: {},
      progress: {},
      stats: { shareCount: 0, receivedCount: 0 },
    };
  }
  try {
    const raw = store.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) {
      return {
        version: 1,
        unlocked: {},
        progress: {},
        stats: { shareCount: 0, receivedCount: 0 },
      };
    }
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      unlocked: parsed?.unlocked && typeof parsed.unlocked === 'object' ? parsed.unlocked : {},
      progress: parsed?.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      stats: {
        shareCount: Math.max(0, Number(parsed?.stats?.shareCount) || 0),
        receivedCount: Math.max(0, Number(parsed?.stats?.receivedCount) || 0),
      },
    };
  } catch {
    return {
      version: 1,
      unlocked: {},
      progress: {},
      stats: { shareCount: 0, receivedCount: 0 },
    };
  }
}

export function writeAchievementState(nextState, storageOverride = null) {
  const store = getSafeStorage(storageOverride);
  const sanitized = {
    version: 1,
    unlocked: nextState?.unlocked && typeof nextState.unlocked === 'object' ? nextState.unlocked : {},
    progress: nextState?.progress && typeof nextState.progress === 'object' ? nextState.progress : {},
    stats: {
      shareCount: Math.max(0, Number(nextState?.stats?.shareCount) || 0),
      receivedCount: Math.max(0, Number(nextState?.stats?.receivedCount) || 0),
    },
  };
  if (store) {
    try {
      store.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // ignore storage quota errors
    }
  }
  return sanitized;
}

export function emitAchievementUnlocked(payload) {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(ACHIEVEMENT_UNLOCKED_EVENT, { detail: payload }));
  }
}

export function emitAchievementsUpdated() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(ACHIEVEMENTS_UPDATED_EVENT));
  }
}

export function incrementSocialStat(field, storageOverride = null) {
  if (field !== 'shareCount' && field !== 'receivedCount') return readAchievementState(storageOverride);
  const current = readAchievementState(storageOverride);
  const next = {
    ...current,
    stats: {
      ...current.stats,
      [field]: (Number(current.stats[field]) || 0) + 1,
    },
  };
  writeAchievementState(next, storageOverride);
  emitAchievementsUpdated();
  return next;
}

export function clearLocalAchievementCache(storageOverride = null) {
  const store = getSafeStorage(storageOverride);
  if (store) {
    try {
      store.removeItem(ACHIEVEMENTS_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
  emitAchievementsUpdated();
}

async function getSignedInUid() {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    const user = data?.session?.user;
    if (user?.id && user?.email_confirmed_at) return user.id;
    return null;
  } catch {
    return null;
  }
}

export async function pushAchievementsToCloud(records = []) {
  if (!Array.isArray(records) || records.length === 0) return false;
  const uid = await getSignedInUid();
  if (!uid || !supabase) return false;

  try {
    const rows = records.map((r) => ({
      user_id: uid,
      achievement_id: r.id,
      progress: Math.max(0, Math.floor(Number(r.progress) || 0)),
      target: Math.max(1, Math.floor(Number(r.target) || 1)),
      unlocked_at: r.unlockedAt || null,
      metadata: r.metadata && typeof r.metadata === 'object' ? r.metadata : {},
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from('user_achievements')
      .upsert(rows, { onConflict: 'user_id,achievement_id' });
    if (error) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Merges Supabase user_achievements with localStorage (keeping earliest unlocked_at and max progress).
 * Falls back silently if the migration table has not been created yet.
 */
export async function syncAchievementsFromCloud() {
  const uid = await getSignedInUid();
  if (!uid || !supabase) return { synced: false };

  try {
    const { data, error } = await supabase
      .from('user_achievements')
      .select('achievement_id, progress, target, unlocked_at')
      .eq('user_id', uid);

    if (error) return { synced: false };

    const local = readAchievementState();
    const nextUnlocked = { ...local.unlocked };
    const nextProgress = { ...local.progress };

    for (const row of data || []) {
      const id = row.achievement_id;
      const remoteProg = Math.max(0, Number(row.progress) || 0);
      const target = Math.max(1, Number(row.target) || 1);
      const localProg = Math.max(0, Number(nextProgress[id]?.progress) || 0);
      nextProgress[id] = { progress: Math.max(localProg, remoteProg), target };

      if (row.unlocked_at) {
        const existingAt = nextUnlocked[id]?.unlockedAt;
        const earliest =
          existingAt && new Date(existingAt).getTime() < new Date(row.unlocked_at).getTime()
            ? existingAt
            : row.unlocked_at;
        nextUnlocked[id] = {
          unlockedAt: earliest,
          progress: Math.max(remoteProg, nextUnlocked[id]?.progress || 0, target),
          target,
        };
      }
    }

    writeAchievementState({ ...local, unlocked: nextUnlocked, progress: nextProgress });

    // Push any local-only unlocks up to Supabase
    const remoteSet = new Set((data || []).filter((r) => r.unlocked_at).map((r) => r.achievement_id));
    const localOnly = Object.entries(nextUnlocked)
      .filter(([id]) => !remoteSet.has(id))
      .map(([id, rec]) => ({
        id,
        progress: rec.progress,
        target: rec.target,
        unlockedAt: rec.unlockedAt,
      }));

    if (localOnly.length > 0) {
      await pushAchievementsToCloud(localOnly);
    }

    emitAchievementsUpdated();
    return { synced: true };
  } catch {
    return { synced: false };
  }
}

export { DEFAULT_STATE };
