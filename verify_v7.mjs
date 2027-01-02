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
import { validateMathSyntax } from './src/utils/mathFormulaParser.js';
import { buildFlashcardDeck } from './src/services/flashcardEngine.js';
import { generateRandomNLPProblem } from './src/services/or2ProblemGenerators.js';
import { getDailyOR2NLModel } from './src/services/or2DailyChallengesService.js';

const approxEq = (actual, expected, tol = 1e-3, msg = '') => {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= tol,
    `${msg} expected ~${expected}, got ${actual}`
  );
};

// 1. Package version remains 7.0.0
const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
assert.equal(pkg.version, '7.0.0', 'package.json version must stay 7.0.0');

// 2. Golden Section Search
const gs = solveGoldenSection({ coeffs: [0, -1, 6, 2], lowerBound: 0, upperBound: 5, isMax: true, tolerance: 0.01 });
assert.ok(!gs.error, `Golden section error: ${gs.error}`);
approxEq(gs.optimalX, 3, 0.02, 'Golden section x*');
approxEq(gs.optimalZ, 11, 0.02, 'Golden section f*');
assert.ok(gs.iterations.every((it) => typeof it.decision === 'string' && it.decision.length > 0), 'Golden section decision strings missing');

// 3. Newton's Method (1D Optimization)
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

// 4. 1D Parabolic Vertex
const p1d = solveParabolic1D({ a: -1, b: 6, c: 2, isMax: true, lowerBound: '0', upperBound: '5' });
assert.ok(!p1d.error, `Parabolic 1D error: ${p1d.error}`);
approxEq(p1d.optimalXNumeric, 3, 1e-5, 'Parabolic 1D x*');
approxEq(p1d.optimalZNumeric, 11, 1e-5, 'Parabolic 1D f*');

// 5. Unconstrained 2D Hessian (Min, Max, Saddle, Singular)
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

// 6. Steepest Ascent / Descent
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

// 7. Lagrange Multipliers & KKT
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

// 8. Formula bank validation + zero forbidden raw LaTeX backslashes
const FORBIDDEN_LATEX_RE = /\\(?:cdot|lambda|nabla|partial|leq|geq|alpha|beta|sum|to|infty|times|pm|approx|phi|varepsilon)\b/;
for (const entry of FORMULA_BANK) {
  const check = validateMathSyntax(entry.formula);
  assert.ok(check.ok, `Formula ${entry.id} failed validateMathSyntax: ${check.errors.join('; ')}`);
  assert.ok(
    !FORBIDDEN_LATEX_RE.test(entry.formula),
    `Formula ${entry.id} contains forbidden raw LaTeX backslash: ${entry.formula}`
  );
}

// 9. Flashcard deck includes all 6 NLP formula cards and 5 NLP concept cards
const deck = buildFlashcardDeck();
const expectedFormulaIds = [
  'formula-nlp-kkt-lagrange',
  'formula-nlp-golden-section',
  'formula-nlp-newton-1d',
  'formula-nlp-hessian-test',
  'formula-nlp-steepest-ascent',
  'formula-nlp-bordered-hessian',
];
const expectedConceptIds = [
  'concept-nlp-golden-section',
  'concept-nlp-newton-opt',
  'concept-nlp-hessian-saddle',
  'concept-nlp-steepest-descent',
  'concept-nlp-kkt-slackness',
];
const deckIds = new Set(deck.map((c) => c.id));
for (const id of [...expectedFormulaIds, ...expectedConceptIds]) {
  assert.ok(deckIds.has(id), `Missing flashcard: ${id}`);
}

// 10. All 7 random problem generators solve cleanly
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

// 11. Daily OR2_NL challenge across 10 consecutive dates returns finite correctValue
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

console.log('verify_v7.mjs: ALL NLP, FORMULA, FLASHCARD, GENERATOR & DAILY CHALLENGE ASSERTIONS PASSED');
