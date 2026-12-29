/**
 * timeStudyEngine.js
 * Time Study & Work Measurement solvers:
 * 1. Observed Time → Normal Time → Standard Time (+ sample size check)
 * 2. Work Sampling (required sample size & confidence interval)
 * 3. Wright's Learning Curve (unit time, cumulative time, cumulative average)
 */

function r4(v) {
  return Number(Number(v).toFixed(4));
}

export function solveStandardTime({
  observations = [1.24, 1.18, 1.21, 1.26, 1.16],
  ratingPct = 105,
  allowancePct = 15,
  allowanceMethod = 'STANDARD',
  zValue = 1.96,
  accuracyPct = 5,
} = {}) {
  const obs = (Array.isArray(observations) ? observations : String(observations).split(/[,\s]+/))
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v) && v > 0);
  if (obs.length === 0) {
    return { error: 'Enter at least one positive observed time reading.' };
  }

  const n = obs.length;
  const meanOT = obs.reduce((acc, v) => acc + v, 0) / n;
  const variance = n > 1 ? obs.reduce((acc, v) => acc + (v - meanOT) ** 2, 0) / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);

  const pr = Number(ratingPct) / 100;
  const allow = Math.max(0, Number(allowancePct) || 0) / 100;
  const isFactorMethod = String(allowanceMethod || 'STANDARD').toUpperCase() === 'ALLOWANCE_FACTOR';
  if (isFactorMethod && allow >= 1) {
    return { error: 'Allowance % must be < 100% for the Allowance Factor formula.' };
  }

  const normalTime = meanOT * pr;
  const standardTime = isFactorMethod ? normalTime / (1 - allow) : normalTime * (1 + allow);
  const outputPerHour = standardTime > 0 ? 60 / standardTime : 0;

  const k = Math.max(0.001, Number(accuracyPct || 5) / 100);
  const z = Math.max(0.1, Number(zValue || 1.96));
  const requiredSampleSize = n > 1 && meanOT > 0 ? Math.ceil(((z * stdDev) / (k * meanOT)) ** 2) : 1;

  const stepStrings = [
    `Observed readings (n = ${n}): mean Observed Time OT = ${r4(meanOT)} min (s = ${r4(stdDev)} min).`,
    `Normal Time: NT = OT × (PR / 100) = ${r4(meanOT)} × ${r4(pr)} = ${r4(normalTime)} min.`,
    isFactorMethod
      ? `Standard Time (Allowance Factor): ST = NT / (1 − A) = ${r4(normalTime)} / (1 − ${r4(allow)}) = ${r4(standardTime)} min.`
      : `Standard Time (Standard Formula): ST = NT × (1 + A) = ${r4(normalTime)} × (1 + ${r4(allow)}) = ${r4(standardTime)} min.`,
    `Standard Output Rate: 60 / ${r4(standardTime)} = ${r4(outputPerHour)} units/hr.`,
    `Required Sample Size (${accuracyPct}% accuracy, z = ${z}): n = ⌈((z · s) / (k · OT))²⌉ = ${requiredSampleSize}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN TIME STUDY OBSERVATIONS',
      description: `Stopwatch readings (n = ${n}), rating factor, and allowance settings.`,
      rows: [
        { param: 'Observed Readings (min)', value: obs.join(', ') },
        { param: 'Sample Count (n)', value: String(n) },
        { param: 'Performance Rating (PR)', value: `${ratingPct}%` },
        { param: 'Allowance (A)', value: `${allowancePct}% (${isFactorMethod ? 'Allowance Factor' : 'Standard'})` },
        { param: 'Target Confidence / Accuracy', value: `z = ${z}, ±${accuracyPct}%` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: NORMAL TIME, STANDARD TIME & SAMPLE SIZE',
      description: 'Apply performance rating and allowance formula, then verify statistical sample adequacy.',
      rows: [
        { code: 'OT', label: 'Mean Observed Time', formula: `Σx / ${n}`, value: `${r4(meanOT)} min` },
        { code: 's', label: 'Sample Std Deviation', formula: '√[Σ(x − OT)² / (n − 1)]', value: `${r4(stdDev)} min` },
        { code: 'NT', label: 'Normal Time', formula: `${r4(meanOT)} × ${r4(pr)}`, value: `${r4(normalTime)} min` },
        {
          code: 'ST',
          label: isFactorMethod ? 'Standard Time (NT / (1 − A))' : 'Standard Time (NT × (1 + A))',
          formula: isFactorMethod ? `${r4(normalTime)} / (1 − ${r4(allow)})` : `${r4(normalTime)} × (1 + ${r4(allow)})`,
          value: `${r4(standardTime)} min`,
        },
        { code: 'Rate', label: 'Standard Output Rate', formula: `60 / ${r4(standardTime)}`, value: `${r4(outputPerHour)} units/hr` },
        { code: 'n req', label: 'Required Sample Size', formula: `⌈((${z} · ${r4(stdDev)}) / (${k} · ${r4(meanOT)}))²⌉`, value: String(requiredSampleSize) },
      ],
      equations: [
        `NT = OT × (PR / 100) = ${r4(normalTime)} min`,
        isFactorMethod ? `ST = NT / (1 − A) = ${r4(standardTime)} min` : `ST = NT × (1 + A) = ${r4(standardTime)} min`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: STANDARD TIME & SAMPLE CHECK',
      description: n >= requiredSampleSize ? `Current sample (n = ${n}) meets required size (${requiredSampleSize}).` : `Collect ${requiredSampleSize - n} more readings to reach n = ${requiredSampleSize}.`,
      metrics: [
        { label: 'Standard Time (ST)', value: `${r4(standardTime)} min`, primary: true },
        { label: 'Normal Time (NT)', value: `${r4(normalTime)} min` },
        { label: 'Output Rate', value: `${r4(outputPerHour)} u/hr` },
        { label: 'Required Sample Size', value: `${requiredSampleSize}`, tone: n >= requiredSampleSize ? 'success' : 'warning' },
      ],
    },
  ];

  return {
    mode: 'STANDARD_TIME',
    allowanceMethod: isFactorMethod ? 'ALLOWANCE_FACTOR' : 'STANDARD',
    n,
    observedTime: r4(meanOT),
    stdDev: r4(stdDev),
    ratingPct: Number(ratingPct),
    allowancePct: Number(allowancePct),
    normalTime: r4(normalTime),
    standardTime: r4(standardTime),
    outputPerHour: r4(outputPerHour),
    requiredSampleSize,
    steps,
    stepStrings,
  };
}

export function solveWorkSampling({
  pEstimate = 0.25,
  zValue = 1.96,
  marginError = 0.03,
  observedCount = 62,
  totalObservations = 250,
} = {}) {
  const p = Math.max(0.001, Math.min(0.999, Number(pEstimate) || 0.25));
  const z = Math.max(0.1, Number(zValue) || 1.96);
  const e = Math.max(0.001, Number(marginError) || 0.03);

  const requiredN = Math.ceil((z * z * p * (1 - p)) / (e * e));

  let pHat = null;
  let ciLow = null;
  let ciHigh = null;
  let ciHalfWidth = null;
  const obsN = Number(totalObservations);
  const obsK = Number(observedCount);
  if (Number.isFinite(obsN) && obsN > 0 && Number.isFinite(obsK) && obsK >= 0 && obsK <= obsN) {
    pHat = obsK / obsN;
    ciHalfWidth = z * Math.sqrt((pHat * (1 - pHat)) / obsN);
    ciLow = Math.max(0, pHat - ciHalfWidth);
    ciHigh = Math.min(1, pHat + ciHalfWidth);
  }

  const stepStrings = [
    `Required Sample Size: n = ⌈z² · p(1 − p) / e²⌉ = ⌈${z}² × ${p} × ${r4(1 - p)} / ${e}²⌉ = ${requiredN}.`,
  ];
  if (pHat !== null) {
    stepStrings.push(`Observed Proportion: p̂ = ${obsK} / ${obsN} = ${r4(pHat)} (${r4(pHat * 100)}%).`);
    stepStrings.push(
      `Confidence Interval (z = ${z}): p̂ ± ${r4(ciHalfWidth)} → [${r4(ciLow * 100)}%, ${r4(ciHigh * 100)}%].`
    );
  }

  const compRows = [
    { code: 'n', label: 'Required Sample Size', formula: `⌈${z}² × ${p} × ${r4(1 - p)} / ${e}²⌉`, value: String(requiredN) },
  ];
  if (pHat !== null) {
    compRows.push(
      { code: 'p̂', label: 'Observed Proportion', formula: `${obsK} / ${obsN}`, value: `${r4(pHat * 100)}%` },
      { code: 'MOE', label: 'CI Half-Width', formula: `${z} × √[p̂(1 − p̂) / ${obsN}]`, value: `±${r4(ciHalfWidth * 100)}%` },
      { code: 'CI', label: 'Confidence Interval', formula: `p̂ ± MOE`, value: `[${r4(ciLow * 100)}%, ${r4(ciHigh * 100)}%]` }
    );
  }

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN WORK SAMPLING PARAMETERS',
      description: 'Pilot proportion estimate, confidence z-score, margin of error, and observed counts.',
      rows: [
        { param: 'Estimated Proportion (p)', value: `${p} (${r4(p * 100)}%)` },
        { param: 'Confidence Factor (z)', value: String(z) },
        { param: 'Allowable Error (e)', value: `±${e} (±${r4(e * 100)}%)` },
        { param: 'Observed Activity Count / Total', value: `${obsK} / ${obsN}` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: SAMPLE SIZE & CONFIDENCE INTERVAL',
      description: 'Binomial normal approximation for random work sampling observations.',
      rows: compRows,
      equations: [
        `n = ⌈z² · p(1 − p) / e²⌉ = ${requiredN}`,
        ...(pHat !== null ? [`CI = [${r4(ciLow * 100)}%, ${r4(ciHigh * 100)}%]`] : []),
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: WORK SAMPLING RESULTS',
      description: pHat !== null ? `Observed proportion is ${r4(pHat * 100)}% with interval [${r4(ciLow * 100)}%, ${r4(ciHigh * 100)}%].` : `Collect at least ${requiredN} random observations.`,
      metrics: [
        { label: 'Required Sample Size', value: String(requiredN), primary: true },
        ...(pHat !== null
          ? [
              { label: 'Observed p̂', value: `${r4(pHat * 100)}%` },
              { label: 'Confidence Interval', value: `[${r4(ciLow * 100)}%, ${r4(ciHigh * 100)}%]` },
            ]
          : []),
      ],
    },
  ];

  return {
    mode: 'WORK_SAMPLING',
    pEstimate: p,
    zValue: z,
    marginError: e,
    requiredSampleSize: requiredN,
    pHat: pHat !== null ? r4(pHat) : null,
    ciLow: ciLow !== null ? r4(ciLow) : null,
    ciHigh: ciHigh !== null ? r4(ciHigh) : null,
    ciHalfWidth: ciHalfWidth !== null ? r4(ciHalfWidth) : null,
    steps,
    stepStrings,
  };
}

export function solveLearningCurve({
  firstUnitTime = 120,
  learningRatePct = 80,
  targetUnit = 10,
} = {}) {
  const t1 = Number(firstUnitTime);
  const r = Number(learningRatePct) / 100;
  const n = Math.max(1, Math.round(Number(targetUnit) || 1));

  if (!Number.isFinite(t1) || t1 <= 0) {
    return { error: 'First unit time T₁ must be positive.' };
  }
  if (!Number.isFinite(r) || r <= 0 || r >= 1.5) {
    return { error: 'Learning rate must be between 1% and 149%.' };
  }

  const b = Math.log(r) / Math.log(2);
  const targetUnitTime = t1 * Math.pow(n, b);

  let cumulativeTime = 0;
  if (n <= 2000) {
    for (let i = 1; i <= n; i += 1) {
      cumulativeTime += t1 * Math.pow(i, b);
    }
  } else {
    cumulativeTime = (t1 / (1 + b)) * (Math.pow(n + 0.5, 1 + b) - Math.pow(0.5, 1 + b));
  }
  const cumulativeAvgTime = cumulativeTime / n;

  const stepStrings = [
    `Learning Exponent: b = ln(${r4(r)}) / ln(2) = ${r4(b)}.`,
    `Unit ${n} Time: Tₙ = T₁ · nᵇ = ${t1} × ${n}ᵇ = ${r4(targetUnitTime)} (b = ${r4(b)}).`,
    `Cumulative Time for ${n} units: ∑ Tᵢ = ${r4(cumulativeTime)}.`,
    `Cumulative Average Time per unit: T̄ₙ = ${r4(cumulativeTime)} / ${n} = ${r4(cumulativeAvgTime)}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: "STEP 0: GIVEN WRIGHT'S LEARNING CURVE PARAMETERS",
      description: 'First-unit time, doubling learning rate, and target cumulative unit count.',
      rows: [
        { param: 'First Unit Time (T₁)', value: String(t1) },
        { param: 'Learning Rate (r)', value: `${learningRatePct}% (${r4(r)})` },
        { param: 'Target Unit (n)', value: String(n) },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: EXPONENT, UNIT TIME & CUMULATIVE TOTALS',
      description: 'Power-law decay for every doubling of cumulative production.',
      rows: [
        { code: 'b', label: 'Learning Exponent', formula: `ln(${r4(r)}) / ln(2)`, value: String(r4(b)) },
        { code: 'Tₙ', label: `Unit ${n} Time`, formula: `${t1} × ${n}ᵇ`, value: String(r4(targetUnitTime)) },
        { code: 'ΣTᵢ', label: `Cumulative Time (1..${n})`, formula: n <= 2000 ? 'Exact sum' : 'Continuous approximation', value: String(r4(cumulativeTime)) },
        { code: 'T̄ₙ', label: 'Cumulative Avg / Unit', formula: `${r4(cumulativeTime)} / ${n}`, value: String(r4(cumulativeAvgTime)) },
      ],
      equations: [
        `b = ln(${r4(r)}) / ln(2) = ${r4(b)}`,
        `Tₙ = T₁ · nᵇ = ${r4(targetUnitTime)}`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: LEARNING CURVE PROJECTION',
      description: `Unit ${n} takes ${r4(targetUnitTime)} time units; cumulative average across ${n} units is ${r4(cumulativeAvgTime)}.`,
      metrics: [
        { label: `Unit ${n} Time (Tₙ)`, value: String(r4(targetUnitTime)), primary: true },
        { label: 'Cumulative Time', value: String(r4(cumulativeTime)) },
        { label: 'Avg / Unit', value: String(r4(cumulativeAvgTime)) },
        { label: 'Exponent (b)', value: String(r4(b)) },
      ],
    },
  ];

  return {
    mode: 'LEARNING_CURVE',
    firstUnitTime: t1,
    learningRatePct: Number(learningRatePct),
    targetUnit: n,
    b: r4(b),
    unitTime: r4(targetUnitTime),
    cumulativeTime: r4(cumulativeTime),
    cumulativeAvgTime: r4(cumulativeAvgTime),
    steps,
    stepStrings,
  };
}

