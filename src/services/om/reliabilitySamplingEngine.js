/**
 * reliabilitySamplingEngine.js
 * Pure math engine for System Reliability, Exponential Availability,
 * and Single-Sampling Acceptance Sampling (OPMA / Quality).
 * Zero React dependencies; returns OR2ResultsShell-compatible steps.
 */

function round(val, digits = 6) {
  if (!Number.isFinite(val)) return val;
  const f = 10 ** digits;
  return Math.round(val * f) / f;
}

function logGamma(z) {
  const p = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  const t = z - 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i += 1) x += p[i] / (t + i + 1);
  const w = t + p.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (t + 0.5) * Math.log(w) - w + Math.log(x);
}

function logChoose(n, k) {
  if (k < 0 || k > n) return -Infinity;
  return logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
}

export function binomialPmf(n, p, k) {
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

export function binomialCdf(n, p, c) {
  const limit = Math.min(n, Math.max(0, Math.floor(c)));
  let sum = 0;
  for (let k = 0; k <= limit; k += 1) sum += binomialPmf(n, p, k);
  return Math.min(1, Math.max(0, sum));
}

export function poissonCdf(lambda, c) {
  if (lambda <= 0) return 1;
  const limit = Math.max(0, Math.floor(c));
  let sum = 0;
  for (let k = 0; k <= limit; k += 1) {
    sum += Math.exp(-lambda + k * Math.log(lambda) - logGamma(k + 1));
  }
  return Math.min(1, Math.max(0, sum));
}

function validateRelList(arr, label = 'Component reliabilities') {
  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error(`${label} must contain at least one probability between 0 and 1.`);
  }
  const clean = arr.map(Number);
  if (clean.some((v) => !Number.isFinite(v) || v < 0 || v > 1)) {
    throw new Error(`${label} must all be numbers between 0 and 1 (inclusive).`);
  }
  return clean;
}

