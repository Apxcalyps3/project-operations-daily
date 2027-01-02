/**
 * quizGeneratorService.js
 * Generates randomized, mathematically verified quizzes across all 24 OR I, OR II, and OM topics
 * and all 5 test types (MULTIPLE_CHOICE, PROBLEM_SOLVING, IDENTIFICATION, TRUE_FALSE, MIXED).
 */

import {
  generateRandomLPProblem,
  generateRandomIPProblem,
  generateRandomSensitivityProblem,
  generateRandomTransportationProblem,
  generateRandomAssignmentProblem,
  generateRandomShortestRouteProblem,
  generateRandomNetworkFlowProblem,
  generateRandomProjectSchedulingProblem,
} from '../problemGenerators.js';
import { solveBigM } from '../bigMEngine.js';
import { solveBranchAndBound } from '../branchAndBoundEngine.js';
import {
  solveTransportation,
  solveAssignment,
  solveShortestPath,
  solveNetworkFlow,
  solveScheduling,
} from '../specialSolversEngine.js';

import {
  generateRandomDPProblem,
  generateRandomQueueingProblem,
  generateRandomMarkovProblem,
  generateRandomInventoryProblem,
  generateRandomDecisionProblem,
  generateRandomGameTheoryProblem,
  generateRandomGoalProgrammingProblem,
  generateRandomNLPProblem,
} from '../or2ProblemGenerators.js';
import { solveStagecoachDP } from '../or2/dynamicProgrammingEngine.js';
import { solveQueueing } from '../or2/queueingEngine.js';
import { solveMarkovSteadyState } from '../or2/markovChainEngine.js';
import { solveEOQ } from '../or2/inventoryEngine.js';
import { solveDecisionAnalysis } from '../or2/decisionAnalysisEngine.js';
import { solveGameTheory } from '../or2/gameTheoryEngine.js';
import { solveGoalProgramming } from '../or2/goalProgrammingEngine.js';
import {
  solveParabolic2DKKT,
  solveLagrangeQuadratic,
  solveUnconstrained2D,
  solveNewton1D,
  solveGoldenSection,
} from '../or2/nonlinearProgrammingEngine.js';
import { generateRandomAhpProblem, solveAhp, formatReciprocalDisplay } from '../or2/ahpEngine.js';
import {
  descriptiveStats,
  combinatoricsCalc,
  bayesTheoremCalc,
  probabilityDistribution,
  hypothesisTest,
  correlationRegression,
  distributionFitting,
} from '../or2/statisticalAnalysisEngine.js';

import {
  generateRandomSchedulingTheoryProblem,
  generateRandomFacilityLocationProblem,
  generateRandomFacilityLayoutProblem,
  generateRandomForecastingProblem,
  generateRandomCostBenefitProblem,
  generateRandomLeanQualityProblem,
} from '../omProblemGenerators.js';
import { solveSingleMachine } from '../om/schedulingTheoryEngine.js';
import { solveCenterOfGravity } from '../om/facilityLocationEngine.js';
import { solvePairwiseExchange } from '../om/facilityLayoutEngine.js';
import { solveTimeSeriesForecast } from '../om/forecastingEngine.js';
import { solveSingleProjectCBA } from '../om/costBenefitEngine.js';
import { runEngineeringEconomy, generateRandomEEProblem } from '../om/engineeringEconomyEngine.js';
import { solveOEETEEP } from '../om/leanQualityEngine.js';
import { runReliabilitySampling } from '../om/reliabilitySamplingEngine.js';
import { generateRandomSixSigmaProblem, solveHypothesisAnova } from '../om/sixSigmaEngine.js';
import {
  generateRandomPhysicalErgoProblem,
  generateRandomCognitiveErgoProblem,
  generateRandomMotionStudyProblem,
  generateRandomTimeStudyProblem,
  generateRandomBoshEnvProblem,
  generateRandomAnthropometryProblem,
  generateRandomNasaTlxProblem,
  generateRandomManMachineProblem,
  generateRandomWestinghouseProblem,
} from '../ergoProblemGenerators.js';
import { solveNioshLifting, solveMetabolicRest, solveAnthropometry } from '../ergo/physicalErgoEngine.js';
import { solveFittsLaw, solveHickHyman, solveNasaTlx, solveTherp } from '../ergo/cognitiveErgoEngine.js';
import { solvePMTS, solveTwoHandBalance, solveManMachine } from '../ergo/motionStudyEngine.js';
import { solveStandardTime, solveLearningCurve, solveWestinghouseRating } from '../ergo/timeStudyEngine.js';
import { solveNoiseExposure, solveHeatStressWBGT, solveIlluminationLumen, solveVibrationExposure, solveBoshSafetyMetrics } from '../ergo/boshEnvEngine.js';

import { QUIZ_TOPIC_MAP, buildVisualPayload } from './quizTopicsRegistry.js';
import {
  IDENTIFICATION_BANK,
  CONCEPTUAL_TF_BANK,
  CONCEPTUAL_MCQ_BANK,
} from './quizConceptualBank.js';
import { parseNumericAnswer } from './quizGradingService.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const SUB_DIGIT_MAP = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
};
const SUP_DIGIT_MAP = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '-': '⁻', '+': '⁺',
};
const SUB_LETTER_MAP = {
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ',
  n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
};

function toSubDigits(s) {
  return String(s).replace(/\d/g, (d) => SUB_DIGIT_MAP[d] || d);
}

function toSupChars(s) {
  return String(s).replace(/[0-9+-]/g, (ch) => SUP_DIGIT_MAP[ch] || ch);
}

export function sanitizeMathUnicode(input) {
  if (input === null || input === undefined) return '';
  let s = String(input);
  if (!s.includes('_') && !s.includes('^')) return s;

  const namedSubs = [
    ['MS_between', 'MS(between)'],
    ['MS_within', 'MS(within)'],
    ['SS_{B}', 'SS(B)'],
    ['SS_{W}', 'SS(W)'],
    ['SS_B', 'SS(B)'],
    ['SS_W', 'SS(W)'],
    ['F_{crit}', 'F(crit)'],
    ['F_crit', 'F(crit)'],
    ['λ_max', 'λₘₐₓ'],
    ['L_max', 'Lₘₐₓ'],
    ['T_max', 'Tₘₐₓ'],
    ['C_max', 'Cₘₐₓ'],
    ['λ_eff', 'λ(eff)'],
    ['C_crash', 'C(crash)'],
    ['C_normal', 'C(normal)'],
    ['T_normal', 'T(normal)'],
    ['T_crash', 'T(crash)'],
    ['C_pk', 'Cₚₖ'],
    ['L_q', 'Lq'],
    ['W_q', 'Wq'],
    ['t_e', 'tₑ'],
    ['X_{t+1}', 'Xₜ₊₁'],
    ['F_{t+1}', 'Fₜ₊₁'],
    ['X_{t-1}', 'Xₜ₋₁'],
    ['σ_L', 'σ(L)'],
    ['N_ws', 'N(ws)'],
    ['Effect_{A}', 'Effect(A)'],
    ['Regret_ij', 'Regretᵢⱼ'],
    ['Best_j', 'Bestⱼ'],
    ['Payoff_ij', 'Payoffᵢⱼ'],
  ];
  for (const [raw, clean] of namedSubs) {
    s = s.split(raw).join(clean);
  }

  // Handle braced subscripts like x_{ij} or Z_{1}
  s = s.replace(/_\{([^}]+)\}/g, (_, inner) => {
    if (/^\d+$/.test(inner)) return toSubDigits(inner);
    if (/^[a-z]+$/.test(inner) && inner.length <= 2) {
      return inner.split('').map((c) => SUB_LETTER_MAP[c] || c).join('');
    }
    return `(${inner})`;
  });

  // Handle numeric subscripts like f_3, P_1, Z_2
  s = s.replace(/_(\d+)/g, (_, d) => toSubDigits(d));

  // Handle short letter subscripts like p_ij, x_i, d_j, a_i, b_i
  s = s.replace(/_([a-z]{1,2})\b/g, (_, letters) =>
    letters.split('').map((c) => SUB_LETTER_MAP[c] || c).join('')
  );

  // Handle uppercase short subscripts like Q_A
  s = s.replace(/_([A-Z]{1,3})\b/g, (_, g) => `(${g})`);

  // Handle superscripts like ^2, ^3, ^-1, ^*
  s = s.replace(/\^\(([^)]+)\)/g, (_, inner) => `(${inner})`);
  s = s.replace(/\^\{([^}]+)\}/g, (_, inner) => (/^[0-9+-]+$/.test(inner) ? toSupChars(inner) : `(${inner})`));
  s = s.replace(/\^(-?\d+)/g, (_, d) => toSupChars(d));
  s = s.replace(/\^\*/g, '*');

  // Final safety: replace remaining underscores with spaces and drop stray carets
  s = s.replace(/_/g, ' ').replace(/\^/g, '');
  return s;
}

function articleForPct(pct) {
  const n = Math.abs(Math.round(Number(pct) || 0));
  return [8, 11, 18].includes(n) || (n >= 80 && n <= 89) ? 'an' : 'a';
}

function fmtNum(val, decimals = 2) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 'N/A';
  if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
  return Number(n.toFixed(decimals)).toString();
}

function flattenSteps(rawSteps, fallback = []) {
  if (!Array.isArray(rawSteps)) return fallback.map(sanitizeMathUnicode);
  const out = [];
  for (const s of rawSteps) {
    if (typeof s === 'string' && s.trim()) {
      out.push(sanitizeMathUnicode(s.trim()));
    } else if (s && typeof s === 'object') {
      const title = s.title || s.label || s.step || s.stage || '';
      const detail = s.description || s.formula || s.detail || s.explanation || s.summary || '';
      const line = [title, detail].filter(Boolean).join(': ');
      if (line.trim()) out.push(sanitizeMathUnicode(line.trim()));
    }
    if (out.length >= 12) break;
  }
  return out.length > 0 ? out : fallback.map(sanitizeMathUnicode);
}

function formatLPText(model) {
  const objTerms = (model.objective || [])
    .map((c, i) => `${c}x${toSubDigits(i + 1)}`)
    .join(' + ');
  const dir = model.isMax ? 'Maximize' : 'Minimize';
  const cons = (model.constraints || [])
    .map((c) => {
      const lhs = (c.coefficients || [])
        .map((a, i) => `${a}x${toSubDigits(i + 1)}`)
        .join(' + ');
      const rel = c.relation === '<=' ? '≤' : c.relation === '>=' ? '≥' : c.relation;
      return `  ${lhs} ${rel} ${c.rhs}`;
    })
    .join('\n');
  return `${dir} Z = ${objTerms}\nSubject to:\n${cons}\n  xⱼ ≥ 0`;
}

function formatMatrixText(matrix, rowPrefix = 'R') {
  return (matrix || [])
    .map((row, i) => `  ${rowPrefix}${i + 1}: [${row.map((v) => String(v)).join(', ')}]`)
    .join('\n');
}

/**
 * Generates a single verified computational problem + answer + solution + solver/visual payloads.
 */