/* ============================================================
   4. Westinghouse Performance Rating System
   ============================================================ */
export const WESTINGHOUSE_TABLES = {
  skill: {
    A1: { label: 'Superskill (A1)', val: 0.15 },
    A2: { label: 'Superskill (A2)', val: 0.13 },
    B1: { label: 'Excellent (B1)', val: 0.11 },
    B2: { label: 'Excellent (B2)', val: 0.08 },
    C1: { label: 'Good (C1)', val: 0.06 },
    C2: { label: 'Good (C2)', val: 0.03 },
    D: { label: 'Average (D)', val: 0.0 },
    E1: { label: 'Fair (E1)', val: -0.05 },
    E2: { label: 'Fair (E2)', val: -0.10 },
    F1: { label: 'Poor (F1)', val: -0.16 },
    F2: { label: 'Poor (F2)', val: -0.22 },
  },
  effort: {
    A1: { label: 'Excessive (A1)', val: 0.13 },
    A2: { label: 'Excessive (A2)', val: 0.12 },
    B1: { label: 'Excellent (B1)', val: 0.10 },
    B2: { label: 'Excellent (B2)', val: 0.08 },
    C1: { label: 'Good (C1)', val: 0.05 },
    C2: { label: 'Good (C2)', val: 0.02 },
    D: { label: 'Average (D)', val: 0.0 },
    E1: { label: 'Fair (E1)', val: -0.04 },
    E2: { label: 'Fair (E2)', val: -0.08 },
    F1: { label: 'Poor (F1)', val: -0.12 },
    F2: { label: 'Poor (F2)', val: -0.17 },
  },
  conditions: {
    A: { label: 'Ideal (A)', val: 0.06 },
    B: { label: 'Excellent (B)', val: 0.04 },
    C: { label: 'Good (C)', val: 0.02 },
    D: { label: 'Average (D)', val: 0.0 },
    E: { label: 'Fair (E)', val: -0.03 },
    F: { label: 'Poor (F)', val: -0.07 },
  },
  consistency: {
    A: { label: 'Perfect (A)', val: 0.04 },
    B: { label: 'Excellent (B)', val: 0.03 },
    C: { label: 'Good (C)', val: 0.01 },
    D: { label: 'Average (D)', val: 0.0 },
    E: { label: 'Fair (E)', val: -0.02 },
    F: { label: 'Poor (F)', val: -0.04 },
  },
};

