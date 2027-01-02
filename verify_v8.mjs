import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  solveGoldenSection,
  solveNewton1D,
  solveParabolic1D,
  solveUnconstrained2D,
  solveSteepestDescent,
  solveLagrangeQuadratic,
  solveParabolic2DKKT,
} from './src/services/or2/nonlinearProgrammingEngine.js';
import { FORMULA_BANK } from './src/services/formulaBank.js';
import { CIE_CONCEPT_CARDS } from './src/services/cieTerminologyBank.js';
import { validateMathSyntax } from './src/utils/mathFormulaParser.js';
import { buildFlashcardDeck } from './src/services/flashcardEngine.js';
import { generateRandomNLPProblem } from './src/services/or2ProblemGenerators.js';
import { getDailyOR2NLModel } from './src/services/or2DailyChallengesService.js';
import {
  combinatoricsCalc,
  bayesTheoremCalc,
  probabilityDistribution,
  generateRandomStatProblem,
} from './src/services/or2/statisticalAnalysisEngine.js';
import { linearInterpolate } from './src/services/examReferenceTables.js';
import { ORDERED_SOLVER_TYPES } from './src/services/solverRoutes.js';
import { ALL_CHALLENGE_TRACKS } from './src/services/streakService.js';
import { VALID_VISUAL_MODULES } from './src/services/visual/visualModulesRegistry.js';
import { QUIZ_TOPICS } from './src/services/quiz/quizTopicsRegistry.js';
import {
  CONCEPTUAL_MCQ_BANK,
  CONCEPTUAL_TF_BANK,
  IDENTIFICATION_BANK,
} from './src/services/quiz/quizConceptualBank.js';
import { APP_RELEASE_VERSION } from './shared/releaseNotes.js';

const approxEq = (actual, expected, tol = 1e-3, msg = '') => {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= tol,
    `${msg} expected ~${expected}, got ${actual}`
  );
};

// 1. Version sync checks across package.json, package-lock.json, metadata.json, releaseNotes.js & sw.js
const EXPECTED_VERSION = '8.0.0';
const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const lock = JSON.parse(fs.readFileSync(new URL('./package-lock.json', import.meta.url), 'utf8'));
const meta = JSON.parse(fs.readFileSync(new URL('./metadata.json', import.meta.url), 'utf8'));
const swSrc = fs.readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8');
assert.equal(pkg.version, EXPECTED_VERSION, 'package.json version must be 8.0.0');
assert.equal(lock.version, EXPECTED_VERSION, 'package-lock.json version must be 8.0.0');
assert.equal(lock.packages?.['']?.version, EXPECTED_VERSION, 'package-lock.json root package version must be 8.0.0');
assert.equal(meta.version, EXPECTED_VERSION, 'metadata.json version must be 8.0.0');
assert.equal(APP_RELEASE_VERSION, EXPECTED_VERSION, 'shared/releaseNotes.js APP_RELEASE_VERSION must be 8.0.0');
assert.ok(swSrc.includes(`CACHE_NAME = 'pod-pwa-v${EXPECTED_VERSION}'`), 'public/sw.js CACHE_NAME must be pod-pwa-v8.0.0');

// 2. Inventory counts sync
const deck = buildFlashcardDeck();
const byCourse = deck.reduce((acc, card) => {
  acc[card.course] = (acc[card.course] || 0) + 1;
  return acc;
}, {});
assert.equal(ORDERED_SOLVER_TYPES.length, 32, 'Expected 32 solvers');
assert.equal(ALL_CHALLENGE_TRACKS.length, 21, 'Expected 21 daily challenge tracks');
assert.equal(VALID_VISUAL_MODULES.size, 25, 'Expected 25 unique visuals');
assert.equal(FORMULA_BANK.length, 141, 'Expected 141 formulas');
assert.equal(CIE_CONCEPT_CARDS.length, 99, 'Expected 99 concept flashcards');
assert.equal(deck.length, 240, 'Expected 240 total flashcards');
assert.deepEqual(byCourse, { OPRE: 91, OPMA: 102, ERGO: 47 }, 'Flashcard course breakdown mismatch');
assert.equal(QUIZ_TOPICS.length, 31, 'Expected 31 quizzer topics');
assert.equal(IDENTIFICATION_BANK.length, 115, 'Expected 115 identification quiz items');
assert.equal(CONCEPTUAL_TF_BANK.length, 80, 'Expected 80 true/false quiz items');
assert.equal(CONCEPTUAL_MCQ_BANK.length, 76, 'Expected 76 MCQ quiz items');

