/**
 * solverRoutes.js
 * Single source of truth mapping all 29 solver types across OR I, OR II, OM, and ERGO
 * to their routes, display labels, and course codes.
 */

export const ORDERED_SOLVER_TYPES = [
  'LP', 'IP', 'SA', 'TP', 'AS', 'SR', 'NF', 'PS',
  'DP', 'QT', 'MC', 'IC', 'DT', 'GT', 'GP', 'NLP', 'AHP', 'STAT',
  'ST', 'FL', 'LY', 'FC', 'CB', 'LQ', 'SS',
  'PE', 'CE', 'MS', 'TS', 'BE',
];

export const SOLVER_ROUTE_MAP = {
  LP: '/solver/lp',
  IP: '/solver/ip',
  SA: '/solver/sensitivity',
  SENSITIVITY: '/solver/sensitivity',
  TP: '/solver/special/transportation',
  AS: '/solver/special/assignment',
  SR: '/solver/special/shortest-route',
  NF: '/solver/special/network-flow',
  PS: '/solver/special/project-scheduling',
  DP: '/solver/or-2/dynamic-programming',
  QT: '/solver/or-2/queueing',
  MC: '/solver/or-2/markov-chains',
  IC: '/solver/or-2/inventory',
  DA: '/solver/or-2/decision-theory',
  DT: '/solver/or-2/decision-theory',
  GT: '/solver/or-2/game-theory',
  GP: '/solver/or-2/goal-programming',
  NLP: '/solver/or-2/nonlinear-programming',
  AHP: '/solver/ahp',
  STAT: '/solver/or-2/statistical-analysis',
  STAND: '/solver/or-2/statistical-analysis/descriptive',
  STANDIST: '/solver/or-2/statistical-analysis/distributions',
  STANH: '/solver/or-2/statistical-analysis/hypothesis',
  STANR: '/solver/or-2/statistical-analysis/regression',
  STANNP: '/solver/or-2/statistical-analysis/nonparametric',
  STANFIT: '/solver/or-2/statistical-analysis/fitting',
  ST: '/solver/om/scheduling-theory',
  FL: '/solver/om/facility-location',
  LY: '/solver/om/facility-layout',
  FC: '/solver/om/forecasting',
  CB: '/solver/om/cost-benefit',
  LQ: '/solver/om/lean-quality',
  SS: '/solver/om/six-sigma',
  PE: '/solver/ergo/physical',
  CE: '/solver/ergo/cognitive',
  MS: '/solver/ergo/motion-study',
  TS: '/solver/ergo/time-study',
  BE: '/solver/ergo/bosh-env',
};

export const SOLVER_LABEL_MAP = {
  ALL: 'ALL',
  LP: 'LINEAR PROGRAMMING',
  IP: 'INTEGER PROGRAMMING',
  SA: 'SENSITIVITY ANALYSIS',
  SENSITIVITY: 'SENSITIVITY ANALYSIS',
  TP: 'TRANSPORTATION',
  AS: 'ASSIGNMENT',
  SR: 'SHORTEST ROUTE',
  NF: 'NETWORK FLOW',
  PS: 'PROJECT SCHEDULING',
  DP: 'DYNAMIC PROGRAMMING',
  QT: 'QUEUEING THEORY',
  MC: 'MARKOV CHAINS',
  IC: 'INVENTORY CONTROL',
  DA: 'DECISION THEORY',
  DT: 'DECISION THEORY',
  GT: 'GAME THEORY',
  GP: 'GOAL PROGRAMMING',
  NLP: 'NONLINEAR PROGRAMMING',
  AHP: 'AHP & PAIRWISE',
  STAT: 'STATISTICAL ANALYSIS',
  STAND: 'DESCRIPTIVE STATISTICS & CIs',
  STANDIST: 'PROBABILITY DISTRIBUTIONS',
  STANH: 'HYPOTHESIS TESTING',
  STANR: 'CORRELATION & REGRESSION',
  STANNP: 'NONPARAMETRIC TESTS',
  STANFIT: 'DISTRIBUTION FITTING',
  ST: 'SCHEDULING THEORY',
  FL: 'FACILITY LOCATION',
  LY: 'FACILITY LAYOUT',
  FC: 'FORECASTING & PLANNING',
  CB: 'COST–BENEFIT ANALYSIS',
  LQ: 'LEAN, MAINTENANCE & QUALITY',
  SS: 'SIX SIGMA & DOE',
  PE: 'PHYSICAL ERGONOMICS',
  CE: 'COGNITIVE ERGONOMICS',
  MS: 'MOTION STUDY',
  TS: 'TIME STUDY & WORK MEASUREMENT',
  BE: 'ENVIRONMENTAL ERGO & BOSH / ISO',
};

export const OR1_SOLVER_TYPES = new Set(['LP', 'IP', 'SA', 'SENSITIVITY', 'TP', 'AS', 'SR', 'NF', 'PS']);
export const OR2_SOLVER_TYPES = new Set(['DP', 'QT', 'MC', 'IC', 'DA', 'DT', 'GT', 'GP', 'NLP', 'AHP']);
export const STAN_SOLVER_TYPES = new Set(['STAT', 'STAND', 'STANDIST', 'STANH', 'STANR', 'STANNP', 'STANFIT']);
export const OPRE_SOLVER_TYPES = new Set([...OR1_SOLVER_TYPES, ...OR2_SOLVER_TYPES]);
export const OM_SOLVER_TYPES = new Set(['ST', 'FL', 'LY', 'FC', 'CB', 'LQ', 'SS']);
export const OPMA_SOLVER_TYPES = OM_SOLVER_TYPES;
export const ERGO_SOLVER_TYPES = new Set(['PE', 'CE', 'MS', 'TS', 'BE']);

export function normalizeSolverType(type) {
  const norm = String(type || 'LP').trim().toUpperCase();
  if (norm === 'SENSITIVITY') return 'SA';
  if (norm === 'DA') return 'DT';
  return norm;
}

export function getSolverRoute(type) {
  const key = String(type || 'LP').trim().toUpperCase();
  return SOLVER_ROUTE_MAP[key] || '/solver/lp';
}

export function getSolverLabel(type) {
  const key = String(type || 'LP').trim().toUpperCase();
  return SOLVER_LABEL_MAP[key] || key;
}

export function getSolverCourse(type) {
  const key = String(type || 'LP').trim().toUpperCase();
  if (OPRE_SOLVER_TYPES.has(key)) return 'OPRE';
  if (OPMA_SOLVER_TYPES.has(key)) return 'OPMA';
  if (ERGO_SOLVER_TYPES.has(key)) return 'ERGO';
  if (STAN_SOLVER_TYPES.has(key)) return 'STAN';
  return 'GENERAL';
}

export function formatCourseLabel(course) {
  const key = String(course || '').trim().toUpperCase();
  if (key === 'OPRE' || key === 'OR1' || key === 'OR2') return 'OPRE';
  if (key === 'OPMA' || key === 'OM') return 'OPMA';
  if (key === 'ERGO') return 'ERGO';
  if (key === 'STAN') return 'STAN';
  if (key === 'MIXED') return 'MIXED';
  if (key === 'GENERAL') return 'GENERAL';
  return key || 'GENERAL';
}