export function solveSystemReliability(input = {}) {
  const topology = String(input.topology || 'SERIES').toUpperCase();
  const components = validateRelList(
    input.reliabilities ?? [0.95, 0.92, 0.98],
    'Component reliabilities'
  );

  const steps = [];
  let systemR = 0;
  let metrics;
  let table;

  if (topology === 'SERIES') {
    systemR = components.reduce((acc, r) => acc * r, 1);
    steps.push({
      title: '1. Series Reliability Model',
      formula: 'R_s = R_1 \\cdot R_2 \\cdots R_n',
      detail: `Multiply all ${components.length} component reliabilities: ${components.map((r) => r.toFixed(4)).join(' × ')} = ${systemR.toFixed(6)}.`,
    });
    steps.push({
      title: '2. System Failure Probability',
      formula: 'F_s = 1 - R_s',
      detail: `Failure probability F_s = 1 − ${systemR.toFixed(6)} = ${(1 - systemR).toFixed(6)} (${((1 - systemR) * 100).toFixed(4)}%).`,
    });
    metrics = [
      { label: 'SYSTEM R_s', value: round(systemR, 6) },
      { label: 'RELIABILITY (%)', value: `${(systemR * 100).toFixed(4)}%` },
      { label: 'FAILURE F_s', value: round(1 - systemR, 6) },
      { label: 'COMPONENTS', value: components.length },
    ];
    table = {
      title: 'Component Contribution',
      headers: ['Component', 'R_i', 'F_i = 1 − R_i'],
      rows: components.map((r, i) => [`C${i + 1}`, r.toFixed(4), (1 - r).toFixed(4)]),
    };
  } else if (topology === 'PARALLEL') {
    const failProd = components.reduce((acc, r) => acc * (1 - r), 1);
    systemR = 1 - failProd;
    steps.push({
      title: '1. Parallel Unreliability',
      formula: 'F_p = (1 - R_1)(1 - R_2) \\cdots (1 - R_n)',
      detail: `Multiply individual failure probabilities: ${components.map((r) => (1 - r).toFixed(4)).join(' × ')} = ${failProd.toFixed(6)}.`,
    });
    steps.push({
      title: '2. Parallel System Reliability',
      formula: 'R_p = 1 - F_p',
      detail: `R_p = 1 − ${failProd.toFixed(6)} = ${systemR.toFixed(6)} (${(systemR * 100).toFixed(4)}%).`,
    });
    metrics = [
      { label: 'SYSTEM R_p', value: round(systemR, 6) },
      { label: 'RELIABILITY (%)', value: `${(systemR * 100).toFixed(4)}%` },
      { label: 'FAILURE F_p', value: round(failProd, 6) },
      { label: 'COMPONENTS', value: components.length },
    ];
    table = {
      title: 'Parallel Branches',
      headers: ['Branch', 'R_i', 'F_i = 1 − R_i'],
      rows: components.map((r, i) => [`B${i + 1}`, r.toFixed(4), (1 - r).toFixed(4)]),
    };
  } else if (topology === 'SERIES_PARALLEL') {
    const groupsRaw = Array.isArray(input.stages) && input.stages.length > 0
      ? input.stages
      : [components.slice(0, Math.max(1, Math.ceil(components.length / 2))), components.slice(Math.max(1, Math.ceil(components.length / 2)))].filter((g) => g.length > 0);
    const stageVals = groupsRaw.map((g, idx) => {
      const clean = validateRelList(g, `Stage ${idx + 1}`);
      const fail = clean.reduce((acc, r) => acc * (1 - r), 1);
      return { idx: idx + 1, items: clean, rStage: 1 - fail, fStage: fail };
    });
    systemR = stageVals.reduce((acc, s) => acc * s.rStage, 1);
    steps.push({
      title: '1. Reduce Each Parallel Stage',
      formula: 'R_{stage} = 1 - \\prod (1 - R_{ij})',
      detail: stageVals.map((s) => `Stage ${s.idx}: 1 − ∏(1 − R) = ${s.rStage.toFixed(6)}`).join(' | '),
    });
    steps.push({
      title: '2. Combine Stages in Series',
      formula: 'R_{sys} = \\prod R_{stage}',
      detail: `R_sys = ${stageVals.map((s) => s.rStage.toFixed(5)).join(' × ')} = ${systemR.toFixed(6)}.`,
    });
    metrics = [
      { label: 'SYSTEM R', value: round(systemR, 6) },
      { label: 'RELIABILITY (%)', value: `${(systemR * 100).toFixed(4)}%` },
      { label: 'STAGES', value: stageVals.length },
      { label: 'FAILURE F', value: round(1 - systemR, 6) },
    ];
    table = {
      title: 'Stage-by-Stage Reduction',
      headers: ['Stage', 'Components', 'Stage R_j', 'Stage F_j'],
      rows: stageVals.map((s) => [
        `S${s.idx}`,
        s.items.map((v) => v.toFixed(3)).join(', '),
        s.rStage.toFixed(6),
        s.fStage.toFixed(6),
      ]),
    };
  } else if (topology === 'K_OUT_OF_N') {
    const n = Math.max(1, Math.min(40, Math.round(Number(input.n ?? components.length))));
    const k = Math.max(1, Math.min(n, Math.round(Number(input.k ?? Math.ceil(n / 2)))));
    const r = Number(input.unitR ?? components[0]);
    if (!Number.isFinite(r) || r < 0 || r > 1) {
      throw new Error('Unit reliability R must be between 0 and 1.');
    }
    const rows = [];
    for (let i = k; i <= n; i += 1) {
      const term = binomialPmf(n, r, i);
      systemR += term;
      rows.push([String(i), term.toFixed(6), systemR.toFixed(6)]);
    }
    systemR = Math.min(1, systemR);
    steps.push({
      title: `1. ${k}-out-of-${n} Redundancy Formula`,
      formula: 'R_{k/n} = \\sum_{i=k}^{n} C(n, i) R^{i} (1 - R)^{n - i}',
      detail: `Sum binomial terms for i = ${k} to ${n} with identical component reliability R = ${r.toFixed(4)}.`,
    });
    steps.push({
      title: '2. Cumulative System Reliability',
      formula: 'R_{sys} = P(X \\ge k)',
      detail: `R_${k}/${n} = ${systemR.toFixed(6)} (${(systemR * 100).toFixed(4)}%).`,
    });
    metrics = [
      { label: `${k}-OF-${n} R`, value: round(systemR, 6) },
      { label: 'UNIT R', value: round(r, 4) },
      { label: 'FAILURE F', value: round(1 - systemR, 6) },
      { label: 'REDUNDANT', value: n - k },
    ];
    table = {
      title: 'Binomial Survival Terms (i ≥ k)',
      headers: ['i Working', 'P(X = i)', 'Running Sum'],
      rows,
    };
  } else if (topology === 'STANDBY') {
    const lambda = Number(input.lambda ?? 0.002);
    const t = Number(input.time ?? 200);
    const backups = Math.max(0, Math.min(15, Math.round(Number(input.backups ?? 1))));
    if (!Number.isFinite(lambda) || lambda <= 0) throw new Error('Failure rate λ must be > 0.');
    if (!Number.isFinite(t) || t < 0) throw new Error('Mission time t must be ≥ 0.');
    const lt = lambda * t;
    const rows = [];
    for (let j = 0; j <= backups; j += 1) {
      const term = Math.exp(-lt + (j > 0 ? j * Math.log(lt) : 0) - logGamma(j + 1));
      systemR += term;
      rows.push([String(j), term.toFixed(6), systemR.toFixed(6)]);
    }
    systemR = Math.min(1, systemR);
    steps.push({
      title: '1. Cold Standby Redundancy (Poisson Sum)',
      formula: 'R_{sb}(t) = e^{-\\lambda t} \\sum_{j=0}^{m} \\frac{(\\lambda t)^{j}}{j!}',
      detail: `λt = ${lambda} × ${t} = ${lt.toFixed(4)} with m = ${backups} standby backup(s).`,
    });
    steps.push({
      title: '2. MTTF with Standby Backups',
      formula: 'MTTF_{sb} = \\frac{m + 1}{\\lambda}',
      detail: `MTTF = (${backups} + 1) / ${lambda} = ${((backups + 1) / lambda).toFixed(2)} time units.`,
    });
    metrics = [
      { label: 'STANDBY R(t)', value: round(systemR, 6) },
      { label: 'RELIABILITY (%)', value: `${(systemR * 100).toFixed(4)}%` },
      { label: 'λt', value: round(lt, 4) },
      { label: 'MTTF', value: round((backups + 1) / lambda, 2) },
    ];
    table = {
      title: 'Standby Failure-Count Terms',
      headers: ['j Failures', 'P(N = j)', 'Cumulative R'],
      rows,
    };
  } else {
    throw new Error(`Unsupported topology: ${topology}`);
  }

  return {
    mode: 'SYSTEM_RELIABILITY',
    topology,
    title: `System Reliability — ${topology.replace(/_/g, ' ')}`,
    summary: `System reliability R = ${systemR.toFixed(6)} (${(systemR * 100).toFixed(4)}%).`,
    metrics,
    steps,
    table,
  };
}