// 3. Zero duplicate SVG icon assignments in SolverPage.jsx (Icon + iconSrc)
const solverPageSrc = fs.readFileSync(new URL('./src/pages/SolverPage.jsx', import.meta.url), 'utf8');
const iconMatches = [...solverPageSrc.matchAll(/^\s*(?:Icon|iconSrc):\s*([A-Za-z0-9_]+),/gm)].map((m) => m[1]);
assert.equal(iconMatches.length, 32, `Expected 32 solver Icon/iconSrc entries, found ${iconMatches.length}`);
assert.equal(new Set(iconMatches).size, iconMatches.length, `Duplicate solver icons found: ${iconMatches.join(', ')}`);

// 4. Golden Section Search
const gs = solveGoldenSection({ coeffs: [0, -1, 6, 2], lowerBound: 0, upperBound: 5, isMax: true, tolerance: 0.01 });
assert.ok(!gs.error, `Golden section error: ${gs.error}`);
approxEq(gs.optimalX, 3, 0.02, 'Golden section x*');
approxEq(gs.optimalZ, 11, 0.02, 'Golden section f*');
assert.ok(gs.iterations.every((it) => typeof it.decision === 'string' && it.decision.length > 0), 'Golden section decision strings missing');

// 5. Newton's Method (1D Optimization)
const nt = solveNewton1D({ coeffs: [0, 0, -1, 6, 2], x0: 0, isMax: true, tolerance: 1e-5 });
assert.ok(!nt.error, `Newton 1D error: ${nt.error}`);
approxEq(nt.optimalX, 3, 1e-4, 'Newton quadratic x*');
approxEq(nt.optimalZ, 11, 1e-4, 'Newton quadratic f*');
assert.ok(nt.classification.includes('MAXIMUM'), `Expected MAXIMUM, got ${nt.classification}`);
assert.equal(nt.matchesGoal, true);

const ntCubic = solveNewton1D({ coeffs: [0, -1, 3, 9, 0], x0: 4, isMax: true, tolerance: 1e-6 });
assert.ok(!ntCubic.error, `Newton cubic error: ${ntCubic.error}`);
approxEq(ntCubic.optimalX, 3, 1e-4, 'Newton cubic x*');
approxEq(ntCubic.optimalZ, 27, 1e-3, 'Newton cubic f*');

const ntStall = solveNewton1D({ coeffs: [0, 0, 0, 5, 1], x0: 1, isMax: true });
assert.ok(ntStall.error && ntStall.error.includes("f''"), 'Newton stall guard failed');

// 6. 1D Parabolic Vertex
const p1d = solveParabolic1D({ a: -1, b: 6, c: 2, isMax: true, lowerBound: '0', upperBound: '5' });
assert.ok(!p1d.error, `Parabolic 1D error: ${p1d.error}`);
approxEq(p1d.optimalXNumeric, 3, 1e-5, 'Parabolic 1D x*');
approxEq(p1d.optimalZNumeric, 11, 1e-5, 'Parabolic 1D f*');

// 7. Unconstrained 2D Hessian (Min, Max, Saddle, Singular)
const uMin = solveUnconstrained2D({ a: 1, b: 2, c: 0, d: -6, e: -8, k: 10, isMax: false });
assert.ok(!uMin.error, `Unconstrained min error: ${uMin.error}`);
approxEq(uMin.optimalX1Numeric, 3, 1e-5, 'Unconstrained min x1*');
approxEq(uMin.optimalX2Numeric, 2, 1e-5, 'Unconstrained min x2*');
assert.ok(uMin.classification.includes('MINIMUM'), 'Expected MINIMUM classification');
assert.equal(uMin.isSaddle, false);
assert.equal(uMin.matchesGoal, true);

