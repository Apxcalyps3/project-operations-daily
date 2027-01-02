/**
 * flashcardEngine.js
 * Pure JS flashcard deck builder & localStorage spaced-repetition scheduler.
 * Formula cards are derived directly from FORMULA_BANK (zero duplicated formulas).
 */

import { FORMULA_BANK } from './formulaBank.js';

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

const CONCEPT_CARDS = [
  {
    id: 'concept-shadow-price',
    course: 'OPRE',
    kind: 'CONCEPT',
    front: 'Shadow Price (Dual Variable yᵢ)',
    back: 'Marginal change in optimal Z per 1-unit increase in constraint RHS bᵢ within its allowable range.',
    note: 'A binding constraint can have a non-zero shadow price; non-binding slack constraints always have shadow price 0.',
    solverRoute: '/solver/sensitivity',
  },
  {
    id: 'concept-strong-duality',
    course: 'OPRE',
    kind: 'CONCEPT',
    front: 'Strong Duality Theorem',
    back: 'If a primal LP has a finite optimal solution x*, its dual also has a finite optimal solution y* with cᵀx* = bᵀy*.',
    note: 'Complementary slackness pairs every primal slack with a dual variable.',
    solverRoute: '/solver/lp',
  },
  {
    id: 'concept-littles-law',
    course: 'OPRE',
    kind: 'CONCEPT',
    front: "When does Little's Law (L = λW) apply?",
    back: 'To any stable (steady-state) queueing system regardless of arrival distribution, service distribution, or number of servers.',
    note: 'Always use the effective arrival rate λ_{eff} when balking or finite capacity K is present.',
    solverRoute: '/solver/or-2/queueing',
  },
  {
    id: 'concept-markov-memoryless',
    course: 'OPRE',
    kind: 'CONCEPT',
    front: 'Markov Property (Memorylessness)',
    back: 'The conditional probability of future state X_{t+1} depends only on current state X_t, not the prior path.',
    note: 'An ergodic chain (irreducible, aperiodic, positive recurrent) converges to a unique steady-state vector π.',
    solverRoute: '/solver/or-2/markov-chains',
  },
  {
    id: 'concept-type-i-ii',
    course: 'OPRE',
    kind: 'CONCEPT',
    front: 'Type I Error (α) vs. Type II Error (β)',
    back: 'α = P(Reject H₀ | H₀ true). β = P(Fail to reject H₀ | H₀ false). Power = 1 − β.',
    note: 'Lowering α raises β for a fixed sample size n; increasing n reduces both.',
    solverRoute: '/solver/or-2/statistical-analysis',
  },
  {
    id: 'concept-bottleneck',
    course: 'OPMA',
    kind: 'CONCEPT',
    front: 'Theory of Constraints — Process Bottleneck',
    back: 'The resource with the lowest effective capacity (highest utilization) governing overall system throughput.',
    note: 'Time lost at a bottleneck is lost for the entire system; buffer before it and subordinate non-bottlenecks.',
    solverRoute: '/solver/om/scheduling-theory',
  },
  {
    id: 'concept-cp-vs-cpk',
    course: 'OPMA',
    kind: 'CONCEPT',
    front: 'Cₚ vs. Cₚₖ Process Capability',
    back: 'Cₚ measures potential spread capability assuming a centered process; Cₚₖ penalizes off-center mean shift toward the nearest spec limit.',
    note: 'Cₚₖ ≤ Cₚ always, with equality only when the process mean equals the target midpoint.',
    solverRoute: '/solver/om/six-sigma',
  },
  {
    id: 'concept-takt-time',
    course: 'OPMA',
    kind: 'CONCEPT',
    front: 'Takt Time vs. Cycle Time',
    back: 'Takt time = available net production time ÷ customer demand (pace required). Cycle time = actual time between consecutive units produced.',
    note: 'A line meets demand when cycle time ≤ takt time.',
    solverRoute: '/solver/om/lean-quality',
  },
  {
    id: 'concept-niosh-li',
    course: 'ERGO',
    kind: 'CONCEPT',
    front: 'NIOSH Lifting Index (LI) Risk Thresholds',
    back: 'LI = Load / RWL. LI ≤ 1.0: minimal risk; 1.0 < LI ≤ 3.0: increased risk for some workers; LI > 3.0: high risk of low-back injury.',
    note: 'Redesign geometry (H, V, D, A, FM, CM) to raise RWL before relying on administrative controls.',
    solverRoute: '/solver/ergo/physical',
  },
  {
    id: 'concept-fitts-law',
    course: 'ERGO',
    kind: 'CONCEPT',
    front: "Fitts's Law — Speed-Accuracy Tradeoff",
    back: 'Movement time scales linearly with the Index of Difficulty ID = log₂(2D/W), where D is target distance and W is target width.',
    note: 'Larger or closer targets minimize movement time and selection error rates.',
    solverRoute: '/solver/ergo/cognitive',
  },
  {
    id: 'concept-hierarchy-controls',
    course: 'ERGO',
    kind: 'CONCEPT',
    front: 'Hierarchy of Occupational Safety Controls',
    back: 'Most to least effective: Elimination → Substitution → Engineering Controls → Administrative Controls → PPE.',
    note: 'PPE is always the last line of defense when upstream controls cannot remove the hazard.',
    solverRoute: '/solver/ergo/bosh-env',
  },
  {
    id: 'concept-standard-time',
    course: 'ERGO',
    kind: 'CONCEPT',
    front: 'Normal Time vs. Standard Time',
    back: 'Normal Time = Observed Time × Performance Rating Factor. Standard Time = Normal Time × (1 + Allowance Factor) [or ÷ (1 − Allowance)].',
    note: 'Allowances cover personal needs, fatigue, and unavoidable delays (PFD).',
    solverRoute: '/solver/ergo/time-study',
  },
  // ── Additional CIE Conceptual Cards ──
  {
    id: 'concept-bullwhip-effect',
    course: 'OPMA',
    kind: 'CONCEPT',
    front: 'Bullwhip Effect (Supply Chain)',
    back: 'Amplification of demand order variability moving upstream from customers to retailers, distributors, and suppliers.',
    note: 'Driven by demand forecasting updates, order batching, price fluctuations, and rationing; mitigated via POS data sharing & VMI.',
  },
  {
    id: 'concept-abc-classification',
    course: 'OPMA',
    kind: 'CONCEPT',
    front: 'ABC Inventory Classification (Pareto Rule)',
    back: 'Class A: ~10–20% of items, ~70–80% of annual dollar volume (tightest control). Class B: moderate. Class C: ~50% of items, ~5–10% of value.',
    note: 'Prioritizes cycle counting frequency, forecasting effort, and safety stock review.',
  },
  {
    id: 'concept-sim-verification-validation',
    course: 'OPRE',
    kind: 'CONCEPT',
    front: 'Verification vs. Validation (Simulation)',
    back: 'Verification: "Are we building the model right?" (code/logic matches conceptual design). Validation: "Are we building the right model?" (outputs match real system).',
    note: 'Both are required before using simulation results to guide capital or staffing decisions.',
  },
  {
    id: 'concept-qfd-hoq',
    course: 'OPMA',
    kind: 'CONCEPT',
    front: 'QFD / House of Quality',
    back: 'Structured matrix translating customer needs ("WHATs" / Voice of Customer) into measurable engineering characteristics ("HOWs") with correlation roof.',
    note: 'Ranks technical targets by customer importance weights and competitive benchmarks.',
  },
  {
    id: 'concept-value-engineering',
    course: 'OPMA',
    kind: 'CONCEPT',
    front: 'Value Engineering (V = F / C)',
    back: 'Improves product/process value by maximizing required Function (F) relative to total Cost (C) without sacrificing quality or reliability.',
    note: 'Applied during design and pre-production; eliminates unnecessary cost while preserving customer-valued functions.',
  },
  {
    id: 'concept-mrp-erp-mes',
    course: 'OPMA',
    kind: 'CONCEPT',
    front: 'MRP vs. ERP vs. MES',
    back: 'MRP plans dependent-demand material orders from MPS & BOM. ERP integrates enterprise-wide finance, HR, procurement & planning. MES tracks real-time shop-floor execution.',
    note: 'ERP sits at business planning layer; MES bridges ERP plans to physical machines and operators.',
  },
  {
    id: 'concept-engineering-ethics',
    course: 'ERGO',
    kind: 'CONCEPT',
    front: 'Engineering Ethics — Fundamental Canon',
    back: 'Industrial Engineers must hold paramount the safety, health, and welfare of the public, disclose conflicts of interest, and act only within areas of competence.',
    note: 'Safety and ethical obligations override schedule pressure, cost cutting, or undocumented shortcuts.',
  },
];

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
  const conceptCards = CONCEPT_CARDS.map((card) => ({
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