export function solveExponentialAvailability(input = {}) {
  const lambda = Number(input.lambda ?? 0.002);
  const t = Number(input.time ?? 100);
  const mttr = Number(input.mttr ?? 8);
  const targetR = Number(input.targetR ?? 0.9);
  if (!Number.isFinite(lambda) || lambda <= 0) throw new Error('Failure rate λ must be > 0.');
  if (!Number.isFinite(t) || t < 0) throw new Error('Mission time t must be ≥ 0.');
  if (!Number.isFinite(mttr) || mttr < 0) throw new Error('MTTR must be ≥ 0.');
  if (!Number.isFinite(targetR) || targetR <= 0 || targetR >= 1) {
    throw new Error('Target reliability must be strictly between 0 and 1.');
  }

  const mttf = 1 / lambda;
  const rAtT = Math.exp(-lambda * t);
  const mtbf = mttf + mttr;
  const availability = mttf / (mttf + mttr);
  const designLife = -Math.log(targetR) / lambda;

  const steps = [
    {
      title: '1. Exponential Reliability Function',
      formula: 'R(t) = e^{-\\lambda t}',
      detail: `R(${t}) = e^(−${lambda} × ${t}) = e^(−${(lambda * t).toFixed(4)}) = ${rAtT.toFixed(6)} (${(rAtT * 100).toFixed(4)}%).`,
    },
    {
      title: '2. MTTF & MTBF',
      formula: 'MTTF = \\frac{1}{\\lambda}, \\quad MTBF = MTTF + MTTR',
      detail: `MTTF = 1 / ${lambda} = ${mttf.toFixed(2)}. With MTTR = ${mttr}, MTBF = ${mtbf.toFixed(2)}.`,
    },
    {
      title: '3. Inherent Availability',
      formula: 'A = \\frac{MTTF}{MTTF + MTTR}',
      detail: `A = ${mttf.toFixed(2)} / (${mttf.toFixed(2)} + ${mttr}) = ${availability.toFixed(6)} (${(availability * 100).toFixed(4)}%).`,
    },
    {
      title: `4. Mission Time for R = ${(targetR * 100).toFixed(1)}%`,
      formula: 't^{*} = -\\frac{\\ln(R_{target})}{\\lambda}',
      detail: `t* = −ln(${targetR}) / ${lambda} = ${designLife.toFixed(2)} time units.`,
    },
  ];

  const horizons = [0.25, 0.5, 1, 2, 3, 5].map((mult) => {
    const ti = round(t * mult, 2);
    const ri = Math.exp(-lambda * ti);
    return [String(ti), ri.toFixed(6), (1 - ri).toFixed(6)];
  });

  return {
    mode: 'EXPONENTIAL_AVAILABILITY',
    title: 'Exponential Reliability & Availability',
    summary: `R(${t}) = ${rAtT.toFixed(6)}, MTTF = ${mttf.toFixed(2)}, Inherent Availability A = ${(availability * 100).toFixed(4)}%.`,
    metrics: [
      { label: `R(t=${t})`, value: round(rAtT, 6) },
      { label: 'MTTF', value: round(mttf, 2) },
      { label: 'MTBF', value: round(mtbf, 2) },
      { label: 'AVAILABILITY', value: `${(availability * 100).toFixed(3)}%` },
      { label: 'DESIGN LIFE t*', value: round(designLife, 2) },
    ],
    steps,
    table: {
      title: 'Reliability vs. Mission Time',
      headers: ['Time t', 'R(t)', 'F(t) = 1 − R(t)'],
      rows: horizons,
    },
  };
}

