/**
 * achievementEngine.js
 * Event-driven evaluator & retroactive backfill across all 4 courses,
 * 29 Solvers, 19 Daily Challenge tracks, 25 Visuals, Built-In Quizzer, and Social sharing.
 */

import {
  ACHIEVEMENT_CATALOG,
  ACHIEVEMENT_RARITIES,
  ACHIEVEMENT_BY_ID,
} from './achievementCatalog.js';
import {
  readAchievementState,
  writeAchievementState,
  emitAchievementUnlocked,
  emitAchievementsUpdated,
  pushAchievementsToCloud,
} from './achievementStore.js';
import {
  normalizeSolverType,
  getSolverCourse,
  ERGO_SOLVER_TYPES,
  ORDERED_SOLVER_TYPES,
} from '../solverRoutes.js';
import { CHALLENGE_KEYS } from '../dailyChallengesService.js';
import { computeAllChallengeStreaks, ALL_CHALLENGE_TRACKS } from '../streakService.js';
import { resolveVisualCourse } from '../visual/visualModulesRegistry.js';
import { QUIZ_TOPIC_MAP } from '../quiz/quizTopicsRegistry.js';
import { emitNotificationsUpdated } from '../notificationService.js';

const SOLVE_HISTORY_KEY = 'operations_daily_solve_history';
const VISUALS_HISTORY_KEY = 'operations_daily_visuals_history';
const QUIZ_HISTORY_KEY = 'operations_daily_quiz_history';