const uMax = solveUnconstrained2D({ a: -1, b: -1, c: 0, d: 6, e: 4, k: 0, isMax: true });
assert.ok(!uMax.error, `Unconstrained max error: ${uMax.error}`);
approxEq(uMax.optimalX1Numeric, 3, 1e-5, 'Unconstrained max x1*');
approxEq(uMax.optimalX2Numeric, 2, 1e-5, 'Unconstrained max x2*');
assert.ok(uMax.classification.includes('MAXIMUM'), 'Expected MAXIMUM classification');

const uSaddle = solveUnconstrained2D({ a: 1, b: -1, c: 0, d: 0, e: 0, k: 0, isMax: true });
assert.ok(!uSaddle.error, `Unconstrained saddle error: ${uSaddle.error}`);
assert.equal(uSaddle.isSaddle, true, 'Expected saddle detection');
assert.ok(uSaddle.classification.includes('SADDLE'), 'Expected SADDLE classification');

const uSingular = solveUnconstrained2D({ a: 1, b: 1, c: 2, d: 0, e: 0, k: 0, isMax: false });
assert.ok(uSingular.error && uSingular.error.includes('Singular'), 'Singular Hessian guard failed');

// 8. Steepest Ascent / Descent
const sa = solveSteepestDescent({ a: -1, b: -2, c: 0, d: 6, e: 8, k: 0, x1Init: 0, x2Init: 0, isMax: true, tolerance: 1e-3, maxIterations: 30 });
assert.ok(!sa.error, `Steepest ascent error: ${sa.error}`);
approxEq(sa.optimalX1, 3, 0.02, 'Steepest ascent x1*');
approxEq(sa.optimalX2, 2, 0.02, 'Steepest ascent x2*');
approxEq(sa.optimalZ, 17, 0.02, 'Steepest ascent f*');

const sd = solveSteepestDescent({ a: 1, b: 2, c: 0, d: -6, e: -8, k: 10, x1Init: 0, x2Init: 0, isMax: false, tolerance: 1e-3, maxIterations: 30 });
assert.ok(!sd.error, `Steepest descent error: ${sd.error}`);
approxEq(sd.optimalX1, 3, 0.02, 'Steepest descent x1*');
approxEq(sd.optimalX2, 2, 0.02, 'Steepest descent x2*');
approxEq(sd.optimalZ, -7, 0.02, 'Steepest descent f*');

const sdUnbounded = solveSteepestDescent({ a: 1, b: 1, c: 0, d: 2, e: 2, k: 0, x1Init: 0, x2Init: 0, isMax: true });
assert.ok(sdUnbounded.error && sdUnbounded.error.includes('Unbounded'), 'Steepest unbounded guard failed');

// 9. Lagrange Multipliers & KKT
const lag = solveLagrangeQuadratic({ a: 1, b: 1, c: 0, d: 0, e: 0, k: 0, p: 1, q: 1, r: 10, isMax: false });
assert.ok(!lag.error, `Lagrange error: ${lag.error}`);
assert.equal(lag.optimalX1, '5');
assert.equal(lag.optimalX2, '5');
assert.equal(lag.optimalZ, '50');
const lagStep = lag.steps.find((s) => s.type === 'LAGRANGE_KKT');
assert.ok(lagStep?.eq1 && lagStep?.eq2 && lagStep?.eq3, 'Lagrange partial derivative equations missing');

const kkt = solveParabolic2DKKT({
  a: -1,
  b: -1,
  c: 0,
  d: 6,
  e: 8,
  k: 0,
  isMax: true,
  nonNegative: true,
  constraints: [{ coefficients: [1, 1], relation: '<=', rhs: 5 }],
});
assert.ok(!kkt.error, `KKT error: ${kkt.error}`);
approxEq(kkt.optimalX1, 2, 1e-4, 'KKT x1*');
approxEq(kkt.optimalX2, 3, 1e-4, 'KKT x2*');
approxEq(kkt.optimalZ, 23, 1e-4, 'KKT f*');
const kktStep = kkt.steps.find((s) => s.type === 'KKT_ENUMERATION');
assert.ok(kktStep?.slacknessSummary, 'KKT slackness summary missing');