export function solveAcceptanceSampling(input = {}) {
  const N = Math.max(1, Math.round(Number(input.lotSize ?? 1000)));
  const n = Math.max(1, Math.min(N, Math.round(Number(input.sampleSize ?? 80))));
  const c = Math.max(0, Math.min(n, Math.round(Number(input.acceptNum ?? 2))));
  const aqlPct = Number(input.aqlPct ?? 1.5);
  const ltpdPct = Number(input.ltpdPct ?? 7.0);
  const method = String(input.method || 'BINOMIAL').toUpperCase();

  if (!Number.isFinite(aqlPct) || aqlPct < 0 || aqlPct > 100) {
    throw new Error('AQL (%) must be between 0 and 100.');
  }
  if (!Number.isFinite(ltpdPct) || ltpdPct < 0 || ltpdPct > 100) {
    throw new Error('LTPD (%) must be between 0 and 100.');
  }

  const calcPa = (p) => (method === 'POISSON' ? poissonCdf(n * p, c) : binomialCdf(n, p, c));
  const aql = aqlPct / 100;
  const ltpd = ltpdPct / 100;

  const paAql = calcPa(aql);
  const alpha = 1 - paAql;
  const paLtpd = calcPa(ltpd);
  const beta = paLtpd;

  const aoqAt = (p) => (calcPa(p) * p * (N - n)) / N;
  const atiAt = (p) => n + (1 - calcPa(p)) * (N - n);

  let aoql = 0;
  let aoqlP = 0;
  for (let i = 0; i <= 500; i += 1) {
    const p = i * 0.0005;
    if (p > 0.25) break;
    const val = aoqAt(p);
    if (val > aoql) {
      aoql = val;
      aoqlP = p;
    }
  }

  const aoqAql = aoqAt(aql);
  const atiAql = atiAt(aql);

  const ocGrid = [0.005, 0.01, aql, 0.02, 0.03, 0.05, ltpd, 0.1, 0.15];
  const uniqueP = Array.from(new Set(ocGrid.map((v) => round(v, 5)))).sort((a, b) => a - b);

  const steps = [
    {
      title: `1. OC Curve Acceptance Probability (${method})`,
      formula:
        method === 'POISSON'
          ? 'P_a(p) = \\sum_{d=0}^{c} \\frac{(np)^{d} e^{-np}}{d!}'
          : 'P_a(p) = \\sum_{d=0}^{c} C(n, d) p^{d} (1 - p)^{n - d}',
      detail: `Single-sampling plan: N = ${N}, n = ${n}, c = ${c}.`,
    },
    {
      title: "2. Producer's Risk (α at AQL)",
      formula: '\\alpha = 1 - P_a(AQL)',
      detail: `At AQL = ${aqlPct}%: P_a = ${paAql.toFixed(6)}, so α = ${alpha.toFixed(6)} (${(alpha * 100).toFixed(3)}%).`,
    },
    {
      title: "3. Consumer's Risk (β at LTPD)",
      formula: '\\beta = P_a(LTPD)',
      detail: `At LTPD = ${ltpdPct}%: P_a = β = ${beta.toFixed(6)} (${(beta * 100).toFixed(3)}%).`,
    },
    {
      title: '4. AOQ, AOQL & ATI',
      formula: 'AOQ(p) = \\frac{P_a(p) \\cdot p (N - n)}{N}, \\quad ATI(p) = n + (1 - P_a(p))(N - n)',
      detail: `AOQ(AQL) = ${(aoqAql * 100).toFixed(4)}% | AOQL = ${(aoql * 100).toFixed(4)}% (at p ≈ ${(aoqlP * 100).toFixed(2)}%) | ATI(AQL) = ${atiAql.toFixed(1)} units.`,
    },
  ];

  return {
    mode: 'ACCEPTANCE_SAMPLING',
    title: `Acceptance Sampling (N=${N}, n=${n}, c=${c})`,
    summary: `α = ${(alpha * 100).toFixed(2)}% at AQL ${aqlPct}%, β = ${(beta * 100).toFixed(2)}% at LTPD ${ltpdPct}%, AOQL = ${(aoql * 100).toFixed(3)}%.`,
    metrics: [
      { label: 'P_a(AQL)', value: round(paAql, 4) },
      { label: 'PRODUCER α', value: `${(alpha * 100).toFixed(2)}%` },
      { label: 'CONSUMER β', value: `${(beta * 100).toFixed(2)}%` },
      { label: 'AOQL', value: `${(aoql * 100).toFixed(3)}%` },
      { label: 'ATI(AQL)', value: round(atiAql, 1) },
    ],
    steps,
    table: {
      title: 'OC Curve, AOQ & ATI Schedule',
      headers: ['p (%)', 'P_a(p)', 'AOQ (%)', 'ATI (units)'],
      rows: uniqueP.map((p) => [
        `${(p * 100).toFixed(2)}%`,
        calcPa(p).toFixed(4),
        `${(aoqAt(p) * 100).toFixed(3)}%`,
        atiAt(p).toFixed(1),
      ]),
    },
  };
}