export function solveWestinghouseRating({
  observedTime = 1.45,
  skillCode = 'C1',
  effortCode = 'C2',
  conditionCode = 'D',
  consistencyCode = 'C',
  allowancePct = 15,
  allowanceMethod = 'STANDARD',
} = {}) {
  const ot = Number(observedTime);
  if (!Number.isFinite(ot) || ot <= 0) {
    return { error: 'Observed time must be positive.' };
  }
  const s = WESTINGHOUSE_TABLES.skill[skillCode] || WESTINGHOUSE_TABLES.skill.D;
  const e = WESTINGHOUSE_TABLES.effort[effortCode] || WESTINGHOUSE_TABLES.effort.D;
  const c = WESTINGHOUSE_TABLES.conditions[conditionCode] || WESTINGHOUSE_TABLES.conditions.D;
  const k = WESTINGHOUSE_TABLES.consistency[consistencyCode] || WESTINGHOUSE_TABLES.consistency.D;

  const adjustment = s.val + e.val + c.val + k.val;
  const ratingFactor = 1 + adjustment;
  const ratingPct = ratingFactor * 100;
  const allow = Math.max(0, Number(allowancePct) || 0) / 100;
  const isFactor = String(allowanceMethod || 'STANDARD').toUpperCase() === 'ALLOWANCE_FACTOR';
  const normalTime = ot * ratingFactor;
  const standardTime = isFactor ? normalTime / (1 - allow) : normalTime * (1 + allow);
  const outputPerHour = standardTime > 0 ? 60 / standardTime : 0;

  const stepStrings = [
    `Westinghouse ratings: Skill ${s.label} (${s.val >= 0 ? '+' : ''}${s.val}), Effort ${e.label} (${e.val >= 0 ? '+' : ''}${e.val}), Conditions ${c.label} (${c.val >= 0 ? '+' : ''}${c.val}), Consistency ${k.label} (${k.val >= 0 ? '+' : ''}${k.val}).`,
    `Sum of adjustments = ${r4(adjustment)} → Performance Rating PR = 1 + (${r4(adjustment)}) = ${r4(ratingFactor)} (${r4(ratingPct)}%).`,
    `Normal Time: NT = OT × PR = ${ot} × ${r4(ratingFactor)} = ${r4(normalTime)} min.`,
    `Standard Time (${isFactor ? 'Allowance Factor' : 'Standard'}): ST = ${r4(standardTime)} min (${r4(outputPerHour)} units/hr).`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: WESTINGHOUSE RATING FACTORS',
      description: 'Four-factor performance leveling (Skill, Effort, Conditions, Consistency).',
      rows: [
        { param: 'Observed Time (OT)', value: `${ot} min` },
        { param: 'Skill', value: `${s.label} → ${s.val >= 0 ? '+' : ''}${s.val}` },
        { param: 'Effort', value: `${e.label} → ${e.val >= 0 ? '+' : ''}${e.val}` },
        { param: 'Conditions', value: `${c.label} → ${c.val >= 0 ? '+' : ''}${c.val}` },
        { param: 'Consistency', value: `${k.label} → ${k.val >= 0 ? '+' : ''}${k.val}` },
        { param: 'Allowance (A)', value: `${allowancePct}% (${isFactor ? 'Factor' : 'Standard'})` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: PERFORMANCE RATING, NT & ST',
      description: 'Sum the four Westinghouse point values to determine rating factor PR.',
      rows: [
        { code: 'Σ adj', label: 'Total Adjustment', formula: `${s.val} + ${e.val} + ${c.val} + ${k.val}`, value: `${adjustment >= 0 ? '+' : ''}${r4(adjustment)}` },
        { code: 'PR', label: 'Performance Rating', formula: `1 + (${r4(adjustment)})`, value: `${r4(ratingFactor)} (${r4(ratingPct)}%)` },
        { code: 'NT', label: 'Normal Time', formula: `${ot} × ${r4(ratingFactor)}`, value: `${r4(normalTime)} min` },
        { code: 'ST', label: 'Standard Time', formula: isFactor ? `${r4(normalTime)} / (1 − ${r4(allow)})` : `${r4(normalTime)} × (1 + ${r4(allow)})`, value: `${r4(standardTime)} min` },
      ],
      equations: [`PR = ${r4(ratingPct)}% · NT = ${r4(normalTime)} min · ST = ${r4(standardTime)} min`],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: WESTINGHOUSE STANDARD TIME',
      description: `Standard time is ${r4(standardTime)} min (${r4(outputPerHour)} units/hr) at PR = ${r4(ratingPct)}%.`,
      metrics: [
        { label: 'Standard Time (ST)', value: `${r4(standardTime)} min`, primary: true },
        { label: 'Rating Factor (PR)', value: `${r4(ratingPct)}%` },
        { label: 'Normal Time (NT)', value: `${r4(normalTime)} min` },
        { label: 'Output Rate', value: `${r4(outputPerHour)} u/hr` },
      ],
    },
  ];

  return {
    mode: 'WESTINGHOUSE',
    observedTime: ot,
    skillCode,
    effortCode,
    conditionCode,
    consistencyCode,
    adjustment: r4(adjustment),
    ratingFactor: r4(ratingFactor),
    ratingPct: r4(ratingPct),
    normalTime: r4(normalTime),
    standardTime: r4(standardTime),
    outputPerHour: r4(outputPerHour),
    steps,
    stepStrings,
  };
}
