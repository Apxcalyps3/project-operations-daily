/**
 * flashcardEngine.js
 * Pure JS flashcard deck builder & localStorage spaced-repetition scheduler.
 * Formula cards are derived directly from FORMULA_BANK (zero duplicated formulas).
 */

import { FORMULA_BANK } from './formulaBank.js';
import { CIE_CONCEPT_CARDS } from './cieTerminologyBank.js';

export const FLASHCARD_SRS_STORAGE_KEY = 'pod_flashcards_srs_v1';

const DAY_MS = 24 * 60 * 60 * 1000;

export function normalizeFormulaCourse(rawCourse = '') {
  const s = String(rawCourse || '').toUpperCase();
  if (s.includes('OPMA') || s.includes('OPERATIONS MANAGEMENT')) return 'OPMA';
  if (s.includes('ERGO')) return 'ERGO';
  return 'OPRE';
}

export function getFormulaSubtopic(entry = {}) {
  if (entry.subtopic) return entry.subtopic;
  const id = String(entry.id || '').toLowerCase();
  if (id.startsWith('stat-')) return 'Statistical Analysis';
  if (id.startsWith('lp-') || id.startsWith('sa-') || id.startsWith('ip-') || id.startsWith('gp-') || id.startsWith('nlp-')) return 'Optimization & LP';
  if (id.startsWith('tp-') || id.startsWith('as-') || id.startsWith('sr-') || id.startsWith('nf-') || id.startsWith('ps-')) return 'Networks & Project';
  if (id.startsWith('qt-')) return 'Queueing Theory';
  if (id.startsWith('dp-') || id.startsWith('mc-') || id.startsWith('dt-') || id.startsWith('gt-') || id.startsWith('ahp-')) return 'Stochastic & Decision';
  if (id.startsWith('ic-') || id.startsWith('opma-sc-')) return 'Inventory & Supply Chain';
  if (id.startsWith('opre-sim-')) return 'System Simulation';
  if (id.startsWith('opma-econ-') || id.startsWith('opma-acct-') || id.startsWith('cb-')) return 'Engineering Economy';
  if (id.startsWith('st-') || id.startsWith('fl-') || id.startsWith('ly-') || id.startsWith('fc-')) return 'Production & Facility';
  if (id.startsWith('rel-')) return 'Reliability & Sampling';
  if (id.startsWith('lq-') || id.startsWith('ss-') || id.startsWith('tpm-')) return 'Quality & Six Sigma';
  if (id.startsWith('ergo-safety-') || id.startsWith('ergo-bosh-') || id.startsWith('ergo-noise-') || id.startsWith('ergo-wbgt') || id.startsWith('ergo-lumen-') || id.startsWith('ergo-inverse-square-') || id.startsWith('ergo-vibration-')) return 'Safety & BOSH';
  if (id.startsWith('ergo-mtm1-') || id.startsWith('ergo-standard-') || id.startsWith('ergo-time-study-') || id.startsWith('ergo-work-sampling-') || id.startsWith('ergo-wright-') || id.startsWith('ergo-man-machine')) return 'Work & Time Study';
  if (id.startsWith('ergo-niosh-') || id.startsWith('ergo-murrell-') || id.startsWith('ergo-anthropometry') || id.startsWith('ergo-l5s1-')) return 'Physical Ergonomics';
  if (id.startsWith('ergo-fitts-') || id.startsWith('ergo-hick-') || id.startsWith('ergo-sdt-') || id.startsWith('ergo-nasa-') || id.startsWith('ergo-therp-') || id.startsWith('ergo-weber-')) return 'Cognitive Ergonomics';
  const course = normalizeFormulaCourse(entry.course);
  if (course === 'OPMA') return 'Operations Management';
  if (course === 'ERGO') return 'Ergonomics & Safety';
  return 'Operations Research';
}

export function getConceptSubtopic(card = {}) {
  if (card.subtopic) return card.subtopic;
  const id = String(card.id || '').toLowerCase();
  if (id.includes('shadow-price') || id.includes('duality')) return 'Optimization & LP';
  if (id.includes('littles-law')) return 'Queueing Theory';
  if (id.includes('markov')) return 'Stochastic & Decision';
  if (id.includes('type-i-ii')) return 'Statistical Analysis';
  if (id.includes('verification-validation')) return 'System Simulation';
  if (id.includes('bottleneck') || id.includes('mrp-erp-mes')) return 'Production & Facility';
  if (id.includes('cp-vs-cpk') || id.includes('takt-time') || id.includes('qfd')) return 'Quality & Six Sigma';
  if (id.includes('bullwhip') || id.includes('abc-')) return 'Inventory & Supply Chain';
  if (id.includes('value-engineering')) return 'Engineering Economy';
  if (id.includes('niosh')) return 'Physical Ergonomics';
  if (id.includes('fitts')) return 'Cognitive Ergonomics';
  if (id.includes('hierarchy-controls') || id.includes('ethics')) return 'Safety & BOSH';
  if (id.includes('standard-time')) return 'Work & Time Study';
  return card.course === 'OPMA' ? 'Operations Management' : card.course === 'ERGO' ? 'Ergonomics & Safety' : 'Operations Research';
}

