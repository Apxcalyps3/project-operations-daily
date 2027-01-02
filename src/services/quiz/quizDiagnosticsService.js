/**
 * quizDiagnosticsService.js
 * Computes per-topic CIE Readiness Breakdown, average time-per-item,
 * missed-item retry drills, and weakest-topic mappings from Quiz History.
 */

import { getQuizHistory } from '../api.js';
import { QUIZ_TOPIC_MAP } from './quizTopicsRegistry.js';

const TOPIC_TO_FLASHCARD_SUBTOPIC = {
  LP: 'Optimization & LP',
  IP: 'Optimization & LP',
  SA: 'Optimization & LP',
  GP: 'Optimization & LP',
  NLP: 'Optimization & LP',
  TP: 'Networks & Project',
  AS: 'Networks & Project',
  SR: 'Networks & Project',
  NF: 'Networks & Project',
  PS: 'Networks & Project',
  DP: 'Stochastic & Decision',
  MC: 'Stochastic & Decision',
  DA: 'Stochastic & Decision',
  GT: 'Stochastic & Decision',
  AHP: 'Stochastic & Decision',
  QT: 'Queueing Theory',
  IC: 'Inventory & Supply Chain',
  STAT: 'Statistical Analysis',
  ST: 'Production & Facility',
  FL: 'Production & Facility',
  LY: 'Production & Facility',
  FC: 'Production & Facility',
  CB: 'Engineering Economy',
  EE: 'Engineering Economy',
  LQ: 'Quality & Six Sigma',
  SS: 'Quality & Six Sigma',
  PE: 'Physical Ergonomics',
  CE: 'Cognitive Ergonomics',
  MS: 'Work & Time Study',
  TS: 'Work & Time Study',
  BE: 'Safety & BOSH',
};

export function computeQuizDiagnostics(historyInput) {
  const history = Array.isArray(historyInput) ? historyInput : getQuizHistory();
  const byTopic = new Map();
  const missedMap = new Map();

  for (const quiz of history) {
    if (!quiz || !Array.isArray(quiz.items) || quiz.items.length === 0) continue;
    const resultsById = quiz.grading?.resultsById || {};
    const totalItems = quiz.items.length;
    const elapsed = Math.max(0, Number(quiz.elapsedSeconds || 0));
    const secPerItem = elapsed > 0 && totalItems > 0 ? elapsed / totalItems : 0;

    for (const item of quiz.items) {
      if (!item?.topicId) continue;
      const meta = QUIZ_TOPIC_MAP[item.topicId] || {};
      const entry = byTopic.get(item.topicId) || {
        topicId: item.topicId,
        label: item.topicLabel || meta.label || item.topicId,
        course: item.course || meta.course || 'OPRE',
        attempts: 0,
        correct: 0,
        totalSeconds: 0,
        timedAttempts: 0,
      };
      const res = resultsById[item.id];
      const isCorrect = Boolean(res?.isCorrect);
      entry.attempts += 1;
      if (isCorrect) entry.correct += 1;
      if (secPerItem > 0) {
        entry.totalSeconds += secPerItem;
        entry.timedAttempts += 1;
      }
      byTopic.set(item.topicId, entry);

      if (res && !isCorrect) {
        const dedupeKey = `${item.topicId}::${String(item.prompt || '').slice(0, 120)}`;
        if (!missedMap.has(dedupeKey)) {
          missedMap.set(dedupeKey, {
            ...item,
            lastMissedAt: quiz.completedAt || quiz.createdAt || '',
          });
        }
      }
    }
  }

  const topics = Array.from(byTopic.values())
    .map((t) => ({
      ...t,
      accuracyPct: t.attempts > 0 ? Math.round((t.correct / t.attempts) * 100) : 0,
      avgSecondsPerItem:
        t.timedAttempts > 0 ? Math.round(t.totalSeconds / t.timedAttempts) : null,
    }))
    .sort((a, b) => {
      if (a.accuracyPct !== b.accuracyPct) return a.accuracyPct - b.accuracyPct;
      return b.attempts - a.attempts;
    });

  const totalAttempts = topics.reduce((sum, t) => sum + t.attempts, 0);
  const totalCorrect = topics.reduce((sum, t) => sum + t.correct, 0);
  const missedItems = Array.from(missedMap.values()).slice(0, 60);

  return {
    topics,
    missedItems,
    totalQuizzes: history.length,
    totalAttempts,
    overallAccuracyPct: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0,
  };
}

export function getWeakestTopicIds(diagnostics, limit = 5) {
  return (diagnostics?.topics || []).slice(0, limit).map((t) => t.topicId);
}

export function getWeakSubtopicsForFlashcards(diagnostics, thresholdPct = 75) {
  const weak = (diagnostics?.topics || []).filter((t) => t.accuracyPct < thresholdPct);
  const list = weak.length > 0 ? weak : (diagnostics?.topics || []).slice(0, 3);
  return Array.from(
    new Set(list.map((t) => TOPIC_TO_FLASHCARD_SUBTOPIC[t.topicId]).filter(Boolean))
  );
}

export function buildMissedItemsQuiz(missedItems = [], options = {}) {
  const selected = missedItems.slice(0, 30);
  if (selected.length === 0) {
    throw new Error('No missed items found in Quiz History yet.');
  }
  const now = Date.now();
  const topicIds = Array.from(new Set(selected.map((it) => it.topicId)));
  const items = selected.map((it, idx) => ({
    ...it,
    id: `retry_${now}_${idx + 1}`,
  }));
  return {
    id: `quiz_retry_${now}`,
    name: `Retry Missed Items (${items.length})`,
    status: 'ONGOING',
    createdAt: new Date(now).toISOString(),
    startedAtMs: now,
    elapsedSeconds: 0,
    config: {
      topicIds,
      testType: 'MIXED',
      contentFocus: 'MIXED',
      itemCount: items.length,
      timerMode: 'UNTIMED',
      timeLimitSeconds: 0,
      showStopwatch: true,
      hideTimer: false,
      allowReferenceTables: Boolean(options.allowReferenceTables),
    },
    alarmEnabled: false,
    alarmQueue: [],
    timestamps: [],
    flaggedItemIds: [],
    userAnswers: {},
    items,
  };
}