export function runReliabilitySampling(mode = 'SYSTEM_RELIABILITY', input = {}) {
  const norm = String(mode || 'SYSTEM_RELIABILITY').toUpperCase();
  if (norm === 'EXPONENTIAL_AVAILABILITY') return solveExponentialAvailability(input);
  if (norm === 'ACCEPTANCE_SAMPLING') return solveAcceptanceSampling(input);
  return solveSystemReliability(input);
}

export function generateRandomRelProblem(mode = 'SYSTEM_RELIABILITY') {
  const norm = String(mode || 'SYSTEM_RELIABILITY').toUpperCase();
  if (norm === 'EXPONENTIAL_AVAILABILITY') {
    const lambdas = [0.001, 0.002, 0.0025, 0.004, 0.005];
    const times = [50, 100, 150, 200, 250];
    const mttrs = [4, 6, 8, 10, 12];
    return {
      lambda: lambdas[Math.floor(Math.random() * lambdas.length)],
      time: times[Math.floor(Math.random() * times.length)],
      mttr: mttrs[Math.floor(Math.random() * mttrs.length)],
      targetR: 0.9,
    };
  }
  if (norm === 'ACCEPTANCE_SAMPLING') {
    const lots = [500, 1000, 1500, 2000];
    const samples = [50, 60, 80, 100];
    const cs = [1, 2, 3];
    return {
      lotSize: lots[Math.floor(Math.random() * lots.length)],
      sampleSize: samples[Math.floor(Math.random() * samples.length)],
      acceptNum: cs[Math.floor(Math.random() * cs.length)],
      aqlPct: 1.5,
      ltpdPct: 7.0,
      method: 'BINOMIAL',
    };
  }
  const topos = ['SERIES', 'PARALLEL', 'K_OUT_OF_N', 'STANDBY'];
  const topology = topos[Math.floor(Math.random() * topos.length)];
  return {
    topology,
    reliabilities: [0.92, 0.95, 0.97],
    n: 4,
    k: 2,
    unitR: 0.9,
    lambda: 0.002,
    time: 150,
    backups: 1,
  };
}