export function buildFlashcardDeck() {
  const formulaCards = FORMULA_BANK.map((entry) => ({
    id: `formula-${entry.id}`,
    course: normalizeFormulaCourse(entry.course),
    subtopic: getFormulaSubtopic(entry),
    kind: 'FORMULA',
    front: entry.topic,
    back: entry.formula,
    note: entry.note || '',
    solverRoute: entry.solverRoute || null,
  }));
  const conceptCards = CIE_CONCEPT_CARDS.map((card) => ({
    ...card,
    subtopic: getConceptSubtopic(card),
  }));
  return [...formulaCards, ...conceptCards];
}

export function filterCardsByCourse(cards, course = 'ALL') {
  const norm = String(course || 'ALL').toUpperCase();
  if (norm === 'ALL') return cards;
  return cards.filter((c) => c.course === norm);
}

export function filterCardsByKind(cards, kind = 'ALL') {
  const norm = String(kind || 'ALL').toUpperCase();
  if (!norm || norm === 'ALL') return cards;
  return cards.filter((c) => c.kind === norm);
}

export function filterCardsBySubtopic(cards, subtopic = 'ALL') {
  const norm = String(subtopic || 'ALL');
  if (!norm || norm === 'ALL') return cards;
  return cards.filter((c) => c.subtopic === norm);
}

export function getAvailableSubtopics(cards, course = 'ALL') {
  const inCourse = filterCardsByCourse(cards, course);
  return Array.from(new Set(inCourse.map((c) => c.subtopic).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );
}

export function shuffleCards(cards) {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function loadSrsState() {
  try {
    const raw = localStorage.getItem(FLASHCARD_SRS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSrsState(state) {
  try {
    localStorage.setItem(FLASHCARD_SRS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function rateCard(prevState, cardId, rating, now = Date.now()) {
  const current = prevState?.[cardId] || { intervalDays: 0, reps: 0, ease: 2.5, dueAt: 0 };
  let intervalDays = 1;
  let reps = current.reps;
  let ease = current.ease || 2.5;

  if (rating === 'again') {
    intervalDays = 0;
    reps = 0;
    ease = Math.max(1.3, ease - 0.2);
  } else if (rating === 'good') {
    reps += 1;
    intervalDays = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(Math.max(3, current.intervalDays) * ease);
  } else if (rating === 'easy') {
    reps += 1;
    ease = Math.min(3.2, ease + 0.15);
    intervalDays = reps === 1 ? 4 : Math.round(Math.max(4, current.intervalDays) * ease * 1.25);
  }

  const next = {
    ...(prevState || {}),
    [cardId]: {
      intervalDays,
      reps,
      ease: Number(ease.toFixed(2)),
      dueAt: now + intervalDays * DAY_MS,
      lastRating: rating,
      lastReviewedAt: now,
    },
  };
  saveSrsState(next);
  return next;
}

export function resetSrsState() {
  saveSrsState({});
  return {};
}

export function isCardDue(cardId, srsState, now = Date.now()) {
  const rec = srsState?.[cardId];
  if (!rec) return true;
  return Number(rec.dueAt || 0) <= now;
}

export function sortDueFirst(cards, srsState, now = Date.now()) {
  return [...cards].sort((a, b) => {
    const aDue = isCardDue(a.id, srsState, now) ? 0 : 1;
    const bDue = isCardDue(b.id, srsState, now) ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    return (srsState?.[a.id]?.dueAt || 0) - (srsState?.[b.id]?.dueAt || 0);
  });
}

export function getDeckStats(cards, srsState, now = Date.now()) {
  let due = 0;
  let mastered = 0;
  let reviewed = 0;
  for (const c of cards) {
    const rec = srsState?.[c.id];
    if (!rec) {
      due += 1;
      continue;
    }
    reviewed += 1;
    if (Number(rec.dueAt || 0) <= now) due += 1;
    if (rec.reps >= 2 || rec.intervalDays >= 3) mastered += 1;
  }
  return { total: cards.length, due, mastered, reviewed };
}
