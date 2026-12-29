/**
 * quizSessionStore.js
 * Manages the active quiz session in sessionStorage so refreshes do not lose
 * ongoing answers and Solver/Visual pages can detect an active ongoing quiz.
 */

export const ACTIVE_QUIZ_KEY = 'operations_daily_active_quiz';
export const ACTIVE_QUIZ_EVENT = 'od:active-quiz-changed';

function getSessionStorage() {
  if (typeof globalThis !== 'undefined' && globalThis.sessionStorage) {
    return globalThis.sessionStorage;
  }
  return null;
}

function emitChange(quiz) {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(ACTIVE_QUIZ_EVENT, { detail: { quiz } }));
  }
}

export function getActiveQuiz() {
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(ACTIVE_QUIZ_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && Array.isArray(parsed.items) ? parsed : null;
  } catch {
    return null;
  }
}

export function getActiveOngoingQuiz() {
  const quiz = getActiveQuiz();
  return quiz && quiz.status === 'ONGOING' ? quiz : null;
}

export function hasOngoingQuiz() {
  return Boolean(getActiveOngoingQuiz());
}

export function saveActiveQuiz(quiz) {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    if (!quiz) {
      storage.removeItem(ACTIVE_QUIZ_KEY);
    } else {
      storage.setItem(ACTIVE_QUIZ_KEY, JSON.stringify(quiz));
    }
  } catch {
    // ignore storage quota errors
  }
  emitChange(quiz || null);
}

export function clearActiveQuiz() {
  saveActiveQuiz(null);
}

/**
 * Formats seconds as HH:MM:SS (when >= 1h) or MM:SS.
 */
export function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (hh > 0) {
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}
