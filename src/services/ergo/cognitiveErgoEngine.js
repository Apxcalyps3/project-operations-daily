/**
 * cognitiveErgoEngine.js
 * Cognitive Ergonomics solvers:
 * 1. Fitts's Law (Shannon ID, Movement Time MT, Index of Performance IP)
 * 2. Hick–Hyman Law (Entropy H, Choice Reaction Time RT)
 * 3. Signal Detection Theory (Hit Rate, False Alarm Rate, d′, criterion c, β)
 */

function r4(v) {
  return Number(Number(v).toFixed(4));
}

// Peter John Acklam's rational approximation for standard normal inverse CDF Φ⁻¹(p)
export function normSInv(pRaw) {
  const p = Math.max(1e-6, Math.min(1 - 1e-6, Number(pRaw)));
  const a = [
    -3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
    1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00,
  ];
  const b = [
    -5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
    6.680131188771972e+01, -1.328068155288572e+01,
  ];
  const c = [
    -7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
    -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00,
  ];
  const d = [
    7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
    3.754408661907416e+00,
  ];
  const plow = 0.02425;
  const phigh = 1 - plow;
  let q;
  let r;
  if (p < plow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > phigh) {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  q = p - 0.5;
  r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

export function solveFittsLaw({
  aMs = 100,
  bMs = 150,
  distanceD = 320,
  targetWidthW = 40,
} = {}) {
  const a = Number(aMs);
  const b = Number(bMs);
  const D = Number(distanceD);
  const W = Number(targetWidthW);

  if (!Number.isFinite(D) || D < 0 || !Number.isFinite(W) || W <= 0) {
    return { error: 'Distance D must be ≥ 0 and Target Width W must be > 0.' };
  }
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < 0) {
    return { error: 'Intercept a and slope b must be valid numbers (b ≥ 0).' };
  }

  const ratio = D / W + 1;
  const idBits = Math.log2(ratio);
  const mtMs = a + b * idBits;
  const ipBitsPerSec = mtMs > 0 ? idBits / (mtMs / 1000) : 0;

  const stepStrings = [
    `Shannon Index of Difficulty: ID = log₂(D / W + 1) = log₂(${D} / ${W} + 1) = log₂(${r4(ratio)}) = ${r4(idBits)} bits.`,
    `Fitts's Law Movement Time: MT = a + b × ID = ${a} + ${b} × ${r4(idBits)} = ${r4(mtMs)} ms (${r4(mtMs / 1000)} s).`,
    `Index of Performance (Throughput): IP = ID / MT(s) = ${r4(idBits)} / ${r4(mtMs / 1000)} = ${r4(ipBitsPerSec)} bits/s.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: "STEP 0: GIVEN FITTS'S LAW PARAMETERS",
      description: 'Shannon formulation parameters for rapid aimed movement.',
      rows: [
        { param: 'Intercept (a)', value: `${a} ms` },
        { param: 'Slope (b)', value: `${b} ms/bit` },
        { param: 'Movement Distance (D)', value: `${D}` },
        { param: 'Target Width (W)', value: `${W}` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: INDEX OF DIFFICULTY & MOVEMENT TIME',
      description: 'Compute Shannon ID in bits, then linear movement time and throughput.',
      rows: [
        { code: 'D/W + 1', label: 'Effective Ratio', formula: `${D} / ${W} + 1`, value: r4(ratio) },
        { code: 'ID', label: 'Index of Difficulty', formula: `log₂(${r4(ratio)})`, value: `${r4(idBits)} bits` },
        { code: 'MT', label: 'Movement Time', formula: `${a} + ${b} × ${r4(idBits)}`, value: `${r4(mtMs)} ms` },
        { code: 'IP', label: 'Throughput', formula: `${r4(idBits)} / ${r4(mtMs / 1000)} s`, value: `${r4(ipBitsPerSec)} bits/s` },
      ],
      equations: [
        `ID = log₂(D / W + 1) = ${r4(idBits)} bits`,
        `MT = a + b × ID = ${a} + ${b} × ${r4(idBits)} = ${r4(mtMs)} ms`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: "FINAL ANSWER: FITTS'S LAW PREDICTION",
      description: `Predicted movement time is ${r4(mtMs)} ms (${r4(mtMs / 1000)} s) with throughput ${r4(ipBitsPerSec)} bits/s.`,
      metrics: [
        { label: 'Movement Time (MT)', value: `${r4(mtMs)} ms`, primary: true },
        { label: 'Index of Difficulty', value: `${r4(idBits)} bits` },
        { label: 'Throughput (IP)', value: `${r4(ipBitsPerSec)} bits/s` },
        { label: 'Movement Time (s)', value: `${r4(mtMs / 1000)} s` },
      ],
    },
  ];

  return {
    mode: 'FITTS',
    aMs: a,
    bMs: b,
    distanceD: D,
    targetWidthW: W,
    idBits: r4(idBits),
    mtMs: r4(mtMs),
    mtSec: r4(mtMs / 1000),
    throughputBps: r4(ipBitsPerSec),
    steps,
    stepStrings,
  };
}

export function solveHickHyman({
  aMs = 200,
  bMs = 155,
  numChoices = 8,
  probabilities = null,
} = {}) {
  const a = Number(aMs);
  const b = Number(bMs);
  const n = Math.max(1, Math.round(Number(numChoices) || 1));

  if (!Number.isFinite(a) || !Number.isFinite(b) || b < 0) {
    return { error: 'Intercept a and slope b must be valid numbers (b ≥ 0).' };
  }

  let entropyBits = Math.log2(n);
  let usedUnequal = false;
  let probNote = `Equal probabilities assumed (pᵢ = 1/${n}): H = log₂(${n}) = ${r4(entropyBits)} bits.`;

  if (Array.isArray(probabilities) && probabilities.length > 0) {
    const clean = probabilities.map((v) => Number(v)).filter((v) => Number.isFinite(v) && v > 0);
    const sum = clean.reduce((acc, v) => acc + v, 0);
    if (clean.length > 0 && sum > 0) {
      usedUnequal = true;
      const norm = clean.map((v) => v / sum);
      entropyBits = -norm.reduce((acc, p) => acc + p * Math.log2(p), 0);
      probNote = `Shannon Entropy (normalized probabilities): H = −∑ pᵢ log₂(pᵢ) = ${r4(entropyBits)} bits.`;
    }
  }

  const rtMs = a + b * entropyBits;
  const equivChoices = r4(Math.pow(2, entropyBits));

  const stepStrings = [
    probNote,
    `Hick–Hyman Reaction Time: RT = a + b × H = ${a} + ${b} × ${r4(entropyBits)} = ${r4(rtMs)} ms (${r4(rtMs / 1000)} s).`,
    `Equally likely equivalent choice count: nₑ = 2ᴴ = ${equivChoices}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN CHOICE PARAMETERS',
      description: usedUnequal ? 'Custom stimulus probabilities normalized for Shannon entropy.' : 'Equally likely stimulus alternatives.',
      rows: [
        { param: 'Intercept (a)', value: `${a} ms` },
        { param: 'Slope (b)', value: `${b} ms/bit` },
        { param: 'Number of Choices (n)', value: String(n) },
        { param: 'Probability Mode', value: usedUnequal ? 'Unequal (Shannon Entropy)' : 'Equal (pᵢ = 1/n)' },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: STIMULUS ENTROPY & REACTION TIME',
      description: probNote,
      rows: [
        { code: 'H', label: 'Information Entropy', formula: usedUnequal ? '−∑ pᵢ log₂(pᵢ)' : `log₂(${n})`, value: `${r4(entropyBits)} bits` },
        { code: 'nₑ', label: 'Equivalent Equal Choices', formula: `2ᴴ`, value: String(equivChoices) },
        { code: 'RT', label: 'Choice Reaction Time', formula: `${a} + ${b} × ${r4(entropyBits)}`, value: `${r4(rtMs)} ms` },
      ],
      equations: [
        `RT = a + b × H = ${a} + ${b} × ${r4(entropyBits)} = ${r4(rtMs)} ms`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: HICK–HYMAN REACTION TIME',
      description: `Predicted choice reaction time is ${r4(rtMs)} ms (${r4(rtMs / 1000)} s) at ${r4(entropyBits)} bits of entropy.`,
      metrics: [
        { label: 'Reaction Time (RT)', value: `${r4(rtMs)} ms`, primary: true },
        { label: 'Entropy (H)', value: `${r4(entropyBits)} bits` },
        { label: 'Equivalent Choices', value: String(equivChoices) },
        { label: 'Reaction Time (s)', value: `${r4(rtMs / 1000)} s` },
      ],
    },
  ];

  return {
    mode: 'HICK',
    aMs: a,
    bMs: b,
    numChoices: n,
    usedUnequal,
    entropyBits: r4(entropyBits),
    rtMs: r4(rtMs),
    rtSec: r4(rtMs / 1000),
    steps,
    stepStrings,
  };
}

export function solveSignalDetection({
  hits = 42,
  misses = 8,
  falseAlarms = 6,
  correctRejections = 44,
} = {}) {
  const Hn = Math.max(0, Number(hits) || 0);
  const Mn = Math.max(0, Number(misses) || 0);
  const Fn = Math.max(0, Number(falseAlarms) || 0);
  const Cn = Math.max(0, Number(correctRejections) || 0);

  const signalTotal = Hn + Mn;
  const noiseTotal = Fn + Cn;
  if (signalTotal <= 0 || noiseTotal <= 0) {
    return { error: 'Signal trials (Hits + Misses) and Noise trials (FA + CR) must both be > 0.' };
  }

  let hitRate = Hn / signalTotal;
  let faRate = Fn / noiseTotal;
  let corrected = false;
  if (hitRate === 0 || hitRate === 1 || faRate === 0 || faRate === 1) {
    // Log-linear Hautus correction for boundary rates
    hitRate = (Hn + 0.5) / (signalTotal + 1);
    faRate = (Fn + 0.5) / (noiseTotal + 1);
    corrected = true;
  }

  const zH = normSInv(hitRate);
  const zFA = normSInv(faRate);
  const dPrime = zH - zFA;
  const criterionC = -0.5 * (zH + zFA);
  const beta = Math.exp(-0.5 * (zH * zH - zFA * zFA));
  const accuracyPct = ((Hn + Cn) / (signalTotal + noiseTotal)) * 100;

  let biasLabel = 'Neutral (Unbiased)';
  if (criterionC > 0.1) biasLabel = 'Conservative (avoids False Alarms)';
  else if (criterionC < -0.1) biasLabel = 'Liberal (avoids Misses)';

  const stepStrings = [
    `Signal trials = ${signalTotal}, Noise trials = ${noiseTotal}${corrected ? ' (Hautus +0.5/+1 edge correction applied)' : ''}.`,
    `Hit Rate H = ${r4(hitRate)} → z(H) = ${r4(zH)}.`,
    `False Alarm Rate FA = ${r4(faRate)} → z(FA) = ${r4(zFA)}.`,
    `Sensitivity: d′ = z(H) − z(FA) = ${r4(zH)} − (${r4(zFA)}) = ${r4(dPrime)}.`,
    `Response Criterion: c = −0.5[z(H) + z(FA)] = ${r4(criterionC)} (${biasLabel}).`,
    `Likelihood Ratio: β = exp(−0.5[z(H)² − z(FA)²]) = ${r4(beta)}.`,
    `Overall Accuracy = (${Hn} + ${Cn}) / ${signalTotal + noiseTotal} = ${r4(accuracyPct)}%.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN SIGNAL DETECTION MATRIX',
      description: corrected ? 'Hautus +0.5/+1 log-linear edge correction applied for boundary 0 or 1 rate.' : '2×2 confusion matrix counts across Signal and Noise trials.',
      rows: [
        { param: 'Hits (Signal Present, "Yes")', value: String(Hn) },
        { param: 'Misses (Signal Present, "No")', value: String(Mn) },
        { param: 'False Alarms (Noise Only, "Yes")', value: String(Fn) },
        { param: 'Correct Rejections (Noise Only, "No")', value: String(Cn) },
        { param: 'Signal / Noise Totals', value: `${signalTotal} / ${noiseTotal}` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: RATES, Z-SCORES & INDICES',
      description: 'Convert Hit and False Alarm probabilities via inverse standard normal Φ⁻¹.',
      rows: [
        { code: 'H', label: 'Hit Rate', formula: `${Hn} / ${signalTotal}${corrected ? ' (corrected)' : ''}`, value: r4(hitRate) },
        { code: 'FA', label: 'False Alarm Rate', formula: `${Fn} / ${noiseTotal}${corrected ? ' (corrected)' : ''}`, value: r4(faRate) },
        { code: 'z(H)', label: 'Normal Quantile of H', formula: `Φ⁻¹(${r4(hitRate)})`, value: r4(zH) },
        { code: 'z(FA)', label: 'Normal Quantile of FA', formula: `Φ⁻¹(${r4(faRate)})`, value: r4(zFA) },
        { code: 'd′', label: 'Sensitivity', formula: `${r4(zH)} − (${r4(zFA)})`, value: r4(dPrime) },
        { code: 'c', label: 'Response Criterion', formula: `−0.5 × [${r4(zH)} + (${r4(zFA)})]`, value: r4(criterionC) },
        { code: 'β', label: 'Likelihood Ratio', formula: 'exp(−0.5[z(H)² − z(FA)²])', value: r4(beta) },
      ],
      equations: [
        `d′ = z(H) − z(FA) = ${r4(dPrime)}`,
        `c = −0.5[z(H) + z(FA)] = ${r4(criterionC)}`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: SENSITIVITY & RESPONSE BIAS',
      description: `Observer bias classification: ${biasLabel}.`,
      metrics: [
        { label: 'Sensitivity (d′)', value: String(r4(dPrime)), primary: true },
        { label: 'Criterion (c)', value: String(r4(criterionC)) },
        { label: 'Likelihood Ratio (β)', value: String(r4(beta)) },
        { label: 'Accuracy', value: `${r4(accuracyPct)}%` },
      ],
      biasLabel,
    },
  ];

  return {
    mode: 'SDT',
    hits: Hn,
    misses: Mn,
    falseAlarms: Fn,
    correctRejections: Cn,
    hitRate: r4(hitRate),
    faRate: r4(faRate),
    zH: r4(zH),
    zFA: r4(zFA),
    dPrime: r4(dPrime),
    criterionC: r4(criterionC),
    beta: r4(beta),
    accuracyPct: r4(accuracyPct),
    biasLabel,
    corrected,
    steps,
    stepStrings,
  };
}

/* ============================================================
   4. NASA-TLX Workload Assessment (Raw & Weighted 15-Pair)
   ============================================================ */
export const NASA_TLX_DIMENSIONS = [
  { key: 'mental', label: 'Mental Demand' },
  { key: 'physical', label: 'Physical Demand' },
  { key: 'temporal', label: 'Temporal Demand' },
  { key: 'performance', label: 'Performance' },
  { key: 'effort', label: 'Effort' },
  { key: 'frustration', label: 'Frustration' },
];

export function solveNasaTlx({
  modeType = 'WEIGHTED',
  ratings = { mental: 75, physical: 30, temporal: 65, performance: 40, effort: 70, frustration: 50 },
  weights = { mental: 4, physical: 1, temporal: 3, performance: 2, effort: 3, frustration: 2 },
} = {}) {
  const isWeighted = String(modeType || 'WEIGHTED').toUpperCase() === 'WEIGHTED';
  const cleanRatings = {};
  const cleanWeights = {};
  let ratingSum = 0;
  let weightSum = 0;

  NASA_TLX_DIMENSIONS.forEach(({ key }) => {
    const rVal = Math.max(0, Math.min(100, Number(ratings?.[key] ?? 0) || 0));
    const wVal = Math.max(0, Number(weights?.[key] ?? 0) || 0);
    cleanRatings[key] = rVal;
    cleanWeights[key] = wVal;
    ratingSum += rVal;
    weightSum += wVal;
  });

  const rawScore = ratingSum / 6;
  const effWeightSum = weightSum > 0 ? weightSum : 15;
  const weightedProducts = NASA_TLX_DIMENSIONS.map(({ key, label }) => {
    const w = weightSum > 0 ? cleanWeights[key] : 2.5;
    const prod = cleanRatings[key] * w;
    return {
      key,
      label,
      rating: cleanRatings[key],
      weight: w,
      product: r4(prod),
      pctShare: 0,
    };
  });
  const totalProduct = weightedProducts.reduce((acc, d) => acc + d.product, 0);
  const weightedScore = totalProduct / effWeightSum;
  weightedProducts.forEach((d) => {
    d.pctShare = totalProduct > 0 ? r4((d.product / totalProduct) * 100) : 0;
  });

  const activeScore = isWeighted ? weightedScore : rawScore;
  let band = 'LOW WORKLOAD (≤ 30)';
  let riskCode = 'SAFE';
  if (activeScore >= 75) {
    band = 'VERY HIGH WORKLOAD (≥ 75)';
    riskCode = 'HIGH';
  } else if (activeScore >= 50) {
    band = 'HIGH WORKLOAD (50–74)';
    riskCode = 'ELEVATED';
  } else if (activeScore > 30) {
    band = 'MODERATE WORKLOAD (31–49)';
    riskCode = 'SAFE';
  }

  const stepStrings = [
    `NASA-TLX mode: ${isWeighted ? 'Weighted (15-Pairwise Tally)' : 'Raw TLX (Unweighted Mean)'}.`,
    `Raw TLX = (${NASA_TLX_DIMENSIONS.map((d) => cleanRatings[d.key]).join(' + ')}) / 6 = ${r4(rawScore)}.`,
    ...(isWeighted
      ? [`Weighted TLX = Σ(rᵢ · wᵢ) / ${r4(effWeightSum)} = ${r4(totalProduct)} / ${r4(effWeightSum)} = ${r4(weightedScore)}.`]
      : []),
    `Workload Classification: ${band}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN NASA-TLX SUBSCALES',
      description: 'Ratings (0–100; note Performance is inverted: 0 = Perfect, 100 = Failure) and pairwise weights.',
      rows: NASA_TLX_DIMENSIONS.map((d) => ({
        param: d.label,
        value: isWeighted ? `Rating ${cleanRatings[d.key]} · Weight ${cleanWeights[d.key]}` : `Rating ${cleanRatings[d.key]}`,
      })),
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: RAW & WEIGHTED CONTRIBUTION BREAKDOWN',
      description: 'Compute each subscale product and share of total workload.',
      tableHeaders: ['SUBSCALE', 'RATING (rᵢ)', 'WEIGHT (wᵢ)', 'PRODUCT (rᵢ·wᵢ)', 'SHARE %'],
      tableRows: weightedProducts.map((d) => [d.label, d.rating, d.weight, d.product, `${d.pctShare}%`]),
      equations: [
        `Raw TLX = ${r4(rawScore)}`,
        `Weighted TLX = ${r4(totalProduct)} / ${r4(effWeightSum)} = ${r4(weightedScore)}`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: NASA-TLX WORKLOAD SCORE',
      description: band,
      metrics: [
        { label: isWeighted ? 'Weighted TLX' : 'Raw TLX', value: `${r4(activeScore)}`, primary: true, tone: riskCode === 'HIGH' ? 'danger' : riskCode === 'ELEVATED' ? 'warning' : 'success' },
        { label: 'Raw TLX (Mean)', value: `${r4(rawScore)}` },
        { label: 'Weighted Sum', value: `${r4(totalProduct)}` },
        { label: 'Weight Total', value: `${r4(effWeightSum)}` },
      ],
      riskCode,
      band,
    },
  ];

  return {
    mode: 'NASA_TLX',
    modeType: isWeighted ? 'WEIGHTED' : 'RAW',
    ratings: cleanRatings,
    weights: cleanWeights,
    dimensions: weightedProducts,
    rawScore: r4(rawScore),
    weightedScore: r4(weightedScore),
    activeScore: r4(activeScore),
    weightSum: r4(effWeightSum),
    riskCode,
    band,
    steps,
    stepStrings,
  };
}

/* ============================================================
   5. Human Reliability Analysis (THERP)
   ============================================================ */
export function solveTherp({
  structure = 'SERIES',
  recoveryFactor = 1.0,
  hepTasks = [
    { name: 'Read Gauge', hep: 0.01 },
    { name: 'Select Valve', hep: 0.005 },
    { name: 'Verify Setpoint', hep: 0.02 },
  ],
} = {}) {
  const list = Array.isArray(hepTasks) ? hepTasks : [];
  if (list.length === 0) {
    return { error: 'Add at least one human task with an HEP value (0–1).' };
  }
  const isParallel = String(structure || 'SERIES').toUpperCase() === 'PARALLEL';
  const rf = Math.max(0, Math.min(1, Number(recoveryFactor) || 1));

  const tasks = list.map((t, idx) => {
    const hep = Math.max(0, Math.min(1, Number(t.hep) || 0));
    return {
      idx: idx + 1,
      name: String(t.name || `Task ${idx + 1}`),
      hep: r4(hep),
      reliability: r4(1 - hep),
    };
  });

  const baseReliability = isParallel
    ? 1 - tasks.reduce((acc, t) => acc * t.hep, 1)
    : tasks.reduce((acc, t) => acc * t.reliability, 1);

  const baseHep = 1 - baseReliability;
  const netHep = baseHep * rf;
  const netReliability = 1 - netHep;

  const stepStrings = [
    `THERP structure: ${isParallel ? 'Parallel (redundant operators/checks)' : 'Series (all steps must succeed)'}.`,
    `Base system reliability: R = ${isParallel ? '1 − ∏ HEPᵢ' : '∏ (1 − HEPᵢ)'} = ${r4(baseReliability)} (${r4(baseReliability * 100)}%).`,
    `Base system error probability: HEP = 1 − R = ${r4(baseHep)}.`,
    `With recovery factor (${rf}): Net HEP = ${r4(netHep)}, Net Reliability = ${r4(netReliability)} (${r4(netReliability * 100)}%).`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN THERP TASK HEPs',
      description: `Human-machine system modeled in ${isParallel ? 'PARALLEL' : 'SERIES'} with recovery factor ${rf}.`,
      rows: tasks.map((t) => ({ param: t.name, value: `HEP = ${t.hep} · R = ${t.reliability}` })),
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: SYSTEM RELIABILITY & RECOVERY ADJUSTMENT',
      description: isParallel ? 'Failure occurs only if all redundant tasks fail.' : 'Success requires every task in sequence to succeed.',
      tableHeaders: ['#', 'TASK', 'HEP', 'RELIABILITY (1 − HEP)'],
      tableRows: tasks.map((t) => [t.idx, t.name, t.hep, t.reliability]),
      equations: [
        isParallel ? `R base = 1 − ∏ HEPᵢ = ${r4(baseReliability)}` : `R base = ∏ (1 − HEPᵢ) = ${r4(baseReliability)}`,
        `HEP net = ${r4(baseHep)} × ${rf} = ${r4(netHep)}`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: HUMAN-MACHINE RELIABILITY',
      description: `Net system reliability is ${r4(netReliability * 100)}% (net error probability ${r4(netHep)}).`,
      metrics: [
        { label: 'Net Reliability', value: `${r4(netReliability * 100)}%`, primary: true },
        { label: 'Net HEP', value: String(r4(netHep)) },
        { label: 'Base Reliability', value: `${r4(baseReliability * 100)}%` },
        { label: 'Base HEP', value: String(r4(baseHep)) },
      ],
    },
  ];

  return {
    mode: 'THERP',
    structure: isParallel ? 'PARALLEL' : 'SERIES',
    recoveryFactor: rf,
    tasks,
    baseReliability: r4(baseReliability),
    baseHep: r4(baseHep),
    netHep: r4(netHep),
    netReliability: r4(netReliability),
    steps,
    stepStrings,
  };
}

/* ============================================================
   6. Psychophysics & Legibility (Weber–Fechner, Stevens, Visual Angle)
   ============================================================ */
export function solvePsychophysics({
  subMode = 'WEBER',
  baseIntensity = 100,
  weberK = 0.02,
  stevensK = 1.0,
  stevensN = 0.67,
  viewingDistMm = 600,
  visualAngleArcMin = 18,
  charHeightMm = null,
} = {}) {
  const sm = String(subMode || 'WEBER').toUpperCase();

  if (sm === 'STEVENS') {
    const I = Math.max(0.0001, Number(baseIntensity) || 100);
    const k = Math.max(0.0001, Number(stevensK) || 1);
    const n = Number(stevensN);
    const psi = k * Math.pow(I, n);
    const stepStrings = [
      `Stevens's Power Law: ψ = k · Iⁿ.`,
      `Substitute k = ${k}, I = ${I}, n = ${n}: ψ = ${r4(psi)}.`,
      n < 1 ? 'Exponent n < 1 indicates response compression (e.g., loudness, brightness).' : n > 1 ? 'Exponent n > 1 indicates response expansion (e.g., electric shock, heaviness).' : 'Exponent n = 1 indicates linear perception (e.g., apparent length).',
    ];
    return {
      mode: 'PSYCHOPHYSICS',
      subMode: 'STEVENS',
      baseIntensity: I,
      stevensK: k,
      stevensN: n,
      psi: r4(psi),
      steps: [
        { stepIndex: 0, type: 'GIVEN', title: "STEP 0: STEVENS'S POWER LAW INPUTS", description: 'Perceived magnitude scaling.', rows: [{ param: 'Physical Intensity (I)', value: String(I) }, { param: 'Scaling Constant (k)', value: String(k) }, { param: 'Modality Exponent (n)', value: String(n) }] },
        { stepIndex: 1, type: 'COMPUTATION', title: 'STEP 1: PERCEIVED MAGNITUDE', description: stepStrings[2], rows: [{ code: 'ψ', label: 'Perceived Magnitude', formula: `${k} × ${I}ⁿ`, value: String(r4(psi)) }], equations: [`ψ = k · Iⁿ = ${r4(psi)}`] },
        { stepIndex: 2, type: 'FINAL_ANSWER', title: "FINAL ANSWER: STEVENS'S LAW", description: stepStrings[2], metrics: [{ label: 'Perceived ψ', value: String(r4(psi)), primary: true }, { label: 'Exponent (n)', value: String(n) }] },
      ],
      stepStrings,
    };
  }

  if (sm === 'VISUAL_ANGLE') {
    const D = Math.max(1, Number(viewingDistMm) || 600);
    const hasHeight = charHeightMm !== null && charHeightMm !== '' && Number(charHeightMm) > 0;
    let angleArcMin = Number(visualAngleArcMin) || 18;
    let H = 2 * D * Math.tan(((angleArcMin / 60) * Math.PI) / 360);
    if (hasHeight) {
      H = Number(charHeightMm);
      angleArcMin = ((2 * Math.atan(H / (2 * D)) * 180) / Math.PI) * 60;
    }
    const minRecommendedMm = 2 * D * Math.tan(((16 / 60) * Math.PI) / 360);
    const legible = angleArcMin >= 16;
    const stepStrings = [
      `Viewing Distance D = ${D} mm.`,
      hasHeight
        ? `Visual Angle: θ = 2 arctan(H / 2D) = ${r4(angleArcMin)} arcmin for H = ${H} mm.`
        : `Character Height: H = 2D tan(θ / 2) = ${r4(H)} mm for θ = ${angleArcMin} arcmin.`,
      `Minimum legibility guideline (16 arcmin): H min = ${r4(minRecommendedMm)} mm → ${legible ? 'LEGIBLE' : 'TOO SMALL'}.`,
    ];
    return {
      mode: 'PSYCHOPHYSICS',
      subMode: 'VISUAL_ANGLE',
      viewingDistMm: D,
      visualAngleArcMin: r4(angleArcMin),
      charHeightMm: r4(H),
      minRecommendedMm: r4(minRecommendedMm),
      legible,
      steps: [
        { stepIndex: 0, type: 'GIVEN', title: 'STEP 0: VISUAL ANGLE INPUTS', description: 'Display legibility sizing.', rows: [{ param: 'Viewing Distance (D)', value: `${D} mm` }, { param: hasHeight ? 'Character Height (H)' : 'Target Visual Angle (θ)', value: hasHeight ? `${H} mm` : `${angleArcMin} arcmin` }] },
        { stepIndex: 1, type: 'COMPUTATION', title: 'STEP 1: TRIGONOMETRIC SIZING', description: 'Minimum recommended character height uses 16–20 arcmin.', rows: [{ code: 'H', label: 'Character Height', formula: '2D tan(θ / 2)', value: `${r4(H)} mm` }, { code: 'θ', label: 'Visual Angle', formula: '2 arctan(H / 2D)', value: `${r4(angleArcMin)} arcmin` }, { code: 'H min', label: 'Min @ 16 arcmin', formula: 'ISO/HF guideline', value: `${r4(minRecommendedMm)} mm` }], equations: [`H = 2D tan(θ / 2) = ${r4(H)} mm`] },
        { stepIndex: 2, type: 'FINAL_ANSWER', title: 'FINAL ANSWER: LEGIBILITY CHECK', description: legible ? 'Meets 16 arcmin minimum legibility guideline.' : 'Increase height or reduce viewing distance.', metrics: [{ label: 'Character Height', value: `${r4(H)} mm`, primary: true }, { label: 'Visual Angle', value: `${r4(angleArcMin)} arcmin`, tone: legible ? 'success' : 'warning' }, { label: 'Min @ 16 arcmin', value: `${r4(minRecommendedMm)} mm` }] },
      ],
      stepStrings,
    };
  }

  // WEBER-FECHNER
  const I = Math.max(0.0001, Number(baseIntensity) || 100);
  const k = Math.max(0.0001, Number(weberK) || 0.02);
  const deltaI = k * I;
  const nextI = I + deltaI;
  const stepStrings = [
    `Weber–Fechner Law: ΔI / I = k → JND (ΔI) = k · I.`,
    `Substitute k = ${k}, I = ${I}: ΔI = ${k} × ${I} = ${r4(deltaI)}.`,
    `Next just-noticeable stimulus level: I + ΔI = ${r4(nextI)}.`,
  ];
  return {
    mode: 'PSYCHOPHYSICS',
    subMode: 'WEBER',
    baseIntensity: I,
    weberK: k,
    deltaI: r4(deltaI),
    nextIntensity: r4(nextI),
    steps: [
      { stepIndex: 0, type: 'GIVEN', title: 'STEP 0: WEBER–FECHNER INPUTS', description: 'Just-Noticeable Difference (JND) calculation.', rows: [{ param: 'Base Stimulus Intensity (I)', value: String(I) }, { param: 'Weber Fraction (k)', value: String(k) }] },
      { stepIndex: 1, type: 'COMPUTATION', title: 'STEP 1: JUST-NOTICEABLE DIFFERENCE', description: 'Minimum detectable change proportional to background intensity.', rows: [{ code: 'ΔI', label: 'Just-Noticeable Diff (JND)', formula: `${k} × ${I}`, value: String(r4(deltaI)) }, { code: 'I + ΔI', label: 'Next Detectable Level', formula: `${I} + ${r4(deltaI)}`, value: String(r4(nextI)) }], equations: [`ΔI = k · I = ${r4(deltaI)}`] },
      { stepIndex: 2, type: 'FINAL_ANSWER', title: 'FINAL ANSWER: WEBER–FECHNER JND', description: `Minimum noticeable change is ${r4(deltaI)} units.`, metrics: [{ label: 'JND (ΔI)', value: String(r4(deltaI)), primary: true }, { label: 'Next Level', value: String(r4(nextI)) }] },
    ],
    stepStrings,
  };
}