function buildComputationalProblem(topicId) {
  switch (topicId) {
    case 'LP': {
      const model = generateRandomLPProblem();
      const res = solveBigM(model);
      const val = Number(res?.optimalZNumeric);
      if (!Number.isFinite(val)) return null;
      return {
        model,
        questionLabel: 'Optimal Objective Value Z*',
        prompt: `Solve the following Linear Programming problem for the optimal objective value Z*:\n\n${formatLPText(model)}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Formulated as a ${model.isMax ? 'maximization' : 'minimization'} LP using the ${res.method || 'Big M'} method.`,
          `Optimal decision vector: ${Object.entries(res.variables || {}).map(([k, v]) => `${k}=${v}`).join(', ') || 'computed in solver'}.`,
          `Optimal objective value Z* = ${fmtNum(val, 4)}.`,
        ]),
      };
    }

    case 'IP': {
      const model = generateRandomIPProblem();
      const res = solveBranchAndBound(model);
      const val = Number(res?.optimalZNumeric);
      if (!Number.isFinite(val)) return null;
      return {
        model,
        questionLabel: 'Optimal Integer Objective Value Z*',
        prompt: `Solve the following Integer Programming problem (all decision variables must be non-negative integers). What is the optimal integer value Z*?\n\n${formatLPText(model)}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Solved LP relaxation: Zₗₚ = ${fmtNum(res.continuousZ, 3)}.`,
          `Applied Branch & Bound to enforce integrality.`,
          `Optimal integer objective value Z* = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'SA': {
      const model = generateRandomSensitivityProblem();
      const res = solveBigM(model);
      const val = Number(res?.optimalZNumeric);
      if (!Number.isFinite(val)) return null;
      return {
        model,
        questionLabel: 'Base Optimal Objective Value Z*',
        prompt: `For the following LP sensitivity analysis model, find the base optimal objective value Z*:\n\n${formatLPText(model)}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Solved the base LP model to optimality using ${res.method || 'Big M'}.`,
          `Base optimal objective value Z* = ${fmtNum(val, 4)}.`,
          `Open in Solver to inspect shadow prices, reduced costs, and allowable ranges.`,
        ]),
      };
    }

    case 'TP': {
      const model = generateRandomTransportationProblem();
      const res = solveTransportation(model);
      const val = Number(res?.totalCost);
      if (!Number.isFinite(val)) return null;
      return {
        model,
        questionLabel: 'Optimal Transportation Cost',
        prompt: `Find the optimal total transportation cost for the following cost matrix:\n\nCosts:\n${formatMatrixText(model.costMatrix, 'S', 'D')}\nSupply: [${(model.supply || []).join(', ')}]\nDemand: [${(model.demand || []).join(', ')}]`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          model.dummyAdded ? 'Balanced supply and demand by adding a dummy source/destination.' : 'Model is balanced (total supply = total demand).',
          `Found optimal shipping plan across ${res.allocations?.length || 0} active routes.`,
          `Minimum total transportation cost = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'AS': {
      const model = generateRandomAssignmentProblem();
      const res = solveAssignment(model);
      const val = Number(res?.totalCost);
      if (!Number.isFinite(val)) return null;
      return {
        model,
        questionLabel: model.isMax ? 'Optimal Assignment Profit' : 'Minimum Assignment Cost',
        prompt: `Solve this Assignment Problem (${model.isMax ? 'Maximize' : 'Minimize'}) using the Hungarian Method. What is the optimal total value?\n\nMatrix:\n${formatMatrixText(model.costMatrix, 'A', 'T')}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          'Applied row and column reductions per the Hungarian Method.',
          `Optimal assignments: ${(res.assignments || []).map((a) => `R${a.row + 1}→C${a.col + 1} (${a.cost})`).join(', ')}.`,
          `Optimal total value = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'SR': {
      const model = generateRandomShortestRouteProblem();
      const res = solveShortestPath(model);
      const val = Number(res?.totalDistance);
      if (!res?.isReachable || !Number.isFinite(val)) return null;
      const edgesText = (model.edges || []).map((e) => `  ${e.from} → ${e.to} (dist ${e.weight ?? e.cost ?? e.distance})`).join('\n');
      return {
        model,
        questionLabel: 'Shortest Path Distance',
        prompt: `Find the shortest route distance from node ${res.source} to node ${res.target}:\n\nEdges:\n${edgesText}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Applied Dijkstra's algorithm starting at node ${res.source}.`,
          `Optimal shortest path: ${(res.path || []).join(' → ')}.`,
          `Total shortest distance = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'NF': {
      const model = generateRandomNetworkFlowProblem();
      const res = solveNetworkFlow(model);
      const val = Number(res?.maxFlow);
      if (!Number.isFinite(val) || val <= 0) return null;
      const edgesText = (model.edges || []).map((e) => `  ${e.from} → ${e.to} (cap ${e.capacity ?? e.weight})`).join('\n');
      return {
        model,
        questionLabel: 'Maximum Flow',
        prompt: `Find the maximum flow from source ${res.source} to sink ${res.sink} in the directed network:\n\nEdges:\n${edgesText}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: [
          `Applied augmenting path iterations from ${res.source} to ${res.sink}.`,
          `Number of augmenting paths used: ${(res.augmentingPaths || []).length}.`,
          `Minimum s–t cut capacity = ${fmtNum(res.cutCapacity, 2)}.`,
          `By Max-Flow Min-Cut Theorem, Maximum Flow = ${fmtNum(val, 2)}.`,
        ],
      };
    }

    case 'PS': {
      const model = generateRandomProjectSchedulingProblem();
      const res = solveScheduling(model);
      const val = Number(res?.projectDuration);
      if (!Number.isFinite(val) || val <= 0) return null;
      const tasksText = (model.tasks || [])
        .map((t, idx) => {
          const name = t.task || t.id || `T${idx + 1}`;
          const rawPred = t.predecessors ?? t.predecessor ?? '';
          const pred = Array.isArray(rawPred)
            ? rawPred.join(', ')
            : String(rawPred).trim();
          const hasPert =
            t.optTime !== undefined &&
            t.likelyTime !== undefined &&
            t.pessTime !== undefined;
          const timeInfo = hasPert
            ? `a=${t.optTime}, m=${t.likelyTime}, b=${t.pessTime}`
            : `duration=${t.normalTime ?? t.duration ?? t.expected}`;
          return `  ${name}: ${timeInfo}, pred=${pred || '-'}`;
        })
        .join('\n');
      return {
        model,
        questionLabel: 'Minimum Project Duration',
        prompt: `Using CPM/PERT forward and backward passes (tₑ = (a + 4m + b) / 6 when 3-point times are given), calculate the minimum total project duration:\n\nActivities:\n${tasksText}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Computed ES, EF, LS, LF, and Total Slack for all activities.`,
          `Critical Path (zero slack): ${(res.criticalPath || []).join(' → ')}.`,
          `Minimum project duration = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'DP': {
      const model = generateRandomDPProblem('STAGECOACH');
      const res = solveStagecoachDP(model);
      const val = Number(res?.optimalValue);
      if (!Number.isFinite(val)) return null;
      const edgesText = (model.edges || []).map((e) => `  ${e.from} → ${e.to} (cost ${e.cost})`).join('\n');
      return {
        model,
        questionLabel: 'Optimal Stagecoach Cost',
        prompt: `Using Dynamic Programming (${model.direction} recursion), find the minimum total cost from A to F:\n\nEdges:\n${edgesText}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Evaluated Bellman recursion stage by stage (${model.direction}).`,
          `Optimal path: ${(res.primaryPath || []).join(' → ')}.`,
          `Minimum total cost = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'QT': {
      const queueModels = ['M/M/1', 'M/M/S', 'M/M/1/K', 'M/M/S/K', 'M/D/1', 'M/G/1', 'M/EK/1', 'G/G/C'];
      const modelKey = queueModels[Math.floor(Math.random() * queueModels.length)];
      const model = generateRandomQueueingProblem(modelKey);
      const res = solveQueueing(model);
      const val = Number(res?.Lq);
      if (!Number.isFinite(val)) return null;
      const extras = [];
      if (modelKey === 'M/M/S' || modelKey === 'M/M/S/K' || modelKey === 'G/G/C') extras.push(`servers = ${model.servers}`);
      if (modelKey === 'M/M/1/K' || modelKey === 'M/M/S/K') extras.push(`capacity K = ${model.capacity}`);
      if (modelKey === 'M/G/1') extras.push(`service std. dev. σ = ${model.serviceStdDev}`);
      if (modelKey === 'M/EK/1') extras.push(`Erlang shape k = ${model.erlangK}`);
      if (modelKey === 'G/G/C') extras.push(`Cₐ = ${model.cvArrival}, Cₛ = ${model.cvService}`);
      const extraText = extras.length ? `, ${extras.join(', ')}` : '';
      const formulaNote = {
        'M/M/1': 'For M/M/1: Lq = ρ² / (1 − ρ).',
        'M/M/S': 'For M/M/s: Lq = P0 · (λ/μ)ˢ · ρ / [s! · (1 − ρ)²].',
        'M/M/1/K': 'For M/M/1/K: Lq = Ls − (1 − P0) using effective arrival rate λ(eff) = λ(1 − P(K)).',
        'M/M/S/K': 'For M/M/s/K: compute truncated state probabilities up to K, then Lq = Σ(n−s)Pₙ for n > s.',
        'M/D/1': 'For M/D/1: Lq = ρ² / [2(1 − ρ)] (half of M/M/1).',
        'M/G/1': 'For M/G/1 (Pollaczek–Khinchine): Lq = (λ²σ² + ρ²) / [2(1 − ρ)].',
        'M/EK/1': 'For M/Eₖ/1: Lq = [(k + 1) / (2k)] · ρ² / (1 − ρ).',
        'G/G/C': 'For G/G/c (Allen–Cunneen / Kingman): Wq ≈ [(Cₐ² + Cₛ²)/2] · Wq(M/M/c), then Lq = λ · Wq.',
      }[modelKey] || 'Apply the model’s steady-state queue-length formula.';
      return {
        model,
        questionLabel: `Average Queue Length (Lq) · ${model.model}`,
        prompt: `Consider a ${model.model} queue with arrival rate λ = ${model.arrivalRate} customers/hr, service rate μ = ${model.serviceRate} customers/hr${extraText}. Find the average number of customers waiting in the queue (Lq).`,
        canonicalNumeric: val,
        unit: 'customers',
        decimals: 4,
        solutionSteps: [
          `Compute traffic intensity ρ = ${fmtNum(res.rho, 4)}.`,
          formulaNote,
          `Lq = ${fmtNum(val, 4)} customers.`,
          `Also note: Wq = ${fmtNum(res.Wq, 4)} hr${Number.isFinite(res.P0) ? `, P0 = ${fmtNum(res.P0, 4)}` : ''}.`,
        ],
      };
    }

    case 'STAT': {
      const sub = Math.floor(Math.random() * 10);
      if (sub === 7) {
        const isPerm = Math.random() < 0.5;
        const n = 7 + Math.floor(Math.random() * 5);
        const r = 2 + Math.floor(Math.random() * 2);
        const res = combinatoricsCalc({ rule: isPerm ? 'PERMUTATION' : 'COMBINATION', n, r });
        return {
          model: { mode: 'COMBINATORICS', input: { rule: isPerm ? 'PERMUTATION' : 'COMBINATION', n, r } },
          questionLabel: isPerm ? `Permutations ${n}P${r}` : `Combinations ${n}C${r}`,
          prompt: isPerm
            ? `In how many ordered ways can ${r} priority jobs be assigned to ${n} distinct workstation slots (${n}P${r})?`
            : `In how many unordered ways can a QA inspector select ${r} units from a production lot of ${n} units (${n}C${r})?`,
          canonicalNumeric: res.result,
          unit: 'ways',
          decimals: 0,
          solutionSteps: [
            isPerm ? `nPr = n! / (n − r)! = ${n}! / ${n - r}!` : `nCr = n! / [r!(n − r)!] = ${n}! / (${r}! · ${n - r}!)`,
            `Result = ${res.resultString} ways.`,
          ],
        };
      }
      if (sub === 8) {
        const p1 = 0.6;
        const p2 = 0.4;
        const d1 = 0.02 + Math.floor(Math.random() * 3) * 0.01;
        const d2 = 0.05 + Math.floor(Math.random() * 4) * 0.01;
        const hypotheses = [
          { name: 'Supplier A', prior: p1, likelihood: d1 },
          { name: 'Supplier B', prior: p2, likelihood: d2 },
        ];
        const res = bayesTheoremCalc({ subMode: 'BAYES_TABLE', hypotheses });
        const postB = res.rows[1].posterior;
        return {
          model: { mode: 'BAYES', input: { subMode: 'BAYES_TABLE', hypotheses } },
          questionLabel: 'Posterior P(Supplier B | Defective)',
          prompt: `Supplier A supplies ${p1 * 100}% of lots (${(d1 * 100).toFixed(0)}% defective) and Supplier B supplies ${p2 * 100}% (${(d2 * 100).toFixed(0)}% defective). A sampled unit is defective. Find the posterior probability P(Supplier B | Defective).`,
          canonicalNumeric: postB,
          unit: '',
          decimals: 4,
          solutionSteps: [
            `Total P(Defective) = (${p1} × ${d1.toFixed(2)}) + (${p2} × ${d2.toFixed(2)}) = ${fmtNum(res.totalProb, 6)}.`,
            `P(B | D) = (${p2} × ${d2.toFixed(2)}) / ${fmtNum(res.totalProb, 6)} = ${fmtNum(postB, 4)}.`,
          ],
        };
      }
      if (sub === 9) {
        const N = 20;
        const K = 4 + Math.floor(Math.random() * 3);
        const n = 5;
        const k = 1 + Math.floor(Math.random() * 2);
        const r = probabilityDistribution({ distribution: 'hypergeometric', popSize: N, popSuccess: K, trials: n, x: k });
        return {
          model: { mode: 'DISTRIBUTION', input: { distribution: 'hypergeometric', popSize: N, popSuccess: K, trials: n, x: k } },
          questionLabel: `Hypergeometric PMF P(X = ${k})`,
          prompt: `A finite lot of N = ${N} units contains K = ${K} defectives. If n = ${n} units are sampled without replacement, compute P(X = ${k}) defectives.`,
          canonicalNumeric: r.pdf,
          unit: '',
          decimals: 4,
          solutionSteps: [
            `P(X = ${k}) = C(${K}, ${k}) · C(${N - K}, ${n - k}) / C(${N}, ${n}) = ${fmtNum(r.pdf, 4)}.`,
          ],
        };
      }
      if (sub === 0) {
        const data = Array.from({ length: 7 }, () => Math.floor(Math.random() * 20) + 10);
        const r = descriptiveStats(data);
        return {
          model: { mode: 'DESCRIPTIVE', input: { data, confidence: 0.95 } },
          questionLabel: 'Sample Mean (x̄)',
          prompt: `Compute the sample mean (x̄) for these observations: ${data.join(', ')}.`,
          canonicalNumeric: r.mean,
          unit: '',
          decimals: 4,
          solutionSteps: [`Sum = ${fmtNum(data.reduce((a, b) => a + b, 0), 2)}, n = ${data.length}.`, `x̄ = Σxᵢ / n = ${fmtNum(r.mean, 4)}.`],
        };
      }
      if (sub === 1) {
        const data = Array.from({ length: 6 }, () => Math.floor(Math.random() * 18) + 8);
        const r = descriptiveStats(data);
        return {
          model: { mode: 'DESCRIPTIVE', input: { data, confidence: 0.95 } },
          questionLabel: 'Sample Standard Deviation (s)',
          prompt: `Compute the sample standard deviation (s) for these observations: ${data.join(', ')}.`,
          canonicalNumeric: r.standardDeviation,
          unit: '',
          decimals: 4,
          solutionSteps: [`Mean x̄ = ${fmtNum(r.mean, 4)}.`, `s² = Σ(xᵢ − x̄)² / (n − 1) = ${fmtNum(r.sampleVariance, 4)}.`, `s = √s² = ${fmtNum(r.standardDeviation, 4)}.`],
        };
      }
      if (sub === 2) {
        const n = 8 + Math.floor(Math.random() * 5);
        const k = 2 + Math.floor(Math.random() * 4);
        const p = 0.4;
        const r = probabilityDistribution({ distribution: 'binomial', trials: n, probability: p, x: k });
        return {
          model: { mode: 'DISTRIBUTION', input: { distribution: 'binomial', trials: n, probability: p, x: k } },
          questionLabel: `Binomial PMF P(X = ${k})`,
          prompt: `Let X ~ Binomial(n = ${n}, p = ${p}). Compute the exact probability P(X = ${k}).`,
          canonicalNumeric: r.pdf,
          unit: '',
          decimals: 4,
          solutionSteps: [`P(X = k) = C(n, k) · pᵏ · (1 − p)ⁿ⁻ᵏ.`, `P(X = ${k}) = ${fmtNum(r.pdf, 4)}.`],
        };
      }
      if (sub === 3) {
        const lam = 2 + Math.floor(Math.random() * 4);
        const k = 1 + Math.floor(Math.random() * 4);
        const r = probabilityDistribution({ distribution: 'poisson', rate: lam, x: k });
        return {
          model: { mode: 'DISTRIBUTION', input: { distribution: 'poisson', rate: lam, x: k } },
          questionLabel: `Poisson PMF P(X = ${k})`,
          prompt: `Let X ~ Poisson(λ = ${lam}). Compute the exact probability P(X = ${k}).`,
          canonicalNumeric: r.pdf,
          unit: '',
          decimals: 4,
          solutionSteps: [`P(X = k) = e^(−λ) · λᵏ / k!.`, `P(X = ${k}) = ${fmtNum(r.pdf, 4)}.`],
        };
      }
      if (sub === 4) {
        const xData = [2, 4, 6, 8, 10];
        const m = 1 + Math.floor(Math.random() * 3);
        const yData = xData.map((v) => v * m + Math.floor(Math.random() * 4));
        const r = correlationRegression(xData, yData);
        return {
          model: { mode: 'CORRELATION', input: { xData, yData, alpha: 0.05 } },
          questionLabel: 'Regression Slope (b₁)',
          prompt: `Find the OLS simple linear regression slope (b₁) for:\nX = [${xData.join(', ')}]\nY = [${yData.join(', ')}]`,
          canonicalNumeric: r.slope,
          unit: '',
          decimals: 4,
          solutionSteps: [`b₁ = Sxy / Sxx = ${fmtNum(r.slope, 4)}.`, `Intercept b₀ = ${fmtNum(r.intercept, 4)}, R² = ${fmtNum(r.rSquared, 4)}.`],
        };
      }
      if (sub === 5) {
        const data = Array.from({ length: 8 }, () => Math.floor(Math.random() * 14) + 15);
        const mu0 = 20;
        const r = hypothesisTest({ test: 'ONE_SAMPLE_T', data, mu0, alpha: 0.05 });
        return {
          model: { mode: 'HYPOTHESIS', input: { test: 'ONE_SAMPLE_T', data, mu0, alpha: 0.05 } },
          questionLabel: 'One-Sample t-Statistic',
          prompt: `Compute the one-sample t-statistic testing H₀: μ = ${mu0} for observations: ${data.join(', ')}.`,
          canonicalNumeric: r.statistic,
          unit: '',
          decimals: 4,
          solutionSteps: [`t = (x̄ − μ₀) / (s / √n) = ${fmtNum(r.statistic, 4)} (df = ${r.df}, p = ${fmtNum(r.pValue, 5)}).`],
        };
      }
      const data = Array.from({ length: 10 }, () => Math.floor(Math.random() * 20) + 10);
      const r = distributionFitting({ data, distribution: 'normal', bins: 4 });
      return {
        model: { mode: 'FITTING', input: { data, distribution: 'normal', bins: 4 } },
        questionLabel: 'Chi-Square GoF Statistic (χ²)',
        prompt: `Fit a Normal distribution to observations: ${data.join(', ')} using 4 equal-width bins. Compute the χ² goodness-of-fit statistic.`,
        canonicalNumeric: r.chiSquare,
        unit: '',
        decimals: 4,
        solutionSteps: [`MLE params: μ = ${fmtNum(r.parameters.mean, 4)}, σ = ${fmtNum(r.parameters.standardDeviation, 4)}.`, `χ² = Σ(Oᵢ − Eᵢ)² / Eᵢ = ${fmtNum(r.chiSquare, 4)} (df = ${r.degreesOfFreedom}).`],
      };
    }

    case 'MC': {
      const model = generateRandomMarkovProblem('STEADY_STATE');
      const res = solveMarkovSteadyState(model);
      const val = parseNumericAnswer(res?.steadyState?.[0]);
      if (!Number.isFinite(val)) return null;
      const matText = (model.matrix || []).map((r, i) => `  ${model.states[i]}: [${r.join(', ')}]`).join('\n');
      return {
        model,
        questionLabel: `Steady-State Probability π(${model.states[0]})`,
        prompt: `For the Markov chain below, find the steady-state probability π for state "${model.states[0]}":\n\nTransition Matrix P:\n${matText}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 4,
        solutionSteps: flattenSteps(res.steps, [
          `Solved balance equations πP = π together with normalization Σπ_i = 1.`,
          `Steady-state vector: [${(res.steadyState || []).join(', ')}].`,
          `π(${model.states[0]}) = ${res.steadyState[0]} ≈ ${fmtNum(val, 4)}.`,
        ]),
      };
    }

    case 'IC': {
      const model = generateRandomInventoryProblem('EOQ');
      const res = solveEOQ(model);
      const val = Number(res?.qStar);
      if (!Number.isFinite(val)) return null;
      const D = model.demand ?? model.annualDemand;
      const S = model.setupCost ?? model.orderingCost;
      const H = model.holdingCost;
      return {
        model,
        questionLabel: 'Optimal Order Quantity Q*',
        prompt: `Compute the Economic Order Quantity (EOQ, Q*) for an item with:\n  Annual Demand (D) = ${D}\n  Ordering / Setup Cost (S) = ${S}\n  Annual Holding Cost per unit (H) = ${H}`,
        canonicalNumeric: val,
        unit: 'units',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Formula: Q* = √(2DS / H).`,
          `Q* = √(2 × ${D} × ${S} / ${H}) = ${fmtNum(val, 2)} units.`,
          `Orders per year = ${fmtNum(res.ordersPerYear, 2)}; Total relevant cost = ${fmtNum(res.totalRelevantCost, 2)}.`,
        ]),
      };
    }

    case 'DA': {
      const model = generateRandomDecisionProblem('RISK');
      const res = solveDecisionAnalysis(model);
      const val = Number(res?.primaryMetricValue);
      if (!Number.isFinite(val)) return null;
      const states = model.states || model.stateLabels || [];
      const alts = model.alternatives || model.altLabels || [];
      const matText = (model.payoffMatrix || [])
        .map((r, i) => `  ${alts[i] || `Alt ${i + 1}`}: [${r.join(', ')}]`)
        .join('\n');
      return {
        model,
        questionLabel: 'Optimal EMV / Metric Value',
        prompt: `Evaluate the following Decision Analysis payoff table (${model.isCost ? 'Cost' : 'Profit'}). What is the optimal recommended metric value?\n\nStates: [${states.join(', ')}]\nProbabilities: [${(model.probabilities || []).join(', ')}]\nPayoffs:\n${matText}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Computed Expected Monetary Value (EMV) for each alternative using state probabilities.`,
          `Recommended alternative: ${res.primaryRecommendation || 'Best EMV option'}.`,
          `Optimal metric value = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'GT': {
      const model = generateRandomGameTheoryProblem();
      const res = solveGameTheory(model);
      const val = Number(res?.gameValueNumeric);
      if (!Number.isFinite(val)) return null;
      return {
        model,
        questionLabel: 'Value of the Game (v)',
        prompt: `Find the value of the game (v) for the following two-person zero-sum payoff matrix (Row Player payoffs):\n\n${formatMatrixText(model.payoffMatrix, 'R', 'C')}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 3,
        solutionSteps: flattenSteps(res.steps, [
          `Checked for pure-strategy saddle point (maximin vs. minimax).`,
          `Strategy type: ${res.strategyType}.`,
          `Value of the game v = ${fmtNum(val, 3)}.`,
        ]),
      };
    }

    case 'GP': {
      const model = generateRandomGoalProgrammingProblem();
      const res = solveGoalProgramming(model);
      const val = Number(res?.finalDeviationZ);
      if (!Number.isFinite(val)) return null;
      const formatLin = (coeffs) =>
        (coeffs || []).map((c, idx) => `${c}x${toSubDigits(idx + 1)}`).join(' + ');
      const sysLines = (model.systemConstraints || []).map((c) => {
        const rel = c.relation === '<=' ? '≤' : c.relation === '>=' ? '≥' : c.relation;
        return `  ${formatLin(c.coefficients)} ${rel} ${c.rhs}`;
      });
      const goalLines = (model.goals || []).map((g, i) => {
        const label = g.label || `G${i + 1}`;
        const tag =
          String(model.mode || '').toUpperCase() === 'PREEMPTIVE'
            ? `P${g.priority ?? i + 1}`
            : `w⁻=${g.weightMinus ?? 0}, w⁺=${g.weightPlus ?? 0}`;
        const dirText = g.direction === 'UNDER' ? 'avoid under (d⁻)' : g.direction === 'OVER' ? 'avoid over (d⁺)' : 'exact target (d⁻+d⁺)';
        return `  ${label} [${tag}]: ${formatLin(g.coefficients)} = ${g.target} (${dirText})`;
      });
      const sysBlock = sysLines.length > 0 ? `\nSystem Constraints:\n${sysLines.join('\n')}` : '';
      return {
        model,
        questionLabel: 'Total Achieved Weighted/Final Deviation',
        prompt: `Solve this ${model.mode || 'PREEMPTIVE'} Goal Programming model (xⱼ ≥ 0). What is the final unwanted deviation objective value?${sysBlock}\nGoals:\n${goalLines.join('\n')}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Evaluated goals in order: ${(model.goals || []).map((g, i) => g.label || `G${i + 1}`).join(', ')}.`,
          `Goals fully achieved: ${res.totalAchievedGoals ?? 0} / ${res.totalGoals ?? 0}.`,
          `Final deviation Z = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'NLP': {
      const variants = ['PARABOLIC_2D_KKT', 'LAGRANGE', 'UNCONSTRAINED_HESSIAN', 'NEWTON_1D', 'GOLDEN_SECTION'];
      const chosen = variants[Math.floor(Math.random() * variants.length)];

      if (chosen === 'LAGRANGE') {
        const model = generateRandomNLPProblem('LAGRANGE');
        const res = solveLagrangeQuadratic(model);
        const val = parseFloat(res?.optimalZ);
        if (!Number.isFinite(val)) return null;
        return {
          model,
          questionLabel: 'Optimal Constrained Value f*',
          prompt: `Use Lagrange Multipliers to ${model.isMax ? 'maximize' : 'minimize'} f(x₁, x₂) = ${model.a}x₁² + ${model.b}x₂² + (${model.d})x₁ + (${model.e})x₂ + (${model.k}) subject to ${model.p}x₁ + ${model.q}x₂ = ${model.r}. What is f*?`,
          canonicalNumeric: val,
          unit: '',
          decimals: 3,
          solutionSteps: flattenSteps(res.steps, [
            `Stationary point: (${res.optimalX1}, ${res.optimalX2}), λ* = ${res.lambda}.`,
            `Optimal objective value f* = ${fmtNum(val, 3)}.`,
          ]),
        };
      }

      if (chosen === 'UNCONSTRAINED_HESSIAN') {
        const model = generateRandomNLPProblem('UNCONSTRAINED_HESSIAN');
        const res = solveUnconstrained2D(model);
        const val = Number(res?.optimalZNumeric);
        if (!Number.isFinite(val)) return null;
        return {
          model,
          questionLabel: 'Stationary Point Value f(x₁*, x₂*)',
          prompt: `Find the unconstrained stationary point (∇f = 0) of f(x₁, x₂) = ${model.a}x₁² + ${model.b}x₂² + (${model.c})x₁x₂ + (${model.d})x₁ + (${model.e})x₂ + (${model.k}). What is f(x₁*, x₂*)?`,
          canonicalNumeric: val,
          unit: '',
          decimals: 3,
          solutionSteps: flattenSteps(res.steps, [
            `Hessian test: D₁ = ${res.d1}, det(H) = ${res.detH} → ${res.classification}.`,
            `Stationary value f(x₁*, x₂*) = ${fmtNum(val, 3)}.`,
          ]),
        };
      }

      if (chosen === 'NEWTON_1D') {
        const model = generateRandomNLPProblem('NEWTON_1D');
        const res = solveNewton1D(model);
        const val = Number(res?.optimalZ);
        if (!Number.isFinite(val)) return null;
        const [c4, c3, c2, c1, c0] = model.coeffs;
        return {
          model,
          questionLabel: "Optimal Objective Value f(x*)",
          prompt: `Apply Newton's Method for 1D optimization starting at x₀ = ${model.x0} to f(x) = ${c4}x⁴ + (${c3})x³ + (${c2})x² + (${c1})x + (${c0}). What is f(x*) at the converged stationary point?`,
          canonicalNumeric: val,
          unit: '',
          decimals: 3,
          solutionSteps: flattenSteps(res.steps, [
            `Converged to x* ≈ ${fmtNum(res.optimalX, 4)} in ${res.iterationCount} iteration(s).`,
            `${res.classification}; f(x*) ≈ ${fmtNum(val, 3)}.`,
          ]),
        };
      }

      if (chosen === 'GOLDEN_SECTION') {
        const model = generateRandomNLPProblem('GOLDEN_SECTION');
        const res = solveGoldenSection(model);
        const val = Number(res?.optimalZ);
        if (!Number.isFinite(val)) return null;
        const [c3, c2, c1, c0] = model.coeffs;
        return {
          model,
          questionLabel: 'Optimal Objective Value f(x*)',
          prompt: `Use Golden Section Search on [${model.lowerBound}, ${model.upperBound}] to ${model.isMax ? 'maximize' : 'minimize'} f(x) = ${c3}x³ + (${c2})x² + (${c1})x + (${c0}). What is f(x*)?`,
          canonicalNumeric: val,
          unit: '',
          decimals: 3,
          solutionSteps: flattenSteps(res.steps, [
            `Converged to x* ≈ ${fmtNum(res.optimalX, 4)} in ${res.iterationCount} iterations.`,
            `Optimal objective value f(x*) ≈ ${fmtNum(val, 3)}.`,
          ]),
        };
      }

      const model = generateRandomNLPProblem('PARABOLIC_2D_KKT');
      const res = solveParabolic2DKKT(model);
      const val = Number(res?.optimalZ);
      if (!Number.isFinite(val)) return null;
      const term = (coef, sym, first = false) => {
        const n = Number(coef);
        if (!Number.isFinite(n) || n === 0) return '';
        const abs = Math.abs(n);
        const sign = first ? (n < 0 ? '−' : '') : n < 0 ? ' − ' : ' + ';
        const mag = sym && abs === 1 ? '' : String(abs);
        return `${sign}${mag}${sym}`;
      };
      const rawTerms = [
        [model.a, 'x₁²'],
        [model.b, 'x₂²'],
        [model.c, 'x₁x₂'],
        [model.d, 'x₁'],
        [model.e, 'x₂'],
        [model.k, ''],
      ];
      let objExpr = '';
      for (const [coef, sym] of rawTerms) {
        const t = term(coef, sym, objExpr === '');
        if (t) objExpr += t;
      }
      const consText = (model.constraints || [])
        .map((c) => {
          const lhs = (c.coefficients || []).map((a, i) => `${a}x${toSubDigits(i + 1)}`).join(' + ');
          const rel = c.relation === '<=' ? '≤' : c.relation === '>=' ? '≥' : c.relation;
          return `  ${lhs} ${rel} ${c.rhs}`;
        })
        .join('\n');
      return {
        model,
        questionLabel: 'Optimal Objective Value f*',
        prompt: `Solve the 2D Quadratic Nonlinear Programming problem using KKT conditions. What is the optimal objective value f*?\n\n${model.isMax ? 'Maximize' : 'Minimize'} f(x₁, x₂) = ${objExpr || '0'}\nSubject to:\n${consText}${model.nonNegative ? '\n  x₁, x₂ ≥ 0' : ''}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 3,
        solutionSteps: flattenSteps(res.steps, [
          `Applied stationarity, primal feasibility, and complementary slackness (KKT conditions).`,
          `Optimal point: (x₁*, x₂*) = (${fmtNum(res.optimalX1, 3)}, ${fmtNum(res.optimalX2, 3)}).`,
          `Optimal objective value f* = ${fmtNum(val, 3)}.`,
        ]),
      };
    }

    case 'AHP': {
      const model = generateRandomAhpProblem('CRITERIA_ONLY');
      const res = solveAhp(model);
      const val = Number(res?.optimalScore);
      if (!Number.isFinite(val)) return null;
      const criteria = model.criteria || [];
      const mat = model.criteriaMatrix || [];
      const fullMatrixLines = criteria.map((rowName, i) => {
        const row = criteria.map((_, j) => {
          if (i === j) return '1';
          if (i < j) return String(mat[i]?.[j] ?? '1');
          return formatReciprocalDisplay(mat[j]?.[i] ?? '1');
        });
        return `  ${rowName}: [${row.join(', ')}]`;
      });
      return {
        model,
        questionLabel: 'Top Priority Weight',
        prompt: `Perform the Analytic Hierarchy Process (AHP) calculation for the criteria pairwise comparison matrix below. What is the highest criterion priority weight (between 0 and 1)?\n\nCriteria: ${criteria.join(', ')}\nPairwise Matrix:\n${fullMatrixLines.join('\n')}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 4,
        solutionSteps: flattenSteps(res.steps, [
          `Normalized each column of the pairwise comparison matrix and averaged rows to obtain priority weights.`,
          `Top ranked criterion: ${res.optimalLabel || 'Top criterion'}.`,
          `Priority Weight = ${fmtNum(val, 4)} (Consistent: ${res.allConsistent ? 'Yes' : 'No'}).`,
        ]),
      };
    }

    case 'ST': {
      const model = generateRandomSchedulingTheoryProblem('SINGLE_MACHINE');
      const res = solveSingleMachine({ jobs: model.singleJobs, rule: model.rule || 'SPT' });
      const val = Number(res?.meanFlowTime);
      if (!Number.isFinite(val)) return null;
      const jobsText = (model.singleJobs || [])
        .map((j) => `  ${j.job}: p=${j.processingTime}, d=${j.dueDate}, w=${j.weight}`)
        .join('\n');
      return {
        model,
        questionLabel: 'Mean Flow Time',
        prompt: `Apply the ${model.rule || 'SPT'} dispatching rule to the following single-machine jobs. Calculate the Mean Flow Time:\n\n${jobsText}`,
        canonicalNumeric: val,
        unit: 'time units',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Optimal sequence under ${res.rule}: ${(res.sequence || []).join(' → ')}.`,
          `Total flow time = ${fmtNum(res.totalFlowTime, 2)}.`,
          `Mean flow time = ${fmtNum(res.meanFlowTime, 2)}.`,
        ]),
      };
    }

    case 'FL': {
      const model = generateRandomFacilityLocationProblem('CENTER_OF_GRAVITY');
      const res = solveCenterOfGravity(model);
      const val = Number(res?.optimalX);
      if (!Number.isFinite(val)) return null;
      const ptsText = (model.points || [])
        .map((p) => `  ${p.name || p.label}: (x=${p.x}, y=${p.y}, w=${p.weight ?? p.volume})`)
        .join('\n');
      return {
        model,
        questionLabel: 'Optimal X* Coordinate',
        prompt: `Using the Center of Gravity method, compute the optimal X* coordinate for the facility:\n\n${ptsText}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Formula: X* = Σ(x_i · w_i) / Σw_i.`,
          `Optimal coordinates: (X*, Y*) = (${fmtNum(res.optimalX, 2)}, ${fmtNum(res.optimalY, 2)}).`,
          `X* = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'LY': {
      const model = generateRandomFacilityLayoutProblem('PAIRWISE_EXCHANGE');
      const res = solvePairwiseExchange(model);
      const val = Number(res?.finalCost);
      if (!Number.isFinite(val)) return null;
      const depts = model.departments || [];
      const matLines = (model.flowMatrix || []).map((row, i) => `  ${depts[i] || `D${i + 1}`}: [${row.join(', ')}]`);
      return {
        model,
        questionLabel: 'Optimized Layout Cost',
        prompt: `Apply pairwise exchange (rectilinear adjacent grid distance) to the ${model.rows}×${model.cols} Facility Layout below. Initial row-major order: [${depts.join(', ')}]. What is the final optimized material-handling cost?\n\nFlow Matrix:\n${matLines.join('\n')}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Initial layout cost = ${fmtNum(res.initialCost, 2)}.`,
          `Performed ${res.swapsCount ?? 0} improving pairwise swap(s).`,
          `Final optimized cost = ${fmtNum(val, 2)} (${fmtNum(res.reductionPct, 1)}% reduction).`,
        ]),
      };
    }

    case 'FC': {
      const model = generateRandomForecastingProblem('FORECASTING');
      const methodKey = String(model.forecastMethod || 'MOVING_AVERAGE').toUpperCase();
      const res = solveTimeSeriesForecast({
        method: methodKey,
        periods: model.tsPeriods,
        windowSize: model.windowSize,
        weights: model.weights,
        alpha: model.alpha,
        beta: model.beta,
        initialForecast: model.initialForecast,
        initialLevel: model.initialLevel,
        initialTrend: model.initialTrend,
        horizon: model.forecastHorizon,
        useSeasonality: model.useSeasonality,
        seasonLength: model.seasonLength,
        trackingThreshold: model.trackingThreshold,
      });
      const val = Number(res?.mae ?? res?.mad ?? res?.forecasts?.[0]?.forecast ?? res?.nextForecast);
      if (!Number.isFinite(val)) return null;
      const demands = (model.tsPeriods || []).map((p) => p.demand ?? p.actual ?? p.value).join(', ');
      const methodLabel =
        methodKey === 'MOVING_AVERAGE'
          ? `Simple Moving Average (n = ${model.windowSize})`
          : methodKey === 'WEIGHTED_MA'
            ? `Weighted Moving Average (weights [${(model.weights || []).join(', ')}])`
            : methodKey === 'SES'
              ? `Simple Exponential Smoothing (α = ${model.alpha}${model.initialForecast ? `, F₁ = ${model.initialForecast}` : ''})`
              : methodKey === 'HOLT'
                ? `Holt's Linear Trend (α = ${model.alpha}, β = ${model.beta})`
                : methodKey === 'LINEAR_REGRESSION'
                  ? 'Linear Trend Regression'
                  : methodKey.replace(/_/g, ' ');
      const metricName = res?.mae !== undefined || res?.mad !== undefined ? 'Mean Absolute Deviation (MAD/MAE)' : 'next period forecast';
      return {
        model,
        questionLabel: res?.mae !== undefined || res?.mad !== undefined ? 'MAD / MAE Error' : 'Next Forecast',
        prompt: `Given historical demands [${demands}] using ${methodLabel}, find the ${metricName}.`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Applied ${methodLabel}.`,
          `Computed value = ${fmtNum(val, 2)}.`,
        ]),
      };
    }

    case 'CB': {
      const model = generateRandomCostBenefitProblem('SINGLE_PROJECT');
      const res = solveSingleProjectCBA(model);
      const val = Number(res?.npv);
      if (!Number.isFinite(val)) return null;
      const flowBlock =
        model.cashFlowMode === 'UNIFORM'
          ? `\n  Annual Benefit: ${model.annualBenefit}\n  Annual Disbenefit: ${model.annualDisbenefit}\n  Annual O&M Cost: ${model.annualOMCost}`
          : `\n  Yearly Cash Flows (Benefit / Disbenefit / O&M):\n${(model.cashFlows || []).map((cf, i) => `    Year ${i + 1}: ${cf.benefit} / ${cf.disbenefit} / ${cf.omCost}`).join('\n')}`;
      return {
        model,
        questionLabel: 'Net Present Value (NPV)',
        prompt: `Evaluate the following project using Cost–Benefit Analysis at discount rate ${model.discountRatePct}% over ${model.horizon} years. What is the Net Present Value (NPV)?\n  Initial Investment: ${model.initialInvestment}\n  Salvage Value: ${model.salvageValue}${flowBlock}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Present Value of Benefits = ${fmtNum(res.pvBenefits, 2)}.`,
          `Present Value of Costs = ${fmtNum(res.netCostsPW, 2)}.`,
          `NPV = PV(B) − PV(C) = ${fmtNum(val, 2)}.`,
          `Conventional BCR = ${fmtNum(res.conventionalBCR, 3)} | Decision: ${res.decision || 'Evaluated'}.`,
        ]),
      };
    }

    case 'EE': {
      const sub = pickRandom(['TVM_FP', 'TVM_IEFF', 'DEP_SL', 'BREAKEVEN']);
      if (sub === 'TVM_FP') {
        const P = pickRandom([5000, 8000, 10000, 12000, 15000, 20000]);
        const ratePct = pickRandom([5, 6, 8, 10, 12]);
        const n = pickRandom([3, 4, 5, 6, 8, 10]);
        const i = ratePct / 100;
        const F = P * (1 + i) ** n;
        const model = generateRandomEEProblem('TVM');
        return {
          model: { ...model, principal: P, ratePct, n },
          questionLabel: 'Future Worth F',
          prompt: `An investment of $${P.toLocaleString()} earns ${ratePct}% effective annual interest compounded annually for ${n} years. What is its Future Worth (F)?`,
          canonicalNumeric: Number(F.toFixed(2)),
          unit: '',
          decimals: 2,
          solutionSteps: [
            `F = P(1 + i)^n = ${P} × (1 + ${i})^${n}`,
            `F = ${P} × ${((1 + i) ** n).toFixed(5)} = ${F.toFixed(2)}.`,
          ],
        };
      }
      if (sub === 'TVM_IEFF') {
        const rPct = pickRandom([6, 8, 10, 12, 16, 18]);
        const m = pickRandom([2, 4, 12]);
        const r = rPct / 100;
        const iEffPct = ((1 + r / m) ** m - 1) * 100;
        return {
          model: { mode: 'TVM', input: { principal: 10000, ratePct: rPct, n: 1, compoundingPerYear: m } },
          questionLabel: 'Effective Annual Rate (%)',
          prompt: `Find the effective annual interest rate (%) for a nominal rate of ${rPct}% per year compounded ${m === 2 ? 'semi-annually (m=2)' : m === 4 ? 'quarterly (m=4)' : 'monthly (m=12)'}.`,
          canonicalNumeric: Number(iEffPct.toFixed(3)),
          unit: '%',
          decimals: 3,
          solutionSteps: [
            `i_eff = (1 + r/m)^m − 1 = (1 + ${r}/${m})^${m} − 1`,
            `i_eff = ${(iEffPct / 100).toFixed(6)} = ${iEffPct.toFixed(3)}%.`,
          ],
        };
      }
      if (sub === 'DEP_SL') {
        const cost = pickRandom([50000, 80000, 100000, 120000, 150000]);
        const salvage = pickRandom([5000, 10000, 15000, 20000]);
        const life = pickRandom([5, 8, 10]);
        const dep = (cost - salvage) / life;
        runEngineeringEconomy('DEPRECIATION', { cost, salvage, life, method: 'SL' });
        return {
          model: { mode: 'DEPRECIATION', input: { cost, salvage, life, method: 'SL' } },
          questionLabel: 'Annual Depreciation ($)',
          prompt: `A machine costs $${cost.toLocaleString()}, has a salvage value of $${salvage.toLocaleString()}, and a useful life of ${life} years. Compute the annual Straight-Line depreciation expense.`,
          canonicalNumeric: Number(dep.toFixed(2)),
          unit: '',
          decimals: 2,
          solutionSteps: [
            `D_SL = (Cost − Salvage) / N = (${cost} − ${salvage}) / ${life} = ${dep.toFixed(2)}.`,
          ],
        };
      }
      const fc = pickRandom([30000, 40000, 60000, 80000]);
      const vc = pickRandom([15, 20, 25, 30]);
      const p = vc + pickRandom([15, 20, 25]);
      const bep = fc / (p - vc);
      return {
        model: { mode: 'BREAKEVEN', input: { fixedCost: fc, pricePerUnit: p, varCostPerUnit: vc } },
        questionLabel: 'Break-Even Quantity (units)',
        prompt: `A plant has Fixed Cost FC = $${fc.toLocaleString()}, selling price P = $${p}/unit, and variable cost v = $${vc}/unit. Compute the break-even quantity (units).`,
        canonicalNumeric: Number(bep.toFixed(2)),
        unit: 'units',
        decimals: 2,
        solutionSteps: [
          `Q_BE = FC / (P − v) = ${fc} / (${p} − ${vc}) = ${bep.toFixed(2)} units.`,
        ],
      };
    }

    case 'LQ': {
      if (Math.random() < 0.28) {
        const r1 = pickRandom([0.85, 0.9, 0.92, 0.95]);
        const r2 = pickRandom([0.88, 0.9, 0.94, 0.96]);
        const useParallel = Math.random() < 0.5;
        const out = runReliabilitySampling('SYSTEM_RELIABILITY', {
          topology: useParallel ? 'PARALLEL' : 'SERIES',
          reliabilities: [r1, r2],
        });
        const val = useParallel ? 1 - (1 - r1) * (1 - r2) : r1 * r2;
        return {
          model: { topology: useParallel ? 'PARALLEL' : 'SERIES', reliabilities: [r1, r2] },
          questionLabel: 'System Reliability',
          prompt: `Compute the ${useParallel ? 'parallel (active redundant)' : 'series'} system reliability for two independent components with R₁ = ${r1} and R₂ = ${r2}.`,
          canonicalNumeric: Number(val.toFixed(4)),
          unit: '',
          decimals: 4,
          solutionSteps: [out.summary],
        };
      }
      const model = generateRandomLeanQualityProblem('OEE_TEEP');
      const res = solveOEETEEP(model);
      const val = Number(res?.oeePct);
      if (!Number.isFinite(val)) return null;
      const calTime = Number(model.calendarTime ?? model.totalCalendarTime ?? 480);
      const plannedDowntime = Number(model.plannedDowntime ?? 0);
      const plannedTime =
        model.plannedProductionTime !== undefined
          ? Number(model.plannedProductionTime)
          : Math.max(0, calTime - plannedDowntime);
      const downtime =
        model.downtime !== undefined
          ? Number(model.downtime)
          : Number(model.unplannedBreakdowns ?? 0) + Number(model.setupChangeover ?? 0);
      const totalCount = Number(model.totalCount ?? model.totalUnitsProduced ?? 0);
      const goodCount =
        model.goodCount !== undefined
          ? Number(model.goodCount)
          : Math.max(0, totalCount - Number(model.defectReworkUnits ?? 0) - Number(model.startupRejectUnits ?? 0));
      return {
        model,
        questionLabel: 'OEE (%)',
        prompt: `Calculate the Overall Equipment Effectiveness (OEE %) for a line with:\n  Calendar Time = ${calTime} min (Planned Downtime = ${plannedDowntime} min)\n  Planned Production Time = ${plannedTime} min\n  Unplanned Downtime (Breakdowns + Setup) = ${downtime} min\n  Ideal Cycle Time = ${model.idealCycleTime} min/unit\n  Total Units Produced = ${totalCount} units\n  Good Units = ${goodCount} units`,
        canonicalNumeric: val,
        unit: '%',
        decimals: 2,
        solutionSteps: flattenSteps(res.steps, [
          `Availability = ${fmtNum(res.availabilityPct, 2)}%.`,
          `Performance = ${fmtNum(res.performancePct, 2)}%.`,
          `Quality = ${fmtNum(res.qualityPct, 2)}%.`,
          `OEE = A × P × Q = ${fmtNum(val, 2)}% (TEEP = ${fmtNum(res.teepPct, 2)}%).`,
        ]),
      };
    }

    case 'SS': {
      const model = generateRandomSixSigmaProblem('HYPOTHESIS_ANOVA');
      const res = solveHypothesisAnova({ ...model, subMode: model.hypSubMode || 'ONE_WAY_ANOVA' });
      const val = Number(res?.fStat ?? res?.tStat);
      if (!Number.isFinite(val)) return null;
      const statName = res?.fStat !== undefined ? 'F-statistic' : 't-statistic';
      const subLabel = String(res.subMode || 'One-Way ANOVA').replace(/_/g, ' ');
      const dataLines = Array.isArray(model.groups) && model.groups.length > 0
        ? `\n${model.label ? `Dataset: ${model.label}\n` : ''}Groups:\n${model.groups.map((g) => `  ${g.label}: [${g.values}]`).join('\n')}`
        : model.sampleMean !== undefined
          ? `\nSample Mean = ${model.sampleMean}, Hypothesized Mean = ${model.hypothesizedMean ?? model.targetMean ?? 0}, s = ${model.sampleStd ?? model.stdDev}, n = ${model.sampleSize}`
          : '';
      return {
        model,
        questionLabel: statName,
        prompt: `Perform the Six Sigma ${subLabel} test at α = ${model.alpha ?? 0.05}. What is the computed test ${statName}?${dataLines}`,
        canonicalNumeric: val,
        unit: '',
        decimals: 4,
        solutionSteps: flattenSteps(res.steps, [
          `Computed group/sample statistics and variance components.`,
          `${statName} = ${fmtNum(val, 4)}, p-value = ${fmtNum(res.pValue, 6)}.`,
          `Verdict: ${res.verdict || (res.reject ? 'Reject H₀' : 'Fail to reject H₀')}.`,
        ]),
      };
    }

    case 'PE': {
      const roll = Math.random();
      if (roll < 0.3) {
        const model = generateRandomAnthropometryProblem();
        const res = solveAnthropometry(model);
        if (!Number.isFinite(Number(res?.value))) return null;
        return {
          model,
          questionLabel: `P${model.percentile} Dimension (${model.unit})`,
          prompt: `Given a normal anthropometric dimension with μ = ${model.mean} ${model.unit} and σ = ${model.stdDev} ${model.unit}, compute the ${model.percentile}th percentile (${model.unit}).`,
          canonicalNumeric: Number(res.value),
          unit: model.unit,
          decimals: 2,
          solutionSteps: res.stepStrings || [],
        };
      }
      const useNiosh = roll < 0.7;
      const model = generateRandomPhysicalErgoProblem(useNiosh ? 'NIOSH' : 'METABOLIC');
      if (useNiosh) {
        const res = solveNioshLifting(model);
        if (!Number.isFinite(Number(res?.rwl))) return null;
        return {
          model,
          questionLabel: 'Recommended Weight Limit (RWL)',
          prompt: `Using the Revised NIOSH Lifting Equation (Metric), find the Recommended Weight Limit (RWL in kg):\n  Load = ${model.loadWeight} kg, H = ${model.horizontalH} cm, V = ${model.verticalV} cm\n  D = ${model.travelD} cm, A = ${model.asymmetryA}°, F = ${model.frequencyF}/min (${model.durationCategory}), Coupling = ${model.coupling}`,
          canonicalNumeric: Number(res.rwl),
          unit: 'kg',
          decimals: 2,
          solutionSteps: res.stepStrings || [],
        };
      }
      const res = solveMetabolicRest(model);
      if (!Number.isFinite(Number(res?.restAllowancePct))) return null;
      return {
        model,
        questionLabel: 'Rest Allowance (%)',
        prompt: `A task requires energy expenditure E = ${model.taskEnergyKcalMin} kcal/min. With Eₘₐₓ = ${model.maxAcceptableKcalMin} kcal/min and basal E₀ = ${model.basalKcalMin} kcal/min, compute Murrell's Rest Allowance (%).`,
        canonicalNumeric: Number(res.restAllowancePct),
        unit: '%',
        decimals: 2,
        solutionSteps: res.stepStrings || [],
      };
    }

    case 'CE': {
      const roll = Math.random();
      if (roll < 0.25) {
        const model = { ...generateRandomNasaTlxProblem(), modeType: 'RAW' };
        const res = solveNasaTlx(model);
        if (!Number.isFinite(Number(res?.rawScore))) return null;
        const r = model.ratings;
        return {
          model,
          questionLabel: 'Raw NASA-TLX Score',
          prompt: `Compute the Raw NASA-TLX workload score (mean of 6 subscales): Mental=${r.mental}, Physical=${r.physical}, Temporal=${r.temporal}, Performance=${r.performance}, Effort=${r.effort}, Frustration=${r.frustration}.`,
          canonicalNumeric: Number(res.rawScore),
          unit: '',
          decimals: 2,
          solutionSteps: res.stepStrings || [],
        };
      }
      if (roll < 0.45) {
        const hepPool = [0.005, 0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05];
        const h1 = hepPool[Math.floor(Math.random() * hepPool.length)];
        const h2 = hepPool[Math.floor(Math.random() * hepPool.length)];
        const model = { mode: 'THERP', structure: 'SERIES', recoveryFactor: '1.0', hepTasks: [{ name: 'Step 1', hep: String(h1) }, { name: 'Step 2', hep: String(h2) }] };
        const res = solveTherp(model);
        return {
          model,
          questionLabel: 'Series System Reliability R',
          prompt: `In THERP analysis, two sequential human tasks have HEP₁ = ${h1} and HEP₂ = ${h2}. Compute the series system reliability R (decimal 0–1).`,
          canonicalNumeric: Number(res.netReliability),
          unit: '',
          decimals: 4,
          solutionSteps: res.stepStrings || [],
        };
      }
      const useFitts = roll < 0.75;
      const model = generateRandomCognitiveErgoProblem(useFitts ? 'FITTS' : 'HICK');
      if (useFitts) {
        const res = solveFittsLaw(model);
        if (!Number.isFinite(Number(res?.mtMs))) return null;
        return {
          model,
          questionLabel: 'Movement Time MT (ms)',
          prompt: `Using Shannon Fitts's Law, compute Movement Time MT (ms):\n  a = ${model.aMs} ms, b = ${model.bMs} ms/bit, D = ${model.distanceD}, W = ${model.targetWidthW}`,
          canonicalNumeric: Number(res.mtMs),
          unit: 'ms',
          decimals: 2,
          solutionSteps: res.stepStrings || [],
        };
      }
      const res = solveHickHyman(model);
      if (!Number.isFinite(Number(res?.rtMs))) return null;
      return {
        model,
        questionLabel: 'Reaction Time RT (ms)',
        prompt: `Using Hick–Hyman Law, calculate Choice Reaction Time RT (ms) for n = ${model.numChoices} equally likely choices with a = ${model.aMs} ms and b = ${model.bMs} ms/bit.`,
        canonicalNumeric: Number(res.rtMs),
        unit: 'ms',
        decimals: 2,
        solutionSteps: res.stepStrings || [],
      };
    }

    case 'MS': {
      const roll = Math.random();
      if (roll < 0.35) {
        const model = generateRandomManMachineProblem();
        const res = solveManMachine(model);
        if (!Number.isFinite(Number(res?.nRatio))) return null;
        return {
          model,
          questionLabel: 'Theoretical Machine Ratio N*',
          prompt: `For a worker–machine cycle with load/unload L = ${model.loadUnloadMin} min, machine run M = ${model.machineRunMin} min, and walk W = ${model.walkMin} min, compute the theoretical ratio N* = (L + M) / (L + W).`,
          canonicalNumeric: Number(res.nRatio),
          unit: 'machines',
          decimals: 2,
          solutionSteps: res.stepStrings || [],
        };
      }
      const usePmts = roll < 0.7;
      const model = generateRandomMotionStudyProblem(usePmts ? 'PMTS' : 'TWO_HAND');
      if (usePmts) {
        const res = solvePMTS(model);
        if (!Number.isFinite(Number(res?.stdSeconds))) return null;
        return {
          model,
          questionLabel: 'Standard Time (s)',
          prompt: `Convert an MTM-1 cycle totaling ${res.totalTmu} TMU into Standard Time (seconds) with a ${model.allowancePct}% allowance.`,
          canonicalNumeric: Number(res.stdSeconds),
          unit: 's',
          decimals: 3,
          solutionSteps: res.stepStrings || [],
        };
      }
      const res = solveTwoHandBalance(model);
      if (!Number.isFinite(Number(res?.balanceEfficiencyPct))) return null;
      const summary = model.elements
        .map((e, i) => `  Step ${i + 1}: L(${e.leftType} ${e.leftTime}s) | R(${e.rightType} ${e.rightTime}s)`)
        .join('\n');
      return {
        model,
        questionLabel: 'Two-Hand Balance Efficiency (%)',
        prompt: `Compute the Two-Handed Balance Efficiency (%) for the following operation:\n${summary}`,
        canonicalNumeric: Number(res.balanceEfficiencyPct),
        unit: '%',
        decimals: 2,
        solutionSteps: res.stepStrings || [],
      };
    }

    case 'TS': {
      const roll = Math.random();
      if (roll < 0.3) {
        const model = generateRandomWestinghouseProblem();
        const res = solveWestinghouseRating(model);
        if (!Number.isFinite(Number(res?.standardTime))) return null;
        return {
          model,
          questionLabel: 'Standard Time ST (min)',
          prompt: `Given OT = ${model.observedTime} min, Westinghouse codes Skill=${model.skillCode}, Effort=${model.effortCode}, Conditions=${model.conditionCode}, Consistency=${model.consistencyCode}, and ${model.allowancePct}% allowance (${model.allowanceMethod === 'ALLOWANCE_FACTOR' ? 'Factor' : 'Standard'} formula), compute ST (min).`,
          canonicalNumeric: Number(res.standardTime),
          unit: 'min',
          decimals: 3,
          solutionSteps: res.stepStrings || [],
        };
      }
      const useST = roll < 0.65;
      const model = generateRandomTimeStudyProblem(useST ? 'STANDARD_TIME' : 'LEARNING_CURVE');
      if (useST) {
        const res = solveStandardTime(model);
        if (!Number.isFinite(Number(res?.standardTime))) return null;
        return {
          model,
          questionLabel: 'Standard Time (min)',
          prompt: `Given observed readings [${model.observations.join(', ')}] min, PR = ${model.ratingPct}%, and allowance A = ${model.allowancePct}% (${model.allowanceMethod === 'ALLOWANCE_FACTOR' ? 'Allowance Factor' : 'Standard'} formula), compute Standard Time ST (min).`,
          canonicalNumeric: Number(res.standardTime),
          unit: 'min',
          decimals: 3,
          solutionSteps: res.stepStrings || [],
        };
      }
      const res = solveLearningCurve(model);
      if (!Number.isFinite(Number(res?.unitTime))) return null;
      return {
        model,
        questionLabel: `Unit ${model.targetUnit} Time`,
        prompt: `Using Wright's Learning Curve with first-unit time T₁ = ${model.firstUnitTime} and ${articleForPct(model.learningRatePct)} ${model.learningRatePct}% learning rate, compute the time Tₙ for unit n = ${model.targetUnit}.`,
        canonicalNumeric: Number(res.unitTime),
        unit: '',
        decimals: 2,
        solutionSteps: res.stepStrings || [],
      };
    }

    case 'BE': {
      const r = Math.random();
      if (r < 0.25) {
        const model = generateRandomBoshEnvProblem('WBGT');
        const res = solveHeatStressWBGT(model);
        if (!Number.isFinite(Number(res?.wbgt))) return null;
        return {
          model,
          questionLabel: 'WBGT (°C)',
          prompt: model.setting === 'OUTDOOR'
            ? `Compute the Outdoor WBGT (°C) for Tnw = ${model.tnwC} °C, Tg = ${model.tgC} °C, and Ta = ${model.taC} °C.`
            : `Compute the Indoor WBGT (°C) for Tnw = ${model.tnwC} °C and Tg = ${model.tgC} °C.`,
          canonicalNumeric: Number(res.wbgt),
          unit: '°C',
          decimals: 2,
          solutionSteps: res.stepStrings || [],
        };
      }
      if (r < 0.5) {
        const model = generateRandomBoshEnvProblem('LUMEN');
        const res = solveIlluminationLumen(model);
        return {
          model,
          questionLabel: 'Required Luminaires',
          prompt: `A ${model.areaM2} m² room needs ${model.targetLux} lux using ${model.lampsPerLuminaire}-lamp luminaires (${model.lumensPerLamp} lm/lamp, CU = ${model.cu}, MF = ${model.mf}). Compute required luminaires (rounded up).`,
          canonicalNumeric: Number(res.requiredLuminaires),
          unit: 'fixtures',
          decimals: 0,
          solutionSteps: res.stepStrings || [],
        };
      }
      if (r < 0.7) {
        const model = generateRandomBoshEnvProblem('VIBRATION');
        const res = solveVibrationExposure(model);
        return {
          model,
          questionLabel: 'Daily A(8) (m/s²)',
          prompt: `A ${model.vibrationType} source produces aᵥ = ${model.rmsAccel} m/s² for T = ${model.exposureHours} hrs/day. Compute daily exposure A(8) (m/s²).`,
          canonicalNumeric: Number(res.a8),
          unit: 'm/s²',
          decimals: 2,
          solutionSteps: res.stepStrings || [],
        };
      }
      if (r < 0.85) {
        const model = generateRandomBoshEnvProblem('NOISE');
        const res = solveNoiseExposure(model);
        if (!Number.isFinite(Number(res?.dosePct))) return null;
        return {
          model,
          questionLabel: 'Noise Dose (%)',
          prompt: `Compute 8-hr Noise Dose (%) using ER = ${model.exchangeRateDb} dB, criterion = ${model.criterionDb} dBA for: ${model.intervals.map((it) => `${it.splDb} dBA (${it.hours}h)`).join(', ')}.`,
          canonicalNumeric: Number(res.dosePct),
          unit: '%',
          decimals: 2,
          solutionSteps: res.stepStrings || [],
        };
      }
      const model = generateRandomBoshEnvProblem('SAFETY');
      const res = solveBoshSafetyMetrics(model);
      return {
        model,
        questionLabel: 'BOSH Frequency Rate (FR)',
        prompt: `Given ${model.disablingInjuries} disabling injuries over ${Number(model.totalManHours).toLocaleString()} man-hours, compute the DOLE BOSH Frequency Rate (per 1,000,000 hrs).`,
        canonicalNumeric: Number(res.fr),
        unit: '',
        decimals: 2,
        solutionSteps: res.stepStrings || [],
      };
    }

    default:
      return null;
  }
}

function buildDistractors(target, decimals = 2) {
  const candidates = new Set();
  const base = Number(target);
  const absBase = Math.max(1, Math.abs(base));

  const tryAdd = (raw) => {
    const rounded = Number(raw.toFixed(decimals));
    if (!Number.isFinite(rounded)) return;
    // Non-negative answers (Lq, L, Wq, W, rho, ...) must never get negative distractors
    if (base >= 0 && rounded < 0) return;
    if (Math.abs(rounded - base) < Math.max(0.01, Math.pow(10, -decimals) * 0.8)) return;
    candidates.add(rounded);
  };

  tryAdd(base * 1.15);
  tryAdd(base * 0.85);
  tryAdd(base * 1.25);
  tryAdd(base * 0.75);
  tryAdd(base + absBase * 0.1 + 1);
  tryAdd(base - absBase * 0.1 - 1);
  tryAdd(base + 2);
  tryAdd(base - 2);
  tryAdd(base + 5);
  tryAdd(base * 2);
  tryAdd(base + 1);
  tryAdd(base + 3);
  tryAdd(base * 1.5);

  return shuffle([...candidates]).slice(0, 3);
}

function createMultipleChoiceItem(topicId, index, comp) {
  const unitSuffix = comp.unit ? ` ${comp.unit}` : '';
  const correctText = sanitizeMathUnicode(`${fmtNum(comp.canonicalNumeric, comp.decimals)}${unitSuffix}`);
  const distractors = buildDistractors(comp.canonicalNumeric, comp.decimals).map((v) => ({
    text: sanitizeMathUnicode(`${fmtNum(v, comp.decimals)}${unitSuffix}`),
    isCorrect: false,
  }));
  const rawChoices = shuffle([{ text: correctText, isCorrect: true }, ...distractors]);
  const labels = ['A', 'B', 'C', 'D'];
  const choices = rawChoices.map((c, idx) => ({
    id: `c_${index}_${labels[idx]}`,
    label: labels[idx],
    text: c.text,
  }));
  const correctChoiceIdx = rawChoices.findIndex((c) => c.isCorrect);
  const correctChoice = choices[correctChoiceIdx >= 0 ? correctChoiceIdx : 0];
  const topic = QUIZ_TOPIC_MAP[topicId];

  return {
    id: `q_${index + 1}_${topicId}`,
    index: index + 1,
    topicId,
    topicLabel: topic?.label || topicId,
    course: topic?.course || 'OR1',
    itemType: 'MULTIPLE_CHOICE',
    isConceptual: false,
    prompt: sanitizeMathUnicode(comp.prompt),
    choices,
    correctChoiceId: correctChoice.id,
    displayAnswer: `${correctChoice.label}. ${correctChoice.text}`,
    canonicalNumeric: comp.canonicalNumeric,
    solutionSteps: (comp.solutionSteps || []).map(sanitizeMathUnicode),
    solverPayload: {
      route: topic?.solverRoute || '/solver',
      state: { model: comp.model },
    },
    visualPayload: buildVisualPayload(topicId, comp.model, `q${index + 1}`),
  };
}

function createConceptualMCQItem(topicId, index, entry) {
  const topic = QUIZ_TOPIC_MAP[topicId];
  const rawChoices = shuffle([
    { text: sanitizeMathUnicode(entry.correctText), isCorrect: true },
    ...(entry.distractors || []).slice(0, 3).map((d) => ({
      text: sanitizeMathUnicode(d),
      isCorrect: false,
    })),
  ]);
  const labels = ['A', 'B', 'C', 'D'];
  const choices = rawChoices.map((c, idx) => ({
    id: `c_${index}_${labels[idx]}`,
    label: labels[idx],
    text: c.text,
  }));
  const correctChoiceIdx = rawChoices.findIndex((c) => c.isCorrect);
  const correctChoice = choices[correctChoiceIdx >= 0 ? correctChoiceIdx : 0];

  return {
    id: `q_${index + 1}_${topicId}`,
    index: index + 1,
    topicId,
    topicLabel: topic?.label || topicId,
    course: topic?.course || 'OR1',
    itemType: 'MULTIPLE_CHOICE',
    isConceptual: true,
    prompt: sanitizeMathUnicode(entry.prompt),
    choices,
    correctChoiceId: correctChoice.id,
    displayAnswer: `${correctChoice.label}. ${correctChoice.text}`,
    solutionSteps: (entry.solutionSteps || []).map(sanitizeMathUnicode),
    solverPayload: {
      route: topic?.solverRoute || '/solver',
      state: {},
    },
    visualPayload: null,
  };
}

function createProblemSolvingItem(topicId, index, comp) {
  const unitSuffix = comp.unit ? ` ${comp.unit}` : '';
  const topic = QUIZ_TOPIC_MAP[topicId];
  return {
    id: `q_${index + 1}_${topicId}`,
    index: index + 1,
    topicId,
    topicLabel: topic?.label || topicId,
    course: topic?.course || 'OR1',
    itemType: 'PROBLEM_SOLVING',
    prompt: sanitizeMathUnicode(comp.prompt),
    canonicalNumeric: comp.canonicalNumeric,
    unit: comp.unit || '',
    displayAnswer: sanitizeMathUnicode(`${fmtNum(comp.canonicalNumeric, comp.decimals)}${unitSuffix}`),
    solutionSteps: (comp.solutionSteps || []).map(sanitizeMathUnicode),
    solverPayload: {
      route: topic?.solverRoute || '/solver',
      state: { model: comp.model },
    },
    visualPayload: buildVisualPayload(topicId, comp.model, `q${index + 1}`),
  };
}

function createComputedTrueFalseItem(topicId, index, comp) {
  const makeTrue = Math.random() >= 0.5;
  const shownVal = makeTrue
    ? comp.canonicalNumeric
    : buildDistractors(comp.canonicalNumeric, comp.decimals)[0] ?? comp.canonicalNumeric + 1;
  const unitSuffix = comp.unit ? ` ${comp.unit}` : '';
  const topic = QUIZ_TOPIC_MAP[topicId];
  const statement = `True or False: For the problem below, the ${comp.questionLabel} equals ${fmtNum(shownVal, comp.decimals)}${unitSuffix}.\n\n${comp.prompt}`;

  return {
    id: `q_${index + 1}_${topicId}`,
    index: index + 1,
    topicId,
    topicLabel: topic?.label || topicId,
    course: topic?.course || 'OR1',
    itemType: 'TRUE_FALSE',
    isConceptual: false,
    prompt: sanitizeMathUnicode(statement),
    correctBoolean: makeTrue,
    displayAnswer: makeTrue ? 'TRUE' : 'FALSE',
    solutionSteps: [
      makeTrue
        ? `Statement is TRUE. Exact computed value is ${fmtNum(comp.canonicalNumeric, comp.decimals)}${unitSuffix}.`
        : `Statement is FALSE. Claimed value was ${fmtNum(shownVal, comp.decimals)}${unitSuffix}, but the exact computed value is ${fmtNum(comp.canonicalNumeric, comp.decimals)}${unitSuffix}.`,
      ...comp.solutionSteps,
    ].map(sanitizeMathUnicode),
    solverPayload: {
      route: topic?.solverRoute || '/solver',
      state: { model: comp.model },
    },
    visualPayload: buildVisualPayload(topicId, comp.model, `q${index + 1}`),
  };
}

function createConceptualTFItem(topicId, index, entry) {
  const topic = QUIZ_TOPIC_MAP[topicId];
  return {
    id: `q_${index + 1}_${topicId}`,
    index: index + 1,
    topicId,
    topicLabel: topic?.label || topicId,
    course: topic?.course || 'OR1',
    itemType: 'TRUE_FALSE',
    isConceptual: true,
    prompt: sanitizeMathUnicode(`True or False: ${entry.statement}`),
    correctBoolean: Boolean(entry.correctBoolean),
    displayAnswer: entry.correctBoolean ? 'TRUE' : 'FALSE',
    solutionSteps: (entry.solutionSteps || []).map(sanitizeMathUnicode),
    solverPayload: {
      route: topic?.solverRoute || '/solver',
      state: {},
    },
    visualPayload: null,
  };
}

function createIdentificationItem(topicId, index, entry) {
  const topic = QUIZ_TOPIC_MAP[topicId];
  return {
    id: `q_${index + 1}_${topicId}`,
    index: index + 1,
    topicId,
    topicLabel: topic?.label || topicId,
    course: topic?.course || 'OR1',
    itemType: 'IDENTIFICATION',
    isConceptual: true,
    prompt: sanitizeMathUnicode(entry.prompt),
    acceptedAnswers: entry.acceptedAnswers,
    displayAnswer: sanitizeMathUnicode(entry.displayAnswer),
    solutionSteps: (entry.solutionSteps || []).map(sanitizeMathUnicode),
    solverPayload: {
      route: topic?.solverRoute || '/solver',
      state: {},
    },
    visualPayload: null,
  };
}

function safeGenerateComputational(topicId, usedPrompts = null, maxAttempts = 10) {
  let fallback = null;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const comp = buildComputationalProblem(topicId);
      if (comp && Number.isFinite(comp.canonicalNumeric)) {
        if (!usedPrompts || !usedPrompts.has(comp.prompt)) {
          return comp;
        }
        fallback = comp;
      }
    } catch {
      // retry with a fresh random instance
    }
  }
  return fallback;
}