// 10. Formula bank validation + zero forbidden raw LaTeX backslashes
const FORBIDDEN_LATEX_RE = /\\(?:cdot|lambda|nabla|partial|leq|geq|alpha|beta|sum|to|infty|times|pm|approx|phi|varepsilon)\b/;
for (const entry of FORMULA_BANK) {
  const check = validateMathSyntax(entry.formula);
  assert.ok(check.ok, `Formula ${entry.id} failed validateMathSyntax: ${check.errors.join('; ')}`);
  assert.ok(
    !FORBIDDEN_LATEX_RE.test(entry.formula),
    `Formula ${entry.id} contains forbidden raw LaTeX backslash: ${entry.formula}`
  );
}

// 11. Flashcard presence for NLP & STAT additions
const deckIds = new Set(deck.map((c) => c.id));
const requiredCards = [
  'formula-nlp-kkt-lagrange',
  'formula-nlp-golden-section',
  'formula-nlp-newton-1d',
  'formula-nlp-hessian-test',
  'formula-nlp-steepest-ascent',
  'formula-nlp-bordered-hessian',
  'concept-nlp-golden-section',
  'concept-nlp-newton-opt',
  'concept-nlp-hessian-saddle',
  'concept-nlp-steepest-descent',
  'concept-nlp-kkt-slackness',
  'formula-stat-combinatorics-npr-ncr',
  'formula-stat-bayes-theorem',
  'formula-stat-conditional-independence',
  'formula-stat-hypergeometric-moments',
  'formula-stat-linear-interpolation',
  'concept-stat-perm-vs-comb',
  'concept-stat-bayes-updating',
  'concept-stat-hypergeometric-vs-binomial',
  'concept-stat-poisson-exponential-duality',
  'concept-stat-linear-interpolation',
];
for (const id of requiredCards) {
  assert.ok(deckIds.has(id), `Missing flashcard: ${id}`);
}

// 12. All 7 NLP random problem generators solve cleanly
const solversByMethod = {
  GOLDEN_SECTION: solveGoldenSection,
  NEWTON_1D: solveNewton1D,
  PARABOLIC_1D: solveParabolic1D,
  UNCONSTRAINED_HESSIAN: solveUnconstrained2D,
  STEEPEST_DESCENT: solveSteepestDescent,
  LAGRANGE: solveLagrangeQuadratic,
  PARABOLIC_2D_KKT: solveParabolic2DKKT,
};
for (const [m, fn] of Object.entries(solversByMethod)) {
  const model = generateRandomNLPProblem(m);
  const res = fn(model);
  assert.ok(!res.error, `Random ${m} failed: ${res.error}`);
}

// 13. Daily OR2_NL challenge across 10 consecutive dates returns finite correctValue
const parseExactOrNum = (raw) => {
  const s = String(raw ?? '').trim();
  if (s.includes('/')) {
    const [n, d] = s.split('/').map(Number);
    return Number.isFinite(n) && Number.isFinite(d) && d !== 0 ? n / d : NaN;
  }
  return Number(s);
};
for (let d = 1; d <= 10; d++) {
  const dateStr = `2027-01-${String(d).padStart(2, '0')}`;
  const ch = getDailyOR2NLModel(dateStr);
  assert.ok(ch && ch.solverCode === 'NLP', `Invalid daily challenge on ${dateStr}`);
  const numVal = parseExactOrNum(ch.correctValue);
  assert.ok(Number.isFinite(numVal), `Non-finite daily challenge correctValue on ${dateStr}: ${ch.correctValue}`);
}

// 14. Combinatorics & Fundamental Counting
const perm = combinatoricsCalc({ rule: 'PERMUTATION', n: 10, r: 3 });
assert.equal(perm.result, 720, '10P3 must equal 720');
const comb = combinatoricsCalc({ rule: 'COMBINATION', n: 10, r: 3 });
assert.equal(comb.result, 120, '10C3 must equal 120');
const fcp = combinatoricsCalc({ rule: 'FUNDAMENTAL_COUNTING', stages: [4, 3, 2] });
assert.equal(fcp.result, 24, '4×3×2 must equal 24');
assert.throws(() => combinatoricsCalc({ rule: 'COMBINATION', n: 3, r: 5 }), /0 ≤ r ≤ n/);