function getSafeStorage(override) {
  if (override) return override;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

function readJsonArray(store, key) {
  if (!store) return [];
  try {
    const raw = store.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readSolvedByTrack(store) {
  const map = {};
  if (!store) return map;
  for (const track of ALL_CHALLENGE_TRACKS) {
    const key = CHALLENGE_KEYS?.[track];
    if (!key) {
      map[track] = {};
      continue;
    }
    try {
      const raw = store.getItem(key);
      const parsed = raw ? JSON.parse(raw) : {};
      map[track] = parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      map[track] = {};
    }
  }
  return map;
}

function getChallengeCourse(track) {
  const t = String(track || '').toUpperCase();
  if (t.startsWith('ERGO_')) return 'ERGO';
  if (t.startsWith('OM_')) return 'OPMA';
  return 'OPRE';
}

function collectMetrics(store, state) {
  const solves = readJsonArray(store, SOLVE_HISTORY_KEY);
  const visuals = readJsonArray(store, VISUALS_HISTORY_KEY);
  const quizzes = readJsonArray(store, QUIZ_HISTORY_KEY);
  const solvedByTrack = readSolvedByTrack(store);

  // Solver metrics
  const solverTypes = new Set();
  const solverCourses = new Set();
  const ergoSolversUsed = new Set();
  let solvedBE = false;

  for (const rec of solves) {
    const norm = normalizeSolverType(rec?.type);
    if (!norm) continue;
    solverTypes.add(norm);
    const c = getSolverCourse(norm);
    if (c !== 'GENERAL') solverCourses.add(c);
    if (ERGO_SOLVER_TYPES.has(norm)) ergoSolversUsed.add(norm);
    if (norm === 'BE') solvedBE = true;
  }

  // Challenge metrics
  let totalChallenges = 0;
  let ergoChallenges = 0;
  let archiveSolved = 0;
  const coursesByDate = new Map();

  for (const track of ALL_CHALLENGE_TRACKS) {
    const bucket = solvedByTrack[track] || {};
    const course = getChallengeCourse(track);
    for (const [dateKey, entry] of Object.entries(bucket)) {
      if (!entry) continue;
      totalChallenges += 1;
      if (course === 'ERGO') ergoChallenges += 1;
      if (entry.isLiveSolve === false) archiveSolved += 1;
      if (!coursesByDate.has(dateKey)) coursesByDate.set(dateKey, new Set());
      coursesByDate.get(dateKey).add(course);
    }
  }

  let maxCoursesSameDay = 0;
  for (const set of coursesByDate.values()) {
    if (set.size > maxCoursesSameDay) maxCoursesSameDay = set.size;
  }

  const streaks = computeAllChallengeStreaks(solvedByTrack);
  const bestStreak = Math.max(
    Number(streaks?.overall?.currentStreak) || 0,
    Number(streaks?.overall?.longestStreak) || 0
  );

  // Visual metrics
  const visualCourses = new Set();
  let ergoVisuals = 0;
  for (const rec of visuals) {
    const raw = String(rec?.course || resolveVisualCourse(rec?.moduleId, rec?.config || {}) || '').toUpperCase();
    const c = raw === 'OR1' || raw === 'OR2' ? 'OPRE' : raw === 'OM' ? 'OPMA' : raw;
    if (c && ['OPRE', 'OPMA', 'ERGO'].includes(c)) {
      visualCourses.add(c);
      if (c === 'ERGO') ergoVisuals += 1;
    }
  }

  // Quizzer metrics
  const completedQuizzes = quizzes.filter((q) => !q?.status || q.status === 'COMPLETED');
  let maxQuizItems = 0;
  let maxQuizCourses = 0;
  let maxPerfectQuizItems = 0;

  for (const q of completedQuizzes) {
    const total = Number(q?.grading?.total ?? q?.items?.length ?? q?.config?.itemCount ?? 0);
    const pct = Number(q?.grading?.percentage ?? 0);
    if (total > maxQuizItems) maxQuizItems = total;
    if (pct === 100 && total > maxPerfectQuizItems) maxPerfectQuizItems = total;

    const topicIds = Array.isArray(q?.config?.topicIds) ? q.config.topicIds : [];
    const courseSet = new Set();
    for (const tid of topicIds) {
      const meta = QUIZ_TOPIC_MAP?.[tid];
      const rawCourse = String(meta?.course || '').toUpperCase();
      const normCourse = rawCourse === 'OR1' || rawCourse === 'OR2' ? 'OPRE' : rawCourse === 'OM' ? 'OPMA' : rawCourse;
      if (normCourse && ['OPRE', 'OPMA', 'ERGO'].includes(normCourse)) {
        courseSet.add(normCourse);
      }
    }
    if (courseSet.size > maxQuizCourses) maxQuizCourses = courseSet.size;
  }

  const shareCount = Math.max(0, Number(state?.stats?.shareCount) || 0);
  const receivedCount = Math.max(0, Number(state?.stats?.receivedCount) || 0);

  return {
    solveCount: solves.length,
    distinctSolverTypes: solverTypes.size,
    distinctSolverCourses: solverCourses.size,
    ergoSolversCount: ergoSolversUsed.size,
    solvedBE: solvedBE ? 1 : 0,
    totalChallenges,
    ergoChallenges,
    archiveSolved,
    maxCoursesSameDay,
    bestStreak,
    visualCount: visuals.length,
    visualCoursesCount: visualCourses.size,
    ergoVisuals,
    quizCount: completedQuizzes.length,
    maxQuizItems,
    maxQuizCourses,
    maxPerfectQuizItems,
    shareCount,
    receivedCount,
    validSolverTypeTotal: ORDERED_SOLVER_TYPES.length,
  };
}

function computeProgressMap(metrics, currentXp = 0) {
  return {
    first_solve: Math.min(1, metrics.solveCount),
    solver_10: Math.min(10, metrics.solveCount),
    solver_50: Math.min(50, metrics.solveCount),
    all_4_courses: Math.min(3, metrics.distinctSolverCourses),
    ergo_specialist: Math.min(5, metrics.ergoSolversCount),
    bosh_officer: metrics.solvedBE,

    first_challenge: Math.min(1, metrics.totalChallenges),
    challenge_15: Math.min(15, metrics.totalChallenges),
    challenge_50: Math.min(50, metrics.totalChallenges),
    four_course_day: Math.min(3, metrics.maxCoursesSameDay),
    ergo_challenger: Math.min(5, metrics.ergoChallenges),
    archive_hunter: Math.min(1, metrics.archiveSolved),

    streak_3: Math.min(3, metrics.bestStreak),
    streak_7: Math.min(7, metrics.bestStreak),
    streak_14: Math.min(14, metrics.bestStreak),
    streak_30: Math.min(30, metrics.bestStreak),
    streak_100: Math.min(100, metrics.bestStreak),

    first_visual: Math.min(1, metrics.visualCount),
    visual_10: Math.min(10, metrics.visualCount),
    visual_all_courses: Math.min(3, metrics.visualCoursesCount),
    ergo_visualist: Math.min(1, metrics.ergoVisuals),

    first_quiz: Math.min(1, metrics.quizCount),
    quiz_5: Math.min(5, metrics.quizCount),
    quiz_marathon: Math.min(50, metrics.maxQuizItems),
    quiz_all_courses: Math.min(3, metrics.maxQuizCourses),
    quiz_perfect_20: Math.min(20, metrics.maxPerfectQuizItems),

    solver_15_types: Math.min(15, metrics.distinctSolverTypes),
    solver_all_29: Math.min(metrics.validSolverTypeTotal, metrics.distinctSolverTypes),
    xp_1000: Math.min(1000, currentXp),

    first_share: Math.min(1, metrics.shareCount),
    share_5: Math.min(5, metrics.shareCount),
    share_receiver: Math.min(1, metrics.receivedCount),
  };
}

function sumUnlockedXp(unlockedMap) {
  let xp = 0;
  for (const id of Object.keys(unlockedMap || {})) {
    const def = ACHIEVEMENT_BY_ID[id];
    if (def) xp += Number(def.xp) || 0;
  }
  return xp;
}

/**
 * Evaluates all 32 achievements against current state/history.
 * Persists changes, emits unlock events (or a single summary toast for silent backfill),
 * and pushes newly unlocked records to Supabase when signed in.
 */
export function evaluateAchievements({ trigger = 'MANUAL', silent = false, storage = null } = {}) {
  const store = getSafeStorage(storage);
  const current = readAchievementState(store);
  const metrics = collectMetrics(store, current);

  const nextUnlocked = { ...current.unlocked };
  const nextProgress = { ...current.progress };
  const newlyUnlocked = [];
  const nowIso = new Date().toISOString();

  // First pass
  let progressMap = computeProgressMap(metrics, sumUnlockedXp(nextUnlocked));
  for (const def of ACHIEVEMENT_CATALOG) {
    if (def.id === 'xp_1000') continue;
    const prog = Math.max(0, Number(progressMap[def.id]) || 0);
    const prevProg = Math.max(0, Number(nextProgress[def.id]?.progress) || 0);
    const effectiveProg = Math.max(prevProg, prog);
    nextProgress[def.id] = { progress: effectiveProg, target: def.target };

    if (!nextUnlocked[def.id] && effectiveProg >= def.target) {
      nextUnlocked[def.id] = { unlockedAt: nowIso, progress: effectiveProg, target: def.target };
      newlyUnlocked.push({ ...def, unlockedAt: nowIso, progress: effectiveProg });
    }
  }

  // Second pass for XP milestone
  const xpDef = ACHIEVEMENT_BY_ID.xp_1000;
  if (xpDef) {
    const totalXp = sumUnlockedXp(nextUnlocked);
    const effectiveXp = Math.max(totalXp, Number(nextProgress.xp_1000?.progress) || 0);
    nextProgress.xp_1000 = { progress: Math.min(xpDef.target, effectiveXp), target: xpDef.target };
    if (!nextUnlocked.xp_1000 && effectiveXp >= xpDef.target) {
      nextUnlocked.xp_1000 = { unlockedAt: nowIso, progress: xpDef.target, target: xpDef.target };
      newlyUnlocked.push({ ...xpDef, unlockedAt: nowIso, progress: xpDef.target });
    }
  }

  const changed =
    newlyUnlocked.length > 0 ||
    JSON.stringify(nextProgress) !== JSON.stringify(current.progress);

  if (changed) {
    writeAchievementState(
      { ...current, unlocked: nextUnlocked, progress: nextProgress },
      store
    );
    emitAchievementsUpdated();
  }

  if (newlyUnlocked.length > 0) {
    if (silent && newlyUnlocked.length > 2) {
      emitAchievementUnlocked({
        isSummary: true,
        count: newlyUnlocked.length,
        totalXpGained: newlyUnlocked.reduce((acc, item) => acc + (Number(item.xp) || 0), 0),
        trigger,
      });
    } else if (!silent) {
      for (const item of newlyUnlocked) {
        emitAchievementUnlocked({ isSummary: false, achievement: item, trigger });
      }
    }
    emitNotificationsUpdated();
    pushAchievementsToCloud(newlyUnlocked).catch(() => {});
  }

  return { newlyUnlocked, changed, totalUnlocked: Object.keys(nextUnlocked).length };
}

let backfillRanInSession = false;

export function runRetroactiveBackfill({ force = false, storage = null } = {}) {
  if (backfillRanInSession && !force) return { skipped: true };
  backfillRanInSession = true;
  return evaluateAchievements({ trigger: 'BACKFILL', silent: true, storage });
}

export function getAchievementSnapshot(storage = null) {
  const store = getSafeStorage(storage);
  const state = readAchievementState(store);
  const metrics = collectMetrics(store, state);
  const progressMap = computeProgressMap(metrics, sumUnlockedXp(state.unlocked));

  const items = ACHIEVEMENT_CATALOG.map((def) => {
    const unlockRec = state.unlocked[def.id] || null;
    const storedProg = Number(state.progress[def.id]?.progress) || 0;
    const liveProg = Number(progressMap[def.id]) || 0;
    const progress = unlockRec
      ? def.target
      : Math.min(def.target, Math.max(storedProg, liveProg));
    return {
      ...def,
      unlocked: Boolean(unlockRec),
      unlockedAt: unlockRec?.unlockedAt || null,
      progress,
      pct: Math.min(100, Math.round((progress / Math.max(1, def.target)) * 100)),
    };
  });

  const unlockedItems = items.filter((i) => i.unlocked);
  const totalXp = unlockedItems.reduce((sum, i) => sum + (Number(i.xp) || 0), 0);
  const maxXp = items.reduce((sum, i) => sum + (Number(i.xp) || 0), 0);
  const completionPct = items.length > 0 ? Math.round((unlockedItems.length / items.length) * 100) : 0;

  let rarestBadge = null;
  for (const item of unlockedItems) {
    const rank = ACHIEVEMENT_RARITIES[item.rarity]?.rank || 0;
    const bestRank = rarestBadge ? ACHIEVEMENT_RARITIES[rarestBadge.rarity]?.rank || 0 : 0;
    if (rank > bestRank) rarestBadge = item;
  }

  return {
    items,
    unlockedCount: unlockedItems.length,
    totalCount: items.length,
    completionPct,
    totalXp,
    maxXp,
    rarestBadge,
  };
}