const SITUATIONAL_RE =
  /\b(if|when|suppose|scenario|which method|which model|which chart|best|should|increase|decrease|bottleneck|exceeds|falls below|more than|less than|optimal|violat|manager|factory|hospital|warehouse|plant|worker|operator)\b/i;

function isSituationalEntry(text) {
  return SITUATIONAL_RE.test(String(text || ''));
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickFromBank(
  bank,
  topicId,
  usedKeys,
  keyField,
  preferSituational = false,
  allowedTopicIds = []
) {
  const allowedSet = new Set(allowedTopicIds.length > 0 ? allowedTopicIds : [topicId]);
  const allTopic = bank.filter((e) => e.topicId === topicId);
  const otherAllowed = bank.filter((e) => e.topicId !== topicId && allowedSet.has(e.topicId));
  const allAllowed = [...allTopic, ...otherAllowed];

  if (allAllowed.length === 0) {
    return null;
  }

  const selectFresh = (pool) => {
    if (pool.length === 0) return null;
    if (preferSituational) {
      const freshSit = pool.filter((e) => !usedKeys.has(e[keyField]) && isSituationalEntry(e[keyField]));
      if (freshSit.length > 0) return pickRandom(freshSit);
    }
    const fresh = pool.filter((e) => !usedKeys.has(e[keyField]));
    if (fresh.length > 0) return pickRandom(fresh);
    return null;
  };

  // 1. Unused entries for this exact topic
  const fromTopic = selectFresh(allTopic);
  if (fromTopic) return fromTopic;

  // 2. Unused entries across other selected topics ONLY
  const fromAllowed = selectFresh(otherAllowed);
  if (fromAllowed) return fromAllowed;

  // 3. All unused entries across selected topics exhausted — reuse STRICTLY within selected topics
  if (preferSituational) {
    const topicSit = allTopic.filter((e) => isSituationalEntry(e[keyField]));
    if (topicSit.length > 0) return pickRandom(topicSit);
    const allowedSit = otherAllowed.filter((e) => isSituationalEntry(e[keyField]));
    if (allowedSit.length > 0) return pickRandom(allowedSit);
  }
  return pickRandom(allTopic.length > 0 ? allTopic : allAllowed);
}

export const MAX_QUIZ_ITEMS = 200;
export const MAX_QUIZ_TIMER_SECONDS = 12 * 3600; // 43,200s (12 hours)

const VALID_CONTENT_FOCUSES = new Set([
  'MIXED',
  'TERMINOLOGY_ONLY',
  'COMPUTATIONS_ONLY',
  'SITUATIONAL_LOGIC',
]);

export function generateQuiz({
  topicIds = [],
  testType = 'MULTIPLE_CHOICE',
  contentFocus = 'MIXED',
  itemCount = 10,
  showStopwatch = false,
  hideTimer = false,
  allowReferenceTables = false,
  timerMode = 'UNTIMED',
  timeLimitSeconds = 0,
  name = '',
}) {
  const validTopicIds = topicIds.filter((id) => Boolean(QUIZ_TOPIC_MAP[id]));
  if (validTopicIds.length === 0) {
    throw new Error('Please select at least one topic to generate a quiz.');
  }

  const normalizedFocus = VALID_CONTENT_FOCUSES.has(contentFocus) ? contentFocus : 'MIXED';
  const clampedCount = Math.max(1, Math.min(MAX_QUIZ_ITEMS, Math.round(Number(itemCount) || 10)));
  const normalizedTimerMode = timerMode === 'COUNTDOWN' ? 'COUNTDOWN' : 'UNTIMED';
  const clampedTimeLimit =
    normalizedTimerMode === 'COUNTDOWN'
      ? Math.max(60, Math.min(MAX_QUIZ_TIMER_SECONDS, Math.round(Number(timeLimitSeconds) || 60)))
      : 0;
  const poolTopics = shuffle(validTopicIds);
  const mixedTypes =
    normalizedFocus === 'COMPUTATIONS_ONLY'
      ? ['MULTIPLE_CHOICE', 'PROBLEM_SOLVING', 'TRUE_FALSE']
      : normalizedFocus === 'TERMINOLOGY_ONLY'
      ? ['IDENTIFICATION', 'MULTIPLE_CHOICE', 'TRUE_FALSE']
      : normalizedFocus === 'SITUATIONAL_LOGIC'
      ? ['MULTIPLE_CHOICE', 'TRUE_FALSE']
      : ['MULTIPLE_CHOICE', 'PROBLEM_SOLVING', 'IDENTIFICATION', 'TRUE_FALSE'];

  const usedMcqKeys = new Set();
  const usedIdentKeys = new Set();
  const usedTFKeys = new Set();
  const usedCompPrompts = new Set();
  let mcqCounter = 0;
  let tfCounter = 0;
  const items = [];

  for (let i = 0; i < clampedCount; i += 1) {
    const topicId = poolTopics[i % poolTopics.length];
    let desiredType = testType === 'MIXED' ? mixedTypes[i % mixedTypes.length] : testType;

    if (normalizedFocus === 'COMPUTATIONS_ONLY' && desiredType === 'IDENTIFICATION') {
      desiredType = 'PROBLEM_SOLVING';
    } else if (normalizedFocus === 'TERMINOLOGY_ONLY' && desiredType === 'PROBLEM_SOLVING') {
      desiredType = 'IDENTIFICATION';
    } else if (normalizedFocus === 'SITUATIONAL_LOGIC' && desiredType === 'PROBLEM_SOLVING') {
      desiredType = 'MULTIPLE_CHOICE';
    }

    const pushFallbackFromSelected = () => {
      const ident = pickFromBank(
        IDENTIFICATION_BANK,
        topicId,
        usedIdentKeys,
        'prompt',
        normalizedFocus === 'SITUATIONAL_LOGIC',
        validTopicIds
      );
      if (ident) {
        usedIdentKeys.add(ident.prompt);
        items.push(createIdentificationItem(ident.topicId || topicId, i, ident));
        return true;
      }
      const mcq = pickFromBank(
        CONCEPTUAL_MCQ_BANK,
        topicId,
        usedMcqKeys,
        'prompt',
        normalizedFocus === 'SITUATIONAL_LOGIC',
        validTopicIds
      );
      if (mcq) {
        usedMcqKeys.add(mcq.prompt);
        items.push(createConceptualMCQItem(mcq.topicId || topicId, i, mcq));
        return true;
      }
      const tf = pickFromBank(
        CONCEPTUAL_TF_BANK,
        topicId,
        usedTFKeys,
        'statement',
        normalizedFocus === 'SITUATIONAL_LOGIC',
        validTopicIds
      );
      if (tf) {
        usedTFKeys.add(tf.statement);
        items.push(createConceptualTFItem(tf.topicId || topicId, i, tf));
        return true;
      }
      const comp = safeGenerateComputational(topicId, usedCompPrompts);
      if (comp) {
        usedCompPrompts.add(comp.prompt);
        items.push(createProblemSolvingItem(topicId, i, comp));
        return true;
      }
      return false;
    };

    if (desiredType === 'IDENTIFICATION') {
      const picked = pickFromBank(
        IDENTIFICATION_BANK,
        topicId,
        usedIdentKeys,
        'prompt',
        normalizedFocus === 'SITUATIONAL_LOGIC',
        validTopicIds
      );
      if (picked) {
        usedIdentKeys.add(picked.prompt);
        items.push(createIdentificationItem(picked.topicId || topicId, i, picked));
        continue;
      }
      if (pushFallbackFromSelected()) continue;
    }

    if (desiredType === 'TRUE_FALSE') {
      const preferConceptual =
        normalizedFocus === 'TERMINOLOGY_ONLY' || normalizedFocus === 'SITUATIONAL_LOGIC'
          ? true
          : normalizedFocus === 'COMPUTATIONS_ONLY'
          ? false
          : tfCounter % 2 === 0;
      tfCounter += 1;

      if (preferConceptual) {
        const picked = pickFromBank(
          CONCEPTUAL_TF_BANK,
          topicId,
          usedTFKeys,
          'statement',
          normalizedFocus === 'SITUATIONAL_LOGIC',
          validTopicIds
        );
        if (picked) {
          usedTFKeys.add(picked.statement);
          items.push(createConceptualTFItem(picked.topicId || topicId, i, picked));
          continue;
        }
      }
      const comp = safeGenerateComputational(topicId, usedCompPrompts);
      if (comp) {
        usedCompPrompts.add(comp.prompt);
        items.push(createComputedTrueFalseItem(topicId, i, comp));
        continue;
      }
      const fallback = pickFromBank(
        CONCEPTUAL_TF_BANK,
        topicId,
        usedTFKeys,
        'statement',
        false,
        validTopicIds
      );
      if (fallback) {
        usedTFKeys.add(fallback.statement);
        items.push(createConceptualTFItem(fallback.topicId || topicId, i, fallback));
        continue;
      }
      if (pushFallbackFromSelected()) continue;
    }

    if (desiredType === 'MULTIPLE_CHOICE') {
      const preferConceptual =
        normalizedFocus === 'TERMINOLOGY_ONLY' || normalizedFocus === 'SITUATIONAL_LOGIC'
          ? true
          : normalizedFocus === 'COMPUTATIONS_ONLY'
          ? false
          : mcqCounter % 2 === 1;
      mcqCounter += 1;

      if (preferConceptual) {
        const picked = pickFromBank(
          CONCEPTUAL_MCQ_BANK,
          topicId,
          usedMcqKeys,
          'prompt',
          normalizedFocus === 'SITUATIONAL_LOGIC',
          validTopicIds
        );
        if (picked) {
          usedMcqKeys.add(picked.prompt);
          items.push(createConceptualMCQItem(picked.topicId || topicId, i, picked));
          continue;
        }
      }
      const comp = safeGenerateComputational(topicId, usedCompPrompts);
      if (comp) {
        usedCompPrompts.add(comp.prompt);
        items.push(createMultipleChoiceItem(topicId, i, comp));
        continue;
      }
      const picked = pickFromBank(
        CONCEPTUAL_MCQ_BANK,
        topicId,
        usedMcqKeys,
        'prompt',
        false,
        validTopicIds
      );
      if (picked) {
        usedMcqKeys.add(picked.prompt);
        items.push(createConceptualMCQItem(picked.topicId || topicId, i, picked));
        continue;
      }
      if (pushFallbackFromSelected()) continue;
    }

    const comp = safeGenerateComputational(topicId, usedCompPrompts);
    if (comp) {
      usedCompPrompts.add(comp.prompt);
      items.push(createProblemSolvingItem(topicId, i, comp));
      continue;
    }

    // Graceful conceptual fallback strictly within selected topics
    pushFallbackFromSelected();
  }

  // Enforce strict topic-header integrity (Issue #19)
  const validTopicSet = new Set(validTopicIds);
  const verifiedItems = items
    .filter((it) => it && validTopicSet.has(it.topicId))
    .map((it, idx) => {
      const meta = QUIZ_TOPIC_MAP[it.topicId];
      return {
        ...it,
        index: idx + 1,
        topicLabel: meta.label,
        course: meta.course,
      };
    });

  const nowIso = new Date().toISOString();
  const trimmedName = String(name || '').trim().slice(0, 80);
  const topicPreview =
    validTopicIds.slice(0, 3).join(', ') +
    (validTopicIds.length > 3 ? ` +${validTopicIds.length - 3}` : '');
  const focusSuffix =
    normalizedFocus === 'MIXED' ? '' : ` · ${normalizedFocus.replace(/_/g, ' ')}`;
  const resolvedName =
    trimmedName ||
    `${String(testType || 'MIXED').replace(/_/g, ' ')} Quiz${focusSuffix} (${topicPreview})`;

  return {
    id: `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: resolvedName,
    status: 'ONGOING',
    createdAt: nowIso,
    startedAtMs: Date.now(),
    completedAt: null,
    elapsedSeconds: 0,
    timedOut: false,
    alarmEnabled: true,
    alarmQueue: [],
    timestamps: [],
    flaggedItemIds: [],
    config: {
      topicIds: [...validTopicIds],
      testType,
      contentFocus: normalizedFocus,
      itemCount: clampedCount,
      showStopwatch: normalizedTimerMode === 'UNTIMED' ? Boolean(showStopwatch) : false,
      hideTimer: normalizedTimerMode === 'COUNTDOWN' ? Boolean(hideTimer) : false,
      allowReferenceTables: Boolean(allowReferenceTables),
      timerMode: normalizedTimerMode,
      timeLimitSeconds: clampedTimeLimit,
    },
    items: verifiedItems,
    userAnswers: {},
    grading: null,
    savedToHistory: false,
  };
}