// 15. Conditional Probability & Bayes' Theorem
const cond = bayesTheoremCalc({ subMode: 'CONDITIONAL', pA: 0.2, pB: 0.5, pAandB: 0.1 });
approxEq(cond.pAGivenB, 0.2, 1e-6, 'P(A|B)');
assert.equal(cond.isIndependent, true, 'Independent events check');

const bayes = bayesTheoremCalc({
  subMode: 'BAYES_TABLE',
  hypotheses: [
    { name: 'Supplier A', prior: 0.5, likelihood: 0.02 },
    { name: 'Supplier B', prior: 0.3, likelihood: 0.04 },
    { name: 'Supplier C', prior: 0.2, likelihood: 0.05 },
  ],
});
approxEq(bayes.totalProb, 0.032, 1e-6, 'Bayes total P(B)');
approxEq(bayes.rows[1].posterior, 0.375, 1e-6, 'Bayes P(B|D)');
assert.equal(bayes.mostLikely.name, 'Supplier B');
assert.throws(() => bayesTheoremCalc({ subMode: 'BAYES_TABLE', hypotheses: [{ name: 'A', prior: 0.5, likelihood: 0.1 }, { name: 'B', prior: 0.2, likelihood: 0.1 }] }), /sum to 1/);

// 16. Core 5 Distributions + Interval Probability
const distChecks = [
  probabilityDistribution({ distribution: 'binomial', trials: 10, probability: 0.4, x: 3, x2: 5 }),
  probabilityDistribution({ distribution: 'poisson', rate: 3, x: 2, x2: 4 }),
  probabilityDistribution({ distribution: 'hypergeometric', popSize: 20, popSuccess: 5, trials: 4, x: 1, x2: 2 }),
  probabilityDistribution({ distribution: 'normal', mean: 100, sd: 15, x: 85, x2: 115 }),
  probabilityDistribution({ distribution: 'exponential', rate: 0.5, x: 1, x2: 3 }),
];
for (const dRes of distChecks) {
  assert.ok(Number.isFinite(dRes.cdf) && dRes.cdf >= 0 && dRes.cdf <= 1, `${dRes.distribution} CDF out of [0,1]`);
  assert.ok(Number.isFinite(dRes.intervalProb) && dRes.intervalProb >= 0 && dRes.intervalProb <= 1, `${dRes.distribution} intervalProb out of [0,1]`);
  assert.ok(Number.isFinite(dRes.mean) && Number.isFinite(dRes.variance), `${dRes.distribution} moments non-finite`);
}
approxEq(distChecks[3].intervalProb, 0.682689, 1e-4, 'Normal ±1σ interval');
approxEq(distChecks[2].mean, 1, 1e-6, 'Hypergeometric E[X]');

// 17. Linear Interpolation Helper
const li = linearInterpolate(10, 2.228, 12, 2.179, 11);
assert.ok(!li.error, `linearInterpolate error: ${li.error}`);
approxEq(li.y, 2.2035, 1e-6, 'linearInterpolate midpoint');
assert.equal(li.isExtrapolation, false);
const liExt = linearInterpolate(10, 2.228, 12, 2.179, 14);
assert.equal(liExt.isExtrapolation, true, 'Extrapolation flag failed');
assert.ok(linearInterpolate(5, 1, 5, 2, 5).error, 'Zero-width interval guard failed');

assert.ok(combinatoricsCalc(generateRandomStatProblem('COMBINATORICS')).resultString, 'Random COMBINATORICS failed');
assert.ok(bayesTheoremCalc(generateRandomStatProblem('BAYES')).totalProb > 0, 'Random BAYES failed');

console.log('verify_v8.mjs: ALL v8.0.0 VERSION, INVENTORY, ICON, NLP, STAT, INTERPOLATION, FORMULA & FLASHCARD ASSERTIONS PASSED');
