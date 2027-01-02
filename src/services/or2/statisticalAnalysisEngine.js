/**
 * statisticalAnalysisEngine.js
 * Pure JavaScript statistical inference engine for Project Operations Daily v7.0.0 (STAT · OPRE).
 *
 * Modes:
 *  1. DESCRIPTIVE   — Descriptive statistics, five-number summary, skewness, kurtosis, outliers, t-CI
 *  2. COMBINATORICS — Permutations (nPr), Combinations (nCr), Fundamental Counting Principle (IE/OR)
 *  3. BAYES         — Conditional probability, Law of Total Probability & Bayes' Posterior Updating Table
 *  4. DISTRIBUTION  — Normal, t, χ², Exponential, Uniform, Binomial, Poisson, Geometric, Hypergeometric
 *  5. HYPOTHESIS    — 1-sample t/Z, 2-sample t (Welch/Pooled), paired t, 1/2-prop Z, χ² GoF & Independence
 *  6. CORRELATION   — Pearson r, Spearman ρ, Simple OLS + ANOVA + CI/PI, Multiple OLS (2–4 predictors)
 *  7. NONPARAMETRIC — Sign test, Wilcoxon Signed-Rank, Mann–Whitney U, Kruskal–Wallis H
 *  8. FITTING       — χ² GoF, Kolmogorov–Smirnov, Anderson–Darling, Auto Best-Fit
 */

import {
  studentTPValue,
  inverseStudentT,
  fUpperTailPValue,
} from '../om/sixSigmaEngine.js';

/* ───────────────────────── Numerical Helpers ───────────────────────── */

const LOG_SQRT_2PI = 0.5 * Math.log(2 * Math.PI);

function logGamma(z) {
  const c = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const y = z - 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < c.length; i += 1) {
    x += c[i] / (y + i + 1);
  }
  const t = y + c.length - 0.5;
  return LOG_SQRT_2PI + (y + 0.5) * Math.log(t) - t + Math.log(x);
}

function logFactorial(n) {
  if (n < 0) return NaN;
  if (n <= 1) return 0;
  return logGamma(n + 1);
}

function logChoose(n, k) {
  if (k < 0 || k > n) return -Infinity;
  return logFactorial(n) - logFactorial(k) - logFactorial(n - k);
}

function erf(x) {
  const sign = x < 0 ? -1 : 1;
  const z = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * z);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
  return sign * (1 - poly * Math.exp(-z * z));
}

export function normalPdf(x, mu = 0, sigma = 1) {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

export function normalCdf(x, mu = 0, sigma = 1) {
  return 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
}

/** Peter Acklam's rational approximation to the inverse standard normal CDF. */
export function inverseNormal(p) {
  if (!(p > 0 && p < 1)) throw new Error('Probability p must be strictly between 0 and 1.');
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}

/** Upper regularized incomplete gamma function Q(a, x) = Γ(a, x) / Γ(a). */
function gammaQ(a, x) {
  if (x <= 0) return 1;
  if (a <= 0) return NaN;
  const g = logGamma(a);
  if (x < a + 1) {
    let ap = a;
    let term = 1 / a;
    let sum = term;
    for (let i = 0; i < 300; i += 1) {
      ap += 1;
      term *= x / ap;
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-14) break;
    }
    const p = sum * Math.exp(-x + a * Math.log(x) - g);
    return Math.max(0, Math.min(1, 1 - p));
  }
  let b = x + 1 - a;
  let c = 1e30;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 300; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = b + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-14) break;
  }
  return Math.max(0, Math.min(1, Math.exp(-x + a * Math.log(x) - g) * h));
}

export function chiSquareUpperP(stat, df) {
  if (!Number.isFinite(stat) || df <= 0) return NaN;
  if (stat <= 0) return 1;
  return gammaQ(df / 2, stat / 2);
}

export function chiSquarePdf(x, df) {
  if (x < 0 || df <= 0) return 0;
  if (x === 0) return df < 2 ? Infinity : df === 2 ? 0.5 : 0;
  const k = df / 2;
  return Math.exp((k - 1) * Math.log(x) - x / 2 - k * Math.log(2) - logGamma(k));
}

export function inverseChiSquare(upperTailProb, df) {
  if (!(upperTailProb > 0 && upperTailProb < 1) || df <= 0) {
    throw new Error('Upper-tail probability must be in (0, 1) and df > 0.');
  }
  let lo = 0;
  let hi = Math.max(20, df + 10 * Math.sqrt(2 * df));
  while (chiSquareUpperP(hi, df) > upperTailProb && hi < 1e6) hi *= 2;
  for (let i = 0; i < 90; i += 1) {
    const mid = (lo + hi) / 2;
    if (chiSquareUpperP(mid, df) > upperTailProb) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function studentTPdf(t, df) {
  const num = logGamma((df + 1) / 2) - logGamma(df / 2);
  return Math.exp(num - 0.5 * Math.log(df * Math.PI) - ((df + 1) / 2) * Math.log(1 + (t * t) / df));
}

function studentTCdfVal(t, df) {
  if (t === 0) return 0.5;
  const twoTail = studentTPValue(Math.abs(t), df, 'TWO_TAILED');
  return t > 0 ? 1 - twoTail / 2 : twoTail / 2;
}

/** Kolmogorov-Smirnov p-value with Stephens finite-sample adjustment. */
function ksPValue(d, n) {
  if (!Number.isFinite(d) || d <= 0) return 1;
  if (d >= 1) return 0;
  const sq = Math.sqrt(n);
  const lam = (sq + 0.12 + 0.11 / sq) * d;
  if (lam <= 0.15) return 1;
  let sum = 0;
  for (let k = 1; k <= 100; k += 1) {
    const term = 2 * (k % 2 === 1 ? 1 : -1) * Math.exp(-2 * k * k * lam * lam);
    sum += term;
    if (Math.abs(term) < 1e-12) break;
  }
  return Math.max(0, Math.min(1, sum));
}

/** D'Agostino-Stephens Anderson-Darling p-value for normality (estimated mean & SD). */
function adNormalityPValue(a2, n) {
  const aStar = a2 * (1 + 0.75 / n + 2.25 / (n * n));
  let p;
  if (aStar >= 0.6) p = Math.exp(1.2937 - 5.709 * aStar + 0.0186 * aStar * aStar);
  else if (aStar > 0.34) p = Math.exp(0.9177 - 4.279 * aStar - 1.38 * aStar * aStar);
  else if (aStar > 0.2) p = 1 - Math.exp(-8.318 + 42.796 * aStar - 59.938 * aStar * aStar);
  else p = 1 - Math.exp(-13.436 + 101.14 * aStar - 223.73 * aStar * aStar);
  return { aStar, pValue: Math.max(0, Math.min(1, p)) };
}

function fmt(v, d = 4) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return Number(n.toFixed(d)).toString();
}

function assertFinite(v, label) {
  if (!Number.isFinite(v)) {
    throw new Error(`Computed ${label} is not finite. Check that your inputs are valid and non-degenerate.`);
  }
  return v;
}

function mean(arr) {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function sumSquares(arr, center = mean(arr)) {
  return arr.reduce((s, x) => s + (x - center) ** 2, 0);
}

function variance(arr, sample = true) {
  const denom = sample ? arr.length - 1 : arr.length;
  return sumSquares(arr) / Math.max(1, denom);
}

function assertData(data, minLen = 2, label = 'observations') {
  const values = (Array.isArray(data) ? data : []).map(Number);
  if (values.length < minLen || values.some((v) => !Number.isFinite(v))) {
    throw new Error(`Enter at least ${minLen} finite numeric ${label}.`);
  }
  return values;
}

function quantile(sorted, q) {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (base + 1 < sorted.length) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function averageRanks(values) {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array(values.length);
  const tieGroups = [];
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) j += 1;
    const avg = (i + j) / 2 + 1;
    const count = j - i + 1;
    if (count > 1) tieGroups.push(count);
    for (let k = i; k <= j; k += 1) ranks[indexed[k].i] = avg;
    i = j + 1;
  }
  return { ranks, tieGroups };
}

function normalTailP(z, tail = 'TWO_TAILED') {
  const cdf = normalCdf(z);
  const normTail = String(tail || 'TWO_TAILED').toUpperCase();
  if (normTail === 'RIGHT_TAILED' || normTail === 'RIGHT') return Math.max(0, Math.min(1, 1 - cdf));
  if (normTail === 'LEFT_TAILED' || normTail === 'LEFT') return Math.max(0, Math.min(1, cdf));
  return Math.max(0, Math.min(1, 2 * Math.min(cdf, 1 - cdf)));
}

function normalizeTail(tail) {
  const up = String(tail || 'TWO_TAILED').toUpperCase();
  if (up.startsWith('L')) return 'LEFT_TAILED';
  if (up.startsWith('R')) return 'RIGHT_TAILED';
  return 'TWO_TAILED';
}

function invertMatrix(matrix) {
  const n = matrix.length;
  const aug = matrix.map((row, i) => [
    ...row.map(Number),
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  for (let col = 0; col < n; col += 1) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivotRow][col])) pivotRow = r;
    }
    if (Math.abs(aug[pivotRow][col]) < 1e-12) {
      throw new Error('Design matrix is singular or collinear (cannot invert XᵀX). Adjust predictor values.');
    }
    [aug[col], aug[pivotRow]] = [aug[pivotRow], aug[col]];
    const pivot = aug[col][col];
    for (let c = 0; c < 2 * n; c += 1) aug[col][c] /= pivot;
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = aug[r][col];
      for (let c = 0; c < 2 * n; c += 1) aug[r][c] -= factor * aug[col][c];
    }
  }
  return aug.map((row) => row.slice(n));
}

function makeSteps(...items) {
  return items.filter(Boolean);
}

/* ───────────────────────── Mode 1: Descriptive Stats ───────────────────────── */

export function descriptiveStats(data, confidence = 0.95) {
  const x = assertData(data, 2, 'observations');
  const conf = Number(confidence);
  if (!(conf > 0 && conf < 1)) throw new Error('Confidence level must be between 0 and 1 (e.g., 0.95).');

  const n = x.length;
  const sorted = [...x].sort((a, b) => a - b);
  const m = mean(x);
  const ss = sumSquares(x, m);
  const sVar = ss / (n - 1);
  const pVar = ss / n;
  const sSd = Math.sqrt(sVar);
  const pSd = Math.sqrt(pVar);
  const se = sSd / Math.sqrt(n);
  const median = quantile(sorted, 0.5);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const min = sorted[0];
  const max = sorted[n - 1];
  const range = max - min;

  // Modes
  const freq = new Map();
  for (const v of x) freq.set(v, (freq.get(v) || 0) + 1);
  let maxFreq = 0;
  for (const c of freq.values()) if (c > maxFreq) maxFreq = c;
  const modes = maxFreq > 1 ? [...freq.entries()].filter(([, c]) => c === maxFreq).map(([v]) => v).sort((a, b) => a - b) : [];

  // Coefficient of Variation (%)
  const cv = m !== 0 ? (sSd / Math.abs(m)) * 100 : null;

  // Sample skewness & excess kurtosis
  let skewness = null;
  let kurtosis = null;
  if (n >= 3 && sSd > 0) {
    const m3 = x.reduce((acc, v) => acc + ((v - m) / sSd) ** 3, 0);
    skewness = (n / ((n - 1) * (n - 2))) * m3;
  }
  if (n >= 4 && sSd > 0) {
    const m4 = x.reduce((acc, v) => acc + ((v - m) / sSd) ** 4, 0);
    kurtosis =
      ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * m4 -
      (3 * (n - 1) ** 2) / ((n - 2) * (n - 3));
  }

  // IQR outliers
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const outliers = sorted.filter((v) => v < lowerFence || v > upperFence);

  // t-based Confidence Interval
  const alpha = 1 - conf;
  const df = n - 1;
  const tCrit = inverseStudentT(alpha / 2, df);
  const margin = tCrit * se;
  const ci = [m - margin, m + margin];

  const steps = makeSteps(
    {
      title: 'STEP 1 — GIVEN SAMPLE DATA',
      description: `n = ${n} observations · Confidence Level = ${fmt(conf * 100, 1)}% (α = ${fmt(alpha, 4)})`,
      type: 'GIVEN',
      rows: [
        ['Sample Size (n)', String(n)],
        ['Sorted Observations', sorted.join(', ')],
        ['Sum (Σxᵢ)', fmt(x.reduce((a, b) => a + b, 0), 4)],
      ],
    },
    {
      title: 'STEP 2 — CENTRAL TENDENCY & DISPERSION',
      description: 'Sample variance divides by (n − 1); population variance divides by n.',
      type: 'TABLE',
      rows: [
        ['Sample Mean (x̄)', fmt(m, 4)],
        ['Median (Q₂)', fmt(median, 4)],
        ['Mode(s)', modes.length ? modes.join(', ') : 'None (all unique)'],
        ['Sample Variance (s²)', fmt(sVar, 4)],
        ['Sample Std. Dev. (s)', fmt(sSd, 4)],
        ['Population Variance (σ²)', fmt(pVar, 4)],
        ['Population Std. Dev. (σ)', fmt(pSd, 4)],
        ['Standard Error (SE = s/√n)', fmt(se, 4)],
        ['Coefficient of Variation (CV)', cv !== null ? `${fmt(cv, 2)}%` : 'Undefined (x̄ = 0)'],
        ['Skewness (sample)', skewness !== null ? fmt(skewness, 4) : 'N/A (needs n≥3, s>0)'],
        ['Excess Kurtosis (sample)', kurtosis !== null ? fmt(kurtosis, 4) : 'N/A (needs n≥4, s>0)'],
      ],
    },
    {
      title: 'STEP 3 — FIVE-NUMBER SUMMARY & OUTLIERS',
      description: 'Outliers are values outside [Q₁ − 1.5·IQR, Q₃ + 1.5·IQR].',
      type: 'TABLE',
      rows: [
        ['Minimum', fmt(min, 4)],
        ['Q₁ (25th percentile)', fmt(q1, 4)],
        ['Median / Q₂ (50th)', fmt(median, 4)],
        ['Q₃ (75th percentile)', fmt(q3, 4)],
        ['Maximum', fmt(max, 4)],
        ['Range (Max − Min)', fmt(range, 4)],
        ['IQR (Q₃ − Q₁)', fmt(iqr, 4)],
        ['Tukey Fences', `[${fmt(lowerFence, 4)}, ${fmt(upperFence, 4)}]`],
        ['Detected Outliers', outliers.length ? outliers.join(', ') : 'None'],
      ],
    },
    {
      title: `FINAL ANSWER — ${fmt(conf * 100, 1)}% CONFIDENCE INTERVAL FOR μ`,
      description: `x̄ ± t(α/2, df=${df}) · (s/√n) = ${fmt(m, 4)} ± ${fmt(tCrit, 4)} × ${fmt(se, 4)}`,
      type: 'FINAL',
      rows: [
        ['t Critical (t*)', fmt(tCrit, 4)],
        ['Margin of Error (E)', fmt(margin, 4)],
        ['Lower Bound', fmt(ci[0], 4)],
        ['Upper Bound', fmt(ci[1], 4)],
      ],
    }
  );

  return {
    mode: 'DESCRIPTIVE',
    title: 'DESCRIPTIVE STATISTICS & CONFIDENCE INTERVAL',
    n,
    mean: m,
    median,
    modes,
    variance: sVar,
    sampleVariance: sVar,
    populationVariance: pVar,
    standardDeviation: sSd,
    populationStdDev: pSd,
    standardError: se,
    cv,
    skewness,
    kurtosis,
    min,
    q1,
    q3,
    iqr,
    max,
    range,
    lowerFence,
    upperFence,
    outliers,
    confidence: conf,
    df,
    tCritical: tCrit,
    marginOfError: margin,
    confidenceInterval: ci,
    metrics: [
      { label: 'SAMPLE MEAN (x̄)', value: fmt(m, 4), primary: true },
      { label: 'STD. DEV. (s)', value: fmt(sSd, 4) },
      { label: 'MEDIAN (Q₂)', value: fmt(median, 4) },
      { label: `${fmt(conf * 100, 0)}% CI`, value: `[${fmt(ci[0], 2)}, ${fmt(ci[1], 2)}]` },
    ],
    conclusion: `With ${fmt(conf * 100, 1)}% confidence, the true population mean μ lies between ${fmt(ci[0], 4)} and ${fmt(ci[1], 4)}.`,
    steps,
  };
}

/* ───────────────────────── Mode 2: Probability Distributions ───────────────────────── */

function discreteStats(dist, params) {
  const { n, p, lambda, N, K } = params;
  if (dist === 'binomial') return { mu: n * p, v: n * p * (1 - p) };
  if (dist === 'poisson') return { mu: lambda, v: lambda };
  if (dist === 'geometric') return { mu: 1 / p, v: (1 - p) / (p * p) };
  if (dist === 'hypergeometric') {
    const mu = n * (K / N);
    const v = N > 1 ? n * (K / N) * (1 - K / N) * ((N - n) / (N - 1)) : 0;
    return { mu, v };
  }
  return { mu: NaN, v: NaN };
}

function evalDiscretePmf(dist, k, params) {
  const { n, p, lambda, N, K } = params;
  if (!Number.isInteger(k)) return 0;
  if (dist === 'binomial') {
    if (k < 0 || k > n) return 0;
    if (p === 0) return k === 0 ? 1 : 0;
    if (p === 1) return k === n ? 1 : 0;
    return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }
  if (dist === 'poisson') {
    if (k < 0) return 0;
    if (lambda === 0) return k === 0 ? 1 : 0;
    return Math.exp(-lambda + k * Math.log(lambda) - logFactorial(k));
  }
  if (dist === 'geometric') {
    // Number of trials until first success (support k = 1, 2, ...)
    if (k < 1) return 0;
    if (p === 1) return k === 1 ? 1 : 0;
    return Math.exp(Math.log(p) + (k - 1) * Math.log(1 - p));
  }
  if (dist === 'hypergeometric') {
    const minK = Math.max(0, n - (N - K));
    const maxK = Math.min(n, K);
    if (k < minK || k > maxK) return 0;
    return Math.exp(logChoose(K, k) + logChoose(N - K, n - k) - logChoose(N, n));
  }
  return 0;
}

export function probabilityDistribution({
  distribution = 'normal',
  x,
  x2 = null,
  mean: mu = 0,
  sd = 1,
  df = 10,
  a = 0,
  b = 1,
  trials = 10,
  probability = 0.5,
  rate = 1,
  popSize = 50,
  popSuccess = 20,
} = {}) {
  const dist = String(distribution || 'normal').trim().toLowerCase();
  const val = Number(x);
  if (!Number.isFinite(val)) throw new Error('Provide a finite value for x.');

  const isDiscrete = ['binomial', 'poisson', 'geometric', 'hypergeometric'].includes(dist);
  let pdf;
  let cdf;
  let upperTail;
  let distMean;
  let distVar;
  let paramSummary;

  if (dist === 'normal') {
    const m = Number(mu);
    const s = Number(sd);
    if (!(s > 0)) throw new Error('Normal distribution requires standard deviation σ > 0.');
    pdf = normalPdf(val, m, s);
    cdf = normalCdf(val, m, s);
    upperTail = 1 - cdf;
    distMean = m;
    distVar = s * s;
    paramSummary = `μ = ${fmt(m, 4)}, σ = ${fmt(s, 4)}`;
  } else if (dist === 't') {
    const d = Number(df);
    if (!(d > 0)) throw new Error('Student’s t-distribution requires df > 0.');
    pdf = studentTPdf(val, d);
    cdf = studentTCdfVal(val, d);
    upperTail = 1 - cdf;
    distMean = d > 1 ? 0 : null;
    distVar = d > 2 ? d / (d - 2) : null;
    paramSummary = `df = ${fmt(d, 2)}`;
  } else if (dist === 'chisquare' || dist === 'chi-square') {
    const d = Number(df);
    if (!(d > 0)) throw new Error('Chi-square distribution requires df > 0.');
    pdf = chiSquarePdf(val, d);
    upperTail = chiSquareUpperP(val, d);
    cdf = 1 - upperTail;
    distMean = d;
    distVar = 2 * d;
    paramSummary = `df = ${fmt(d, 2)}`;
  } else if (dist === 'exponential') {
    const lam = Number(rate);
    if (!(lam > 0)) throw new Error('Exponential distribution requires rate λ > 0.');
    pdf = val < 0 ? 0 : lam * Math.exp(-lam * val);
    cdf = val < 0 ? 0 : 1 - Math.exp(-lam * val);
    upperTail = 1 - cdf;
    distMean = 1 / lam;
    distVar = 1 / (lam * lam);
    paramSummary = `λ = ${fmt(lam, 4)}`;
  } else if (dist === 'uniform') {
    const lo = Number(a);
    const hi = Number(b);
    if (!(hi > lo)) throw new Error('Uniform distribution requires b > a.');
    pdf = val < lo || val > hi ? 0 : 1 / (hi - lo);
    cdf = val <= lo ? 0 : val >= hi ? 1 : (val - lo) / (hi - lo);
    upperTail = 1 - cdf;
    distMean = (lo + hi) / 2;
    distVar = ((hi - lo) ** 2) / 12;
    paramSummary = `a = ${fmt(lo, 4)}, b = ${fmt(hi, 4)}`;
  } else if (isDiscrete) {
    const n = Number(trials);
    const p = Number(probability);
    const lam = Number(rate);
    const N = Number(popSize);
    const K = Number(popSuccess);
    const k = Math.floor(val);

    if (dist === 'binomial' && (!Number.isInteger(n) || n < 0 || !(p >= 0 && p <= 1))) {
      throw new Error('Binomial requires integer n ≥ 0 and 0 ≤ p ≤ 1.');
    }
    if (dist === 'poisson' && (!Number.isFinite(lam) || lam < 0)) {
      throw new Error('Poisson requires rate λ ≥ 0.');
    }
    if (dist === 'geometric' && !(p > 0 && p <= 1)) {
      throw new Error('Geometric requires 0 < p ≤ 1.');
    }
    if (dist === 'hypergeometric') {
      if (!Number.isInteger(N) || N < 1 || !Number.isInteger(K) || K < 0 || K > N || !Number.isInteger(n) || n < 0 || n > N) {
        throw new Error('Hypergeometric requires integers 0 ≤ K ≤ N and 0 ≤ n ≤ N (N ≥ 1).');
      }
    }

    const params = { n, p, lambda: lam, N, K };
    pdf = evalDiscretePmf(dist, k, params);
    const lowerStart = dist === 'geometric' ? 1 : 0;
    const upperBound = dist === 'binomial' ? Math.min(n, k) : dist === 'hypergeometric' ? Math.min(n, K, k) : k;
    let sum = 0;
    for (let i = lowerStart; i <= upperBound; i += 1) {
      sum += evalDiscretePmf(dist, i, params);
    }
    cdf = Math.max(0, Math.min(1, sum));
    upperTail = Math.max(0, Math.min(1, 1 - (cdf - pdf)));
    const st = discreteStats(dist, params);
    distMean = st.mu;
    distVar = st.v;
    paramSummary =
      dist === 'binomial' ? `n = ${n}, p = ${fmt(p, 4)}`
      : dist === 'poisson' ? `λ = ${fmt(lam, 4)}`
      : dist === 'geometric' ? `p = ${fmt(p, 4)} (trials to 1st success)`
      : `N = ${N}, K = ${K}, n = ${n}`;
  } else {
    throw new Error(`Unsupported distribution: ${distribution}`);
  }

  // Optional interval probability P(x ≤ X ≤ x2)
  let intervalProb = null;
  const hasX2 = x2 !== null && x2 !== '' && x2 !== undefined && Number.isFinite(Number(x2));
  if (hasX2) {
    const hi = Number(x2);
    if (hi < val) throw new Error('Interval upper bound x₂ must be ≥ x.');
    const r2 = probabilityDistribution({
      distribution: dist, x: hi, x2: null, mean: mu, sd, df, a, b, trials, probability, rate, popSize, popSuccess,
    });
    intervalProb = Math.max(0, Math.min(1, isDiscrete ? r2.cdf - (cdf - pdf) : r2.cdf - cdf));
  }

  assertFinite(cdf, 'CDF');
  assertFinite(upperTail, 'upper-tail probability');

  const safePdf = Number.isFinite(pdf) ? pdf : 0;
  const distSd = distVar !== null && Number.isFinite(distVar) ? Math.sqrt(Math.max(0, distVar)) : null;

  const steps = makeSteps(
    {
      title: 'STEP 1 — DISTRIBUTION PARAMETERS',
      description: `${dist.toUpperCase()} (${paramSummary})`,
      type: 'GIVEN',
      rows: [
        ['Distribution', dist.toUpperCase()],
        ['Type', isDiscrete ? 'Discrete (PMF)' : 'Continuous (PDF)'],
        ['Parameters', paramSummary],
        ['Evaluated Point (x)', fmt(val, 4)],
        ...(hasX2 ? [['Interval Upper (x₂)', fmt(Number(x2), 4)]] : []),
      ],
    },
    {
      title: 'FINAL ANSWER — PROBABILITIES & MOMENTS',
      description: isDiscrete
        ? 'Computed in log-gamma space to prevent factorial overflow.'
        : 'Computed via regularized incomplete gamma / beta / error functions.',
      type: 'FINAL',
      rows: [
        [isDiscrete ? 'Exact PMF P(X = x)' : 'Density PDF f(x)', Number.isFinite(pdf) ? fmt(pdf, 6) : '∞'],
        ['Lower Tail P(X ≤ x)', fmt(cdf, 6)],
        [isDiscrete ? 'Upper Tail P(X ≥ x)' : 'Upper Tail P(X ≥ x)', fmt(upperTail, 6)],
        ['Strict Upper P(X > x)', fmt(Math.max(0, 1 - cdf), 6)],
        ...(intervalProb !== null ? [['Interval P(x ≤ X ≤ x₂)', fmt(intervalProb, 6)]] : []),
        ['Expected Value E[X]', distMean !== null && Number.isFinite(distMean) ? fmt(distMean, 4) : 'Undefined'],
        ['Variance Var(X)', distVar !== null && Number.isFinite(distVar) ? fmt(distVar, 4) : 'Undefined'],
        ['Std. Dev. SD(X)', distSd !== null ? fmt(distSd, 4) : 'Undefined'],
      ],
    }
  );

  return {
    mode: 'DISTRIBUTION',
    title: `PROBABILITY DISTRIBUTION — ${dist.toUpperCase()}`,
    distribution: dist,
    isDiscrete,
    x: val,
    pdf: safePdf,
    cdf,
    upperTail,
    strictUpperTail: Math.max(0, 1 - cdf),
    intervalProb,
    mean: distMean,
    variance: distVar,
    sd: distSd,
    metrics: [
      { label: isDiscrete ? 'P(X = x)' : 'f(x)', value: fmt(safePdf, 5) },
      { label: 'P(X ≤ x)', value: fmt(cdf, 5), primary: true },
      { label: 'P(X ≥ x)', value: fmt(upperTail, 5) },
      { label: 'E[X]', value: distMean !== null && Number.isFinite(distMean) ? fmt(distMean, 3) : '—' },
    ],
    conclusion: `For X ~ ${dist.toUpperCase()}(${paramSummary}), P(X ≤ ${fmt(val, 4)}) = ${fmt(cdf, 6)} and P(X ≥ ${fmt(val, 4)}) = ${fmt(upperTail, 6)}.`,
    steps,
  };
}

/* ───────────────────────── Mode 3: Hypothesis Testing ───────────────────────── */

export function hypothesisTest({
  test = 'ONE_SAMPLE_T',
  data = [],
  data2 = [],
  mu0 = 0,
  sigma = null,
  alpha = 0.05,
  tail = 'TWO_TAILED',
  equalVariance = false,
  successes = 0,
  trials = 0,
  successes2 = 0,
  trials2 = 0,
  p0 = 0.5,
  observed = [],
  expected = [],
  contingency = [],
} = {}) {
  const testKey = String(test || 'ONE_SAMPLE_T').trim().toUpperCase();
  const a = Number(alpha);
  if (!(a > 0 && a < 1)) throw new Error('Significance level α must be between 0 and 1.');
  const tMode = normalizeTail(tail);

  let statistic;
  let pValue;
  let df = null;
  let critLabel;
  let critValue;
  let label;
  let detailRows;
  let extraTable = null;

  if (testKey === 'ONE_SAMPLE_T') {
    const x = assertData(data, 2, 'observations');
    const st = descriptiveStats(x);
    if (st.standardError === 0) throw new Error('All observations are identical (s = 0); cannot compute t-statistic.');
    statistic = (st.mean - Number(mu0)) / st.standardError;
    df = x.length - 1;
    pValue = studentTPValue(statistic, df, tMode);
    critValue = inverseStudentT(tMode === 'TWO_TAILED' ? a / 2 : a, df);
    critLabel = tMode === 'TWO_TAILED' ? `±${fmt(critValue, 4)}` : tMode === 'LEFT_TAILED' ? fmt(-critValue, 4) : fmt(critValue, 4);
    label = 'One-Sample t-Test';
    detailRows = [
      ['Sample Mean (x̄)', fmt(st.mean, 4)],
      ['Null Mean (μ₀)', fmt(mu0, 4)],
      ['Sample Std. Dev. (s)', fmt(st.standardDeviation, 4)],
      ['Standard Error (s/√n)', fmt(st.standardError, 4)],
      ['Degrees of Freedom (df)', String(df)],
    ];
  } else if (testKey === 'ONE_SAMPLE_Z') {
    const x = assertData(data, 1, 'observations');
    const sig = Number(sigma);
    if (!(sig > 0)) throw new Error('One-sample Z-test requires known population σ > 0.');
    const m = mean(x);
    const se = sig / Math.sqrt(x.length);
    statistic = (m - Number(mu0)) / se;
    pValue = normalTailP(statistic, tMode);
    critValue = inverseNormal(1 - (tMode === 'TWO_TAILED' ? a / 2 : a));
    critLabel = tMode === 'TWO_TAILED' ? `±${fmt(critValue, 4)}` : tMode === 'LEFT_TAILED' ? fmt(-critValue, 4) : fmt(critValue, 4);
    label = 'One-Sample Z-Test';
    detailRows = [
      ['Sample Mean (x̄)', fmt(m, 4)],
      ['Null Mean (μ₀)', fmt(mu0, 4)],
      ['Known σ', fmt(sig, 4)],
      ['Standard Error (σ/√n)', fmt(se, 4)],
    ];
  } else if (testKey === 'TWO_SAMPLE_T') {
    const x1 = assertData(data, 2, 'Sample 1 observations');
    const x2 = assertData(data2, 2, 'Sample 2 observations');
    const n1 = x1.length;
    const n2 = x2.length;
    const m1 = mean(x1);
    const m2 = mean(x2);
    const v1 = variance(x1);
    const v2 = variance(x2);
    if (v1 === 0 && v2 === 0) throw new Error('Both samples have zero variance; cannot compute two-sample t-statistic.');
    if (equalVariance) {
      const sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2);
      const se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
      statistic = (m1 - m2 - Number(mu0)) / se;
      df = n1 + n2 - 2;
      label = 'Two-Sample Pooled t-Test';
      detailRows = [['Pooled Variance (sₚ²)', fmt(sp2, 4)], ['Standard Error', fmt(se, 4)]];
    } else {
      const se1 = v1 / n1;
      const se2 = v2 / n2;
      const se = Math.sqrt(se1 + se2);
      statistic = (m1 - m2 - Number(mu0)) / se;
      df = ((se1 + se2) ** 2) / ((se1 * se1) / (n1 - 1) + (se2 * se2) / (n2 - 1));
      label = 'Two-Sample Welch t-Test';
      detailRows = [['Standard Error (Welch)', fmt(se, 4)]];
    }
    pValue = studentTPValue(statistic, df, tMode);
    critValue = inverseStudentT(tMode === 'TWO_TAILED' ? a / 2 : a, df);
    critLabel = tMode === 'TWO_TAILED' ? `±${fmt(critValue, 4)}` : tMode === 'LEFT_TAILED' ? fmt(-critValue, 4) : fmt(critValue, 4);
    detailRows.unshift(
      ['Sample 1 (n₁, x̄₁, s₁)', `${n1}, ${fmt(m1, 4)}, ${fmt(Math.sqrt(v1), 4)}`],
      ['Sample 2 (n₂, x̄₂, s₂)', `${n2}, ${fmt(m2, 4)}, ${fmt(Math.sqrt(v2), 4)}`],
      ['Difference (x̄₁ − x̄₂)', fmt(m1 - m2, 4)],
      ['Degrees of Freedom (df)', fmt(df, 2)]
    );
  } else if (testKey === 'PAIRED_T') {
    const x1 = assertData(data, 2, 'Sample 1 observations');
    const x2 = assertData(data2, 2, 'Sample 2 observations');
    if (x1.length !== x2.length) throw new Error('Paired t-test requires equal sample sizes.');
    const diffs = x1.map((v, i) => v - x2[i]);
    const st = descriptiveStats(diffs);
    if (st.standardError === 0) throw new Error('All paired differences are identical (s_d = 0); cannot compute t-statistic.');
    statistic = (st.mean - Number(mu0)) / st.standardError;
    df = diffs.length - 1;
    pValue = studentTPValue(statistic, df, tMode);
    critValue = inverseStudentT(tMode === 'TWO_TAILED' ? a / 2 : a, df);
    critLabel = tMode === 'TWO_TAILED' ? `±${fmt(critValue, 4)}` : tMode === 'LEFT_TAILED' ? fmt(-critValue, 4) : fmt(critValue, 4);
    label = 'Paired-Samples t-Test';
    detailRows = [
      ['Pairs (n)', String(diffs.length)],
      ['Mean Difference (d̄)', fmt(st.mean, 4)],
      ['Std. Dev. of Diffs (s_d)', fmt(st.standardDeviation, 4)],
      ['Standard Error (s_d/√n)', fmt(st.standardError, 4)],
      ['Degrees of Freedom (df)', String(df)],
    ];
  } else if (testKey === 'ONE_PROP_Z') {
    const x = Number(successes);
    const n = Number(trials);
    const pNull = Number(p0);
    if (!Number.isInteger(n) || n < 1 || !Number.isInteger(x) || x < 0 || x > n) {
      throw new Error('One-proportion Z-test requires integers 0 ≤ x ≤ n (n ≥ 1).');
    }
    if (!(pNull > 0 && pNull < 1)) throw new Error('Null proportion p₀ must be strictly between 0 and 1.');
    const pHat = x / n;
    const se = Math.sqrt((pNull * (1 - pNull)) / n);
    statistic = (pHat - pNull) / se;
    pValue = normalTailP(statistic, tMode);
    critValue = inverseNormal(1 - (tMode === 'TWO_TAILED' ? a / 2 : a));
    critLabel = tMode === 'TWO_TAILED' ? `±${fmt(critValue, 4)}` : tMode === 'LEFT_TAILED' ? fmt(-critValue, 4) : fmt(critValue, 4);
    label = 'One-Proportion Z-Test';
    detailRows = [
      ['Sample Proportion (p̂)', fmt(pHat, 4)],
      ['Null Proportion (p₀)', fmt(pNull, 4)],
      ['Standard Error', fmt(se, 4)],
    ];
  } else if (testKey === 'TWO_PROP_Z') {
    const x1 = Number(successes);
    const n1 = Number(trials);
    const x2 = Number(successes2);
    const n2 = Number(trials2);
    if (
      !Number.isInteger(n1) || n1 < 1 || !Number.isInteger(x1) || x1 < 0 || x1 > n1 ||
      !Number.isInteger(n2) || n2 < 1 || !Number.isInteger(x2) || x2 < 0 || x2 > n2
    ) {
      throw new Error('Two-proportion Z-test requires integers 0 ≤ xᵢ ≤ nᵢ (nᵢ ≥ 1).');
    }
    const p1 = x1 / n1;
    const p2 = x2 / n2;
    const pPool = (x1 + x2) / (n1 + n2);
    const se = Math.sqrt(pPool * (1 - pPool) * (1 / n1 + 1 / n2));
    if (se === 0) throw new Error('Pooled variance is zero (all successes or all failures).');
    statistic = (p1 - p2) / se;
    pValue = normalTailP(statistic, tMode);
    critValue = inverseNormal(1 - (tMode === 'TWO_TAILED' ? a / 2 : a));
    critLabel = tMode === 'TWO_TAILED' ? `±${fmt(critValue, 4)}` : tMode === 'LEFT_TAILED' ? fmt(-critValue, 4) : fmt(critValue, 4);
    label = 'Two-Proportion Z-Test';
    detailRows = [
      ['p̂₁ / p̂₂', `${fmt(p1, 4)} / ${fmt(p2, 4)}`],
      ['Pooled p̂', fmt(pPool, 4)],
      ['Standard Error', fmt(se, 4)],
    ];
  } else if (testKey === 'CHI_GOF') {
    const obs = assertData(observed, 2, 'observed counts');
    if (obs.some((v) => v < 0)) throw new Error('Observed counts must be nonnegative.');
    const total = obs.reduce((s, v) => s + v, 0);
    if (total <= 0) throw new Error('Total observed count must be positive.');
    const exp =
      Array.isArray(expected) && expected.length === obs.length
        ? expected.map(Number)
        : obs.map(() => total / obs.length);
    if (exp.some((v) => !(v > 0))) throw new Error('Expected counts must all be positive.');
    const contribs = obs.map((o, i) => ((o - exp[i]) ** 2) / exp[i]);
    statistic = contribs.reduce((s, v) => s + v, 0);
    df = obs.length - 1;
    pValue = chiSquareUpperP(statistic, df);
    critValue = inverseChiSquare(a, df);
    critLabel = fmt(critValue, 4);
    label = 'Chi-Square Goodness-of-Fit';
    detailRows = [['Categories (k)', String(obs.length)], ['Degrees of Freedom (df)', String(df)], ['Total Count (N)', fmt(total, 2)]];
    extraTable = {
      title: 'OBSERVED VS EXPECTED FREQUENCIES',
      headers: ['Category', 'Observed (O)', 'Expected (E)', '(O − E)² / E'],
      rows: obs.map((o, i) => [`C${i + 1}`, fmt(o, 2), fmt(exp[i], 4), fmt(contribs[i], 4)]),
    };
  } else if (testKey === 'CHI_INDEPENDENCE') {
    if (!Array.isArray(contingency) || contingency.length < 2 || contingency.some((r) => !Array.isArray(r) || r.length < 2)) {
      throw new Error('Contingency table must have at least 2 rows and 2 columns.');
    }
    const numRows = contingency.length;
    const numCols = contingency[0].length;
    if (contingency.some((r) => r.length !== numCols)) throw new Error('All contingency table rows must have the same number of columns.');
    const table = contingency.map((r) => r.map(Number));
    if (table.some((r) => r.some((v) => !Number.isFinite(v) || v < 0))) {
      throw new Error('Contingency table counts must be finite nonnegative numbers.');
    }
    const rowSums = table.map((r) => r.reduce((s, v) => s + v, 0));
    const colSums = Array.from({ length: numCols }, (_, j) => table.reduce((s, r) => s + r[j], 0));
    const total = rowSums.reduce((s, v) => s + v, 0);
    if (total <= 0) throw new Error('Contingency table total must be positive.');
    const expTable = [];
    const contribTable = [];
    let chi2 = 0;
    for (let i = 0; i < numRows; i += 1) {
      const eRow = [];
      const cRow = [];
      for (let j = 0; j < numCols; j += 1) {
        const e = (rowSums[i] * colSums[j]) / total;
        if (e <= 0) throw new Error('Row/column totals must all be positive.');
        const c = ((table[i][j] - e) ** 2) / e;
        eRow.push(e);
        cRow.push(c);
        chi2 += c;
      }
      expTable.push(eRow);
      contribTable.push(cRow);
    }
    statistic = chi2;
    df = (numRows - 1) * (numCols - 1);
    pValue = chiSquareUpperP(chi2, df);
    critValue = inverseChiSquare(a, df);
    critLabel = fmt(critValue, 4);
    const cramersV = Math.sqrt(chi2 / (total * Math.min(numRows - 1, numCols - 1)));
    label = 'Chi-Square Test of Independence';
    detailRows = [
      ['Table Size', `${numRows} × ${numCols}`],
      ['Grand Total (N)', fmt(total, 2)],
      ['Degrees of Freedom (df)', String(df)],
      ['Cramér’s V', fmt(cramersV, 4)],
    ];
    extraTable = {
      title: 'EXPECTED COUNTS (CELL χ² CONTRIBUTION)',
      headers: ['Row', ...Array.from({ length: numCols }, (_, j) => `Col ${j + 1}`)],
      rows: expTable.map((r, i) => [
        `Row ${i + 1}`,
        ...r.map((e, j) => `${fmt(e, 2)} (${fmt(contribTable[i][j], 3)})`),
      ]),
    };
  } else {
    throw new Error(`Unsupported hypothesis test: ${test}`);
  }

  assertFinite(statistic, 'test statistic');
  assertFinite(pValue, 'p-value');
  const rejectNull = pValue < a;
  const conclusion = rejectNull
    ? `Since p = ${fmt(pValue, 6)} < α = ${fmt(a, 4)}, REJECT the null hypothesis H₀.`
    : `Since p = ${fmt(pValue, 6)} ≥ α = ${fmt(a, 4)}, FAIL TO REJECT the null hypothesis H₀.`;

  const steps = makeSteps(
    {
      title: `STEP 1 — ${label.toUpperCase()}`,
      description: `Significance level α = ${fmt(a, 4)}${testKey.startsWith('CHI') ? ' (right-tailed)' : ` · Tail: ${tMode.replace('_', ' ')}`}`,
      type: 'GIVEN',
      rows: detailRows,
    },
    extraTable ? { title: `STEP 2 — ${extraTable.title}`, description: 'Cell-by-cell comparison.', type: 'CUSTOM_TABLE', table: extraTable } : null,
    {
      title: 'FINAL ANSWER — TEST DECISION',
      description: conclusion,
      type: 'FINAL',
      rows: [
        ['Test Statistic', fmt(statistic, 4)],
        ['Critical Value', critLabel],
        ['p-Value', fmt(pValue, 6)],
        ['Significance Level (α)', fmt(a, 4)],
        ['Decision', rejectNull ? 'REJECT H₀' : 'FAIL TO REJECT H₀'],
      ],
    }
  );

  return {
    mode: 'HYPOTHESIS',
    title: `HYPOTHESIS TEST — ${label.toUpperCase()}`,
    test: label,
    testKey,
    statistic,
    pValue,
    alpha: a,
    df,
    criticalValue: critValue,
    rejectNull,
    conclusion,
    metrics: [
      { label: 'TEST STATISTIC', value: fmt(statistic, 4) },
      { label: 'p-VALUE', value: fmt(pValue, 5), primary: true },
      { label: 'CRITICAL VALUE', value: critLabel },
      { label: 'DECISION', value: rejectNull ? 'REJECT H₀' : 'KEEP H₀', tone: rejectNull ? 'warning' : 'success' },
    ],
    steps,
  };
}

/* ───────────────────────── Mode 4: Correlation & Regression ───────────────────────── */

export function correlationRegression(xData, yData, options = {}) {
  const { xMatrix = null, x0 = null, alpha = 0.05 } = options || {};
  const a = Number(alpha);
  if (!(a > 0 && a < 1)) throw new Error('Significance level α must be between 0 and 1.');

  // Multiple linear regression path
  if (Array.isArray(xMatrix) && xMatrix.length > 0) {
    const y = assertData(yData, 3, 'Y observations');
    const n = y.length;
    if (xMatrix.length !== n) throw new Error('Predictor matrix rows must match Y length.');
    const k = xMatrix[0].length;
    if (k < 2 || k > 4) throw new Error('Multiple regression supports 2 to 4 predictors.');
    if (n <= k + 1) throw new Error(`Need at least ${k + 2} observations for ${k} predictors.`);
    if (xMatrix.some((r) => !Array.isArray(r) || r.length !== k || r.some((v) => !Number.isFinite(Number(v))))) {
      throw new Error('All predictor matrix rows must have equal length and finite numbers.');
    }

    const X = xMatrix.map((row) => [1, ...row.map(Number)]);
    const p = k + 1;
    // X^T X and X^T y
    const XtX = Array.from({ length: p }, () => new Array(p).fill(0));
    const Xty = new Array(p).fill(0);
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < p; j += 1) {
        Xty[j] += X[i][j] * y[i];
        for (let m = 0; m < p; m += 1) {
          XtX[j][m] += X[i][j] * X[i][m];
        }
      }
    }
    const inv = invertMatrix(XtX);
    const beta = inv.map((row) => row.reduce((s, v, j) => s + v * Xty[j], 0));
    const yHat = X.map((row) => row.reduce((s, v, j) => s + v * beta[j], 0));
    const my = mean(y);
    const sst = sumSquares(y, my);
    if (sst === 0) throw new Error('Y values are constant (SST = 0); regression is undefined.');
    const sse = y.reduce((s, yi, i) => s + (yi - yHat[i]) ** 2, 0);
    const ssr = Math.max(0, sst - sse);
    const dfReg = k;
    const dfErr = n - p;
    const msr = ssr / dfReg;
    const mse = sse / dfErr;
    const se = Math.sqrt(mse);
    const rSquared = ssr / sst;
    const adjRSquared = 1 - (1 - rSquared) * ((n - 1) / dfErr);
    // Exact fit: SSE is numerically zero relative to SST -> F is +Infinity (avoid 1e+28 overflow values)
    const exactFit = sse <= sst * 1e-20;
    const fStat = !exactFit && mse > 0 ? msr / mse : Infinity;
    const fPValue = Number.isFinite(fStat) ? fUpperTailPValue(fStat, dfReg, dfErr) : 0;

    const coefRows = beta.map((b, j) => {
      const bSe = exactFit ? 0 : Math.sqrt(Math.max(0, mse * inv[j][j]));
      const tVal = exactFit ? (b === 0 || Math.abs(b) < 1e-9 ? 0 : Infinity * Math.sign(b)) : bSe > 0 ? b / bSe : 0;
      const pv = Number.isFinite(tVal) ? studentTPValue(tVal, dfErr, 'TWO_TAILED') : 0;
      return { name: j === 0 ? 'Intercept (b₀)' : `X${j} (b${j})`, coef: b, se: bSe, t: tVal, pValue: pv };
    });

    const eq = `ŷ = ${fmt(beta[0], 4)} ${beta.slice(1).map((b, i) => `${b >= 0 ? '+' : '−'} ${fmt(Math.abs(b), 4)}x${i + 1}`).join(' ')}`;

    return {
      mode: 'CORRELATION',
      title: 'MULTIPLE LINEAR REGRESSION (OLS)',
      n,
      k,
      coefficients: coefRows,
      equation: eq,
      rSquared,
      adjRSquared,
      standardError: se,
      anova: { ssr, sse, sst, dfReg, dfErr, msr, mse, fStat, fPValue },
      metrics: [
        { label: 'R²', value: fmt(rSquared, 4), primary: true },
        { label: 'ADJ. R²', value: fmt(adjRSquared, 4) },
        { label: 'OVERALL F', value: Number.isFinite(fStat) ? fmt(fStat, 4) : '∞' },
        { label: 'MODEL p-VALUE', value: fmt(fPValue, 5) },
      ],
      conclusion: `Fitted model: ${eq} explains ${fmt(rSquared * 100, 2)}% of variance in Y (F p = ${fmt(fPValue, 6)}).`,
      steps: makeSteps(
        {
          title: 'STEP 1 — REGRESSION COEFFICIENTS (OLS)',
          description: `Normal equations: β̂ = (XᵀX)⁻¹Xᵀy · n = ${n}, k = ${k}`,
          type: 'CUSTOM_TABLE',
          table: {
            title: 'COEFFICIENTS',
            headers: ['Term', 'Estimate', 'Std. Error', 't-Stat', 'p-Value'],
            rows: coefRows.map((c) => [
              c.name,
              fmt(c.coef, 4),
              fmt(c.se, 4),
              Number.isFinite(c.t) ? fmt(c.t, 4) : c.t > 0 ? '∞' : c.t < 0 ? '−∞' : '0',
              fmt(c.pValue, 5),
            ]),
          },
        },
        {
          title: 'FINAL ANSWER — ANOVA & MODEL FIT',
          description: eq,
          type: 'CUSTOM_TABLE',
          table: {
            title: 'REGRESSION ANOVA',
            headers: ['Source', 'df', 'SS', 'MS', 'F', 'p-Value'],
            rows: [
              ['Regression', String(dfReg), fmt(ssr, 4), fmt(msr, 4), Number.isFinite(fStat) ? fmt(fStat, 4) : '∞', fmt(fPValue, 5)],
              ['Residual', String(dfErr), fmt(sse, 4), fmt(mse, 4), '—', '—'],
              ['Total', String(n - 1), fmt(sst, 4), '—', '—', '—'],
            ],
          },
        }
      ),
    };
  }

  // Simple correlation & linear regression
  const x = assertData(xData, 3, 'X observations');
  const y = assertData(yData, 3, 'Y observations');
  if (x.length !== y.length) throw new Error('X and Y must have equal lengths.');
  const n = x.length;
  const mx = mean(x);
  const my = mean(y);
  const sxx = sumSquares(x, mx);
  const syy = sumSquares(y, my);
  if (sxx === 0) throw new Error('X values are all identical (Sxx = 0); slope and correlation are undefined.');
  if (syy === 0) throw new Error('Y values are all identical (Syy = 0); correlation is undefined.');
  const sxy = x.reduce((s, xi, i) => s + (xi - mx) * (y[i] - my), 0);

  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  const rSquared = r * r;
  const df = n - 2;
  const adjRSquared = 1 - (1 - rSquared) * ((n - 1) / df);
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const sst = syy;
  const sse = Math.max(0, syy - slope * sxy);
  const ssr = Math.max(0, sst - sse);
  const mse = sse / df;
  const se = Math.sqrt(mse);
  const seSlope = se / Math.sqrt(sxx);
  const tSlope = seSlope > 0 ? slope / seSlope : (r === 0 ? 0 : Math.sign(slope) * 1e6);
  const pSlope = seSlope > 0 ? studentTPValue(tSlope, df, 'TWO_TAILED') : 0;
  const fStat = mse > 0 ? ssr / mse : null;
  const fPValue = fStat !== null ? fUpperTailPValue(fStat, 1, df) : 0;

  // Spearman rank correlation
  const rx = averageRanks(x).ranks;
  const ry = averageRanks(y).ranks;
  const mrx = mean(rx);
  const mry = mean(ry);
  const srrx = sumSquares(rx, mrx);
  const srry = sumSquares(ry, mry);
  const srxy = rx.reduce((s, v, i) => s + (v - mrx) * (ry[i] - mry), 0);
  const spearmanRho = srrx > 0 && srry > 0 ? Math.max(-1, Math.min(1, srxy / Math.sqrt(srrx * srry))) : 0;

  // Optional prediction CI/PI at x0
  let prediction = null;
  if (x0 !== null && x0 !== '' && x0 !== undefined && Number.isFinite(Number(x0))) {
    const xp = Number(x0);
    const yHat = intercept + slope * xp;
    const tCrit = inverseStudentT(a / 2, df);
    const lev = 1 / n + ((xp - mx) ** 2) / sxx;
    const ciHalf = tCrit * se * Math.sqrt(lev);
    const piHalf = tCrit * se * Math.sqrt(1 + lev);
    prediction = { x0: xp, yHat, ci: [yHat - ciHalf, yHat + ciHalf], pi: [yHat - piHalf, yHat + piHalf] };
  }

  assertFinite(r, 'Pearson r');
  assertFinite(slope, 'regression slope');
  const eq = `ŷ = ${fmt(intercept, 4)} ${slope >= 0 ? '+' : '−'} ${fmt(Math.abs(slope), 4)}x`;

  return {
    mode: 'CORRELATION',
    title: 'CORRELATION & SIMPLE LINEAR REGRESSION',
    n,
    correlation: r,
    spearmanRho,
    rSquared,
    adjRSquared,
    slope,
    intercept,
    standardError: se,
    slopeSE: seSlope,
    slopeT: tSlope,
    slopeP: pSlope,
    equation: eq,
    anova: { ssr, sse, sst, dfReg: 1, dfErr: df, msr: ssr, mse, fStat, fPValue },
    prediction,
    metrics: [
      { label: 'PEARSON r', value: fmt(r, 4), primary: true },
      { label: 'R²', value: fmt(rSquared, 4) },
      { label: 'SPEARMAN ρ', value: fmt(spearmanRho, 4) },
      { label: 'SLOPE (b₁)', value: fmt(slope, 4) },
    ],
    conclusion: `${eq} · Pearson r = ${fmt(r, 4)} (R² = ${fmt(rSquared * 100, 2)}%, slope p = ${fmt(pSlope, 5)}).`,
    steps: makeSteps(
      {
        title: 'STEP 1 — CORRELATION & SUMS OF SQUARES',
        description: `n = ${n} paired observations · df = ${df}`,
        type: 'TABLE',
        rows: [
          ['x̄ / ȳ', `${fmt(mx, 4)} / ${fmt(my, 4)}`],
          ['Sxx / Syy / Sxy', `${fmt(sxx, 4)} / ${fmt(syy, 4)} / ${fmt(sxy, 4)}`],
          ['Pearson r', fmt(r, 4)],
          ['Spearman Rank ρ', fmt(spearmanRho, 4)],
          ['R² / Adjusted R²', `${fmt(rSquared, 4)} / ${fmt(adjRSquared, 4)}`],
        ],
      },
      {
        title: 'STEP 2 — REGRESSION LINE & SLOPE TEST',
        description: eq,
        type: 'TABLE',
        rows: [
          ['Intercept (b₀)', fmt(intercept, 4)],
          ['Slope (b₁)', fmt(slope, 4)],
          ['Std. Error of Estimate (sₑ)', fmt(se, 4)],
          ['Slope t-Stat (SE)', `${fmt(tSlope, 4)} (${fmt(seSlope, 4)})`],
          ['Slope p-Value (2-tailed)', fmt(pSlope, 6)],
          ...(prediction ? [
            [`Prediction at x₀ = ${fmt(prediction.x0, 4)}`, fmt(prediction.yHat, 4)],
            [`${fmt((1 - a) * 100, 0)}% Mean CI`, `[${fmt(prediction.ci[0], 4)}, ${fmt(prediction.ci[1], 4)}]`],
            [`${fmt((1 - a) * 100, 0)}% Prediction PI`, `[${fmt(prediction.pi[0], 4)}, ${fmt(prediction.pi[1], 4)}]`],
          ] : []),
        ],
      },
      {
        title: 'FINAL ANSWER — REGRESSION ANOVA',
        description: eq,
        type: 'CUSTOM_TABLE',
        table: {
          title: 'ANOVA TABLE',
          headers: ['Source', 'df', 'SS', 'MS', 'F', 'p-Value'],
          rows: [
            ['Regression', '1', fmt(ssr, 4), fmt(ssr, 4), fStat !== null ? fmt(fStat, 4) : 'Perfect fit', fmt(fPValue, 5)],
            ['Residual', String(df), fmt(sse, 4), fmt(mse, 4), '—', '—'],
            ['Total', String(n - 1), fmt(sst, 4), '—', '—', '—'],
          ],
        },
      }
    ),
  };
}

/* ───────────────────────── Mode 5: Nonparametric Tests ───────────────────────── */

export function nonparametricTest({
  test = 'SIGN',
  data = [],
  data2 = [],
  groups = [],
  hypothesizedMedian = 0,
  alpha = 0.05,
  tail = 'TWO_TAILED',
} = {}) {
  const key = String(test || 'SIGN').trim().toUpperCase();
  const a = Number(alpha);
  if (!(a > 0 && a < 1)) throw new Error('Significance level α must be between 0 and 1.');
  const tMode = normalizeTail(tail);

  let statistic;
  let pValue;
  let df = null;
  let label;
  let rows;
  let positive = 0;
  let negative = 0;
  let nEff;

  if (key === 'SIGN') {
    const x = assertData(data, 2, 'observations');
    const diffs = x.map((v) => v - Number(hypothesizedMedian)).filter((v) => v !== 0);
    nEff = diffs.length;
    positive = diffs.filter((v) => v > 0).length;
    negative = nEff - positive;
    statistic = nEff > 0 ? (positive - nEff / 2) / Math.sqrt(nEff / 4) : 0;
    pValue = nEff > 0 ? normalTailP(statistic, tMode) : 1;
    label = 'Sign Test';
    rows = [
      ['Hypothesized Median (M₀)', fmt(hypothesizedMedian, 4)],
      ['Non-zero Differences (n)', String(nEff)],
      ['Positive (+) / Negative (−)', `${positive} / ${negative}`],
      ['Z Statistic', fmt(statistic, 4)],
    ];
  } else if (key === 'WILCOXON') {
    const x = assertData(data, 2, 'observations');
    const diffs = x.map((v) => v - Number(hypothesizedMedian)).filter((v) => v !== 0);
    nEff = diffs.length;
    if (nEff < 1) throw new Error('All observations equal the hypothesized median.');
    const absDiffs = diffs.map(Math.abs);
    const { ranks, tieGroups } = averageRanks(absDiffs);
    let wPlus = 0;
    let wMinus = 0;
    for (let i = 0; i < nEff; i += 1) {
      if (diffs[i] > 0) wPlus += ranks[i];
      else wMinus += ranks[i];
    }
    const muW = (nEff * (nEff + 1)) / 4;
    const tieCorr = tieGroups.reduce((s, t) => s + (t ** 3 - t), 0) / 48;
    const sdW = Math.sqrt(Math.max(0, (nEff * (nEff + 1) * (2 * nEff + 1)) / 24 - tieCorr));
    statistic = sdW > 0 ? (wPlus - muW) / sdW : 0;
    pValue = sdW > 0 ? normalTailP(statistic, tMode) : 1;
    positive = diffs.filter((v) => v > 0).length;
    negative = nEff - positive;
    label = 'Wilcoxon Signed-Rank Test';
    rows = [
      ['Hypothesized Median (M₀)', fmt(hypothesizedMedian, 4)],
      ['Effective n (ties at 0 dropped)', String(nEff)],
      ['W⁺ / W⁻', `${fmt(wPlus, 2)} / ${fmt(wMinus, 2)}`],
      ['Normal Approx. Mean / SD', `${fmt(muW, 2)} / ${fmt(sdW, 4)}`],
      ['Z Statistic (tie-corrected)', fmt(statistic, 4)],
    ];
  } else if (key === 'MANN_WHITNEY') {
    const x1 = assertData(data, 2, 'Sample 1');
    const x2 = assertData(data2, 2, 'Sample 2');
    const n1 = x1.length;
    const n2 = x2.length;
    const N = n1 + n2;
    const combined = [...x1, ...x2];
    const { ranks, tieGroups } = averageRanks(combined);
    const r1 = ranks.slice(0, n1).reduce((s, v) => s + v, 0);
    const u1 = r1 - (n1 * (n1 + 1)) / 2;
    const u2 = n1 * n2 - u1;
    const muU = (n1 * n2) / 2;
    const tieSum = tieGroups.reduce((s, t) => s + (t ** 3 - t), 0);
    const varU = ((n1 * n2) / 12) * ((N + 1) - tieSum / (N * (N - 1)));
    const sdU = Math.sqrt(Math.max(0, varU));
    statistic = sdU > 0 ? (u1 - muU) / sdU : 0;
    pValue = sdU > 0 ? normalTailP(statistic, tMode) : 1;
    nEff = N;
    label = 'Mann–Whitney U Test';
    rows = [
      ['Sample Sizes (n₁, n₂)', `${n1}, ${n2}`],
      ['Rank Sum R₁', fmt(r1, 2)],
      ['U₁ / U₂', `${fmt(u1, 2)} / ${fmt(u2, 2)}`],
      ['Z Statistic (tie-corrected)', fmt(statistic, 4)],
    ];
  } else if (key === 'KRUSKAL_WALLIS') {
    if (!Array.isArray(groups) || groups.length < 2) {
      throw new Error('Kruskal–Wallis test requires at least 2 groups.');
    }
    const cleanGroups = groups.map((g, i) => assertData(g, 1, `Group ${i + 1}`));
    const N = cleanGroups.reduce((s, g) => s + g.length, 0);
    if (N < 3) throw new Error('Kruskal–Wallis requires at least 3 total observations.');
    const combined = cleanGroups.flat();
    const { ranks, tieGroups } = averageRanks(combined);
    let offset = 0;
    let sumR2n = 0;
    const gSummary = cleanGroups.map((g, idx) => {
      const rSum = ranks.slice(offset, offset + g.length).reduce((s, v) => s + v, 0);
      offset += g.length;
      sumR2n += (rSum * rSum) / g.length;
      return `G${idx + 1}: n=${g.length}, ΣR=${fmt(rSum, 1)}`;
    });
    const hRaw = (12 / (N * (N + 1))) * sumR2n - 3 * (N + 1);
    const tieDenom = 1 - tieGroups.reduce((s, t) => s + (t ** 3 - t), 0) / (N ** 3 - N);
    if (tieDenom <= 0) throw new Error('All observations across groups are identical; H is undefined.');
    statistic = hRaw / tieDenom;
    df = cleanGroups.length - 1;
    pValue = chiSquareUpperP(statistic, df);
    nEff = N;
    label = 'Kruskal–Wallis H Test';
    rows = [
      ['Groups (k) / Total N', `${cleanGroups.length} / ${N}`],
      ['Group Rank Sums', gSummary.join(' · ')],
      ['Degrees of Freedom (df)', String(df)],
      ['H Statistic (tie-corrected)', fmt(statistic, 4)],
    ];
  } else {
    throw new Error(`Unsupported nonparametric test: ${test}`);
  }

  assertFinite(statistic, 'nonparametric statistic');
  assertFinite(pValue, 'p-value');
  const rejectNull = pValue < a;
  const conclusion = rejectNull
    ? `Since p = ${fmt(pValue, 6)} < α = ${fmt(a, 4)}, REJECT the null hypothesis H₀.`
    : `Since p = ${fmt(pValue, 6)} ≥ α = ${fmt(a, 4)}, FAIL TO REJECT the null hypothesis H₀.`;

  return {
    mode: 'NONPARAMETRIC',
    title: `NONPARAMETRIC TEST — ${label.toUpperCase()}`,
    test: label,
    n: nEff,
    positive,
    negative,
    statistic,
    df,
    pValue,
    alpha: a,
    rejectNull,
    hypothesizedMedian: Number(hypothesizedMedian),
    conclusion,
    metrics: [
      { label: key === 'KRUSKAL_WALLIS' ? 'H STATISTIC' : 'Z STATISTIC', value: fmt(statistic, 4) },
      { label: 'p-VALUE', value: fmt(pValue, 5), primary: true },
      { label: 'n', value: String(nEff) },
      { label: 'DECISION', value: rejectNull ? 'REJECT H₀' : 'KEEP H₀', tone: rejectNull ? 'warning' : 'success' },
    ],
    steps: makeSteps(
      { title: `STEP 1 — ${label.toUpperCase()}`, description: conclusion, type: 'TABLE', rows },
      {
        title: 'FINAL ANSWER',
        description: conclusion,
        type: 'FINAL',
        rows: [
          ['Test Statistic', fmt(statistic, 4)],
          ['p-Value', fmt(pValue, 6)],
          ['Decision', rejectNull ? 'REJECT H₀' : 'FAIL TO REJECT H₀'],
        ],
      }
    ),
  };
}

/* ───────────────────────── Mode 6: Distribution Fitting ───────────────────────── */

export function distributionFitting({ data, distribution = 'auto', bins = 5, alpha = 0.05 } = {}) {
  const x = assertData(data, 4, 'observations');
  const n = x.length;
  const kRaw = Math.max(3, Math.min(20, Math.floor(Number(bins) || 5)));
  const a = Number(alpha);
  if (!(a > 0 && a < 1)) throw new Error('Significance level α must be between 0 and 1.');

  const sorted = [...x].sort((p, q) => p - q);
  const lo = sorted[0];
  const hi = sorted[n - 1];
  if (hi === lo) throw new Error('All observations are identical; cannot fit a distribution.');

  const width = (hi - lo) / kRaw;
  const observed = Array(kRaw).fill(0);
  for (const v of x) {
    observed[Math.min(kRaw - 1, Math.floor((v - lo) / width))] += 1;
  }

  const mu = mean(x);
  const sd = Math.sqrt(variance(x));
  const allPositive = lo > 0;
  const lnVals = allPositive ? x.map(Math.log) : null;
  const lnMu = lnVals ? mean(lnVals) : 0;
  const lnSd = lnVals ? Math.sqrt(variance(lnVals)) : 1;

  const expScale = mu - lo; // shifted exponential MLE when lo != 0; rate = 1/mean if lo > 0
  const usePlainExp = lo > 0;
  const expRate = usePlainExp ? 1 / mu : 1 / Math.max(1e-9, expScale);

  const uPad = (hi - lo) / Math.max(1, n - 1);
  const uLo = lo - uPad;
  const uHi = hi + uPad;

  const candidates = {
    normal: {
      paramsCount: 2,
      paramText: `μ = ${fmt(mu, 4)}, σ = ${fmt(sd, 4)}`,
      cdf: (v) => normalCdf(v, mu, sd),
      adExact: true,
    },
    exponential: {
      paramsCount: 1,
      paramText: usePlainExp ? `λ = ${fmt(expRate, 4)}` : `λ = ${fmt(expRate, 4)} (shifted at ${fmt(lo, 2)})`,
      cdf: (v) => {
        const shift = usePlainExp ? 0 : lo;
        return v < shift ? 0 : 1 - Math.exp(-expRate * (v - shift));
      },
      adExact: false,
    },
    uniform: {
      paramsCount: 2,
      paramText: `a = ${fmt(uLo, 4)}, b = ${fmt(uHi, 4)} (unbiased)`,
      // Unbiased (UMVU) endpoints keep F(x_1) > 0 and F(x_n) < 1 so A² stays finite
      cdf: (v) => Math.max(0, Math.min(1, (v - uLo) / (uHi - uLo))),
      adExact: false,
    },
  };
  if (allPositive && lnSd > 0) {
    candidates.lognormal = {
      paramsCount: 2,
      paramText: `μ_ln = ${fmt(lnMu, 4)}, σ_ln = ${fmt(lnSd, 4)}`,
      cdf: (v) => (v <= 0 ? 0 : normalCdf(Math.log(v), lnMu, lnSd)),
      adExact: false,
    };
  }

  const req = String(distribution || 'auto').trim().toLowerCase();
  const names = req === 'auto' ? Object.keys(candidates) : [req];
  if (req === 'lognormal' && !candidates.lognormal) {
    throw new Error('Log-normal fitting requires all observations to be strictly positive (x > 0).');
  }
  const activeNames = names.filter((nm) => candidates[nm]);
  if (!activeNames.length) {
    throw new Error('Choose auto, normal, exponential, uniform, or lognormal distribution fitting.');
  }

  const fits = activeNames.map((name) => {
    const spec = candidates[name];
    const cdf = spec.cdf;
    const rawExpected = observed.map((_, i) => {
      const left = i === 0 ? 0 : cdf(lo + i * width);
      const right = i === kRaw - 1 ? 1 : cdf(lo + (i + 1) * width);
      return n * Math.max(1e-12, right - left);
    });

    // Merge adjacent bins with expected < 5 where possible for χ² GoF validity
    const merged = [];
    let curO = 0;
    let curE = 0;
    for (let i = 0; i < kRaw; i += 1) {
      curO += observed[i];
      curE += rawExpected[i];
      if (curE >= 5 || i === kRaw - 1) {
        merged.push({ o: curO, e: curE });
        curO = 0;
        curE = 0;
      }
    }
    if (merged.length > 1 && merged[merged.length - 1].e < 5) {
      const last = merged.pop();
      merged[merged.length - 1].o += last.o;
      merged[merged.length - 1].e += last.e;
    }

    const dfRaw = merged.length - 1 - spec.paramsCount;
    const chiValid = merged.length >= 2 && dfRaw >= 1;
    const chiSquare = chiValid
      ? merged.reduce((s, b) => s + ((b.o - b.e) ** 2) / Math.max(1e-12, b.e), 0)
      : null;
    const df = chiValid ? dfRaw : null;
    const chiSquareP = chiValid ? chiSquareUpperP(chiSquare, df) : null;

    // K-S D & Stephens-adjusted p-value
    let ksD = 0;
    for (let i = 0; i < n; i += 1) {
      const f = cdf(sorted[i]);
      ksD = Math.max(ksD, Math.abs(f - (i + 1) / n), Math.abs(f - i / n));
    }
    const ksP = ksPValue(ksD, n);

    // Anderson-Darling A²
    let adSum = 0;
    for (let i = 0; i < n; i += 1) {
      const f1 = Math.max(1e-12, Math.min(1 - 1e-12, cdf(sorted[i])));
      const f2 = Math.max(1e-12, Math.min(1 - 1e-12, cdf(sorted[n - 1 - i])));
      adSum += (2 * i + 1) * (Math.log(f1) + Math.log(1 - f2));
    }
    const ad = Math.max(0, -n - adSum / n);
    const adRes = adNormalityPValue(ad, n);

    return {
      distribution: name,
      parameters: spec.paramText,
      paramsCount: spec.paramsCount,
      expected: rawExpected,
      mergedBins: merged.length,
      chiSquare,
      degreesOfFreedom: df,
      chiSquareP,
      ksD,
      ksP,
      andersonDarling: ad,
      adAdjusted: adRes.aStar,
      adPValue: adRes.pValue,
      adNote: spec.adExact ? 'Exact (Stephens)' : 'Approx.',
      chiValid,
      rejectChi2: chiValid ? chiSquareP < a : false,
    };
  });

  // Rank best fit by Anderson-Darling A², tie-break by K-S D
  const ranked = [...fits].sort((p, q) => p.andersonDarling - q.andersonDarling || p.ksD - q.ksD);
  const best = ranked[0];
  const selected = req === 'auto' ? best : fits[0];

  const binRows = observed.map((o, i) => ({
    lower: lo + i * width,
    upper: lo + (i + 1) * width,
    observed: o,
    expected: selected.expected[i],
    contribution: ((o - selected.expected[i]) ** 2) / Math.max(1e-12, selected.expected[i]),
  }));

  return {
    mode: 'FITTING',
    title: 'DISTRIBUTION FITTING & GOODNESS-OF-FIT TESTS',
    n,
    distribution: selected.distribution,
    bestFit: best.distribution,
    parameters: { mean: mu, standardDeviation: sd, minimum: lo, maximum: hi },
    bins: binRows,
    chiSquare: selected.chiSquare,
    degreesOfFreedom: selected.degreesOfFreedom,
    chiSquarePValue: selected.chiSquareP,
    ksD: selected.ksD,
    ksPValue: selected.ksP,
    andersonDarling: selected.andersonDarling,
    adAdjusted: selected.adAdjusted,
    adPValue: selected.adPValue,
    fits: ranked,
    metrics: [
      { label: 'BEST FIT', value: best.distribution.toUpperCase(), primary: true },
      { label: 'K–S D (p)', value: `${fmt(selected.ksD, 4)} (${fmt(selected.ksP, 3)})` },
      { label: 'A² STATISTIC', value: fmt(selected.andersonDarling, 4) },
      {
        label: 'χ² GoF (p)',
        value: selected.chiValid ? `${fmt(selected.chiSquare, 3)} (${fmt(selected.chiSquareP, 3)})` : 'N/A (n too small)',
      },
    ],
    conclusion: `Best-fitting candidate by Anderson–Darling A² and K–S D is ${best.distribution.toUpperCase()} (${best.parameters}).`,
    steps: makeSteps(
      {
        title: 'STEP 1 — CANDIDATE DISTRIBUTION RANKING',
        description: 'Ranked lowest to highest Anderson–Darling A² (tie-break: K–S D). Note: A² p-value is exact for Normal and approximate for other candidates.',
        type: 'CUSTOM_TABLE',
        table: {
          title: 'BEST-FIT COMPARISON',
          headers: ['Distribution', 'MLE Params', 'χ² (df)', 'χ² p', 'K–S D (p)', 'A² (p, note)'],
          rows: ranked.map((f) => [
            f.distribution.toUpperCase(),
            f.parameters,
            f.chiValid ? `${fmt(f.chiSquare, 3)} (${f.degreesOfFreedom})` : 'N/A',
            f.chiValid ? fmt(f.chiSquareP, 4) : 'N/A',
            `${fmt(f.ksD, 4)} (${fmt(f.ksP, 3)})`,
            `${fmt(f.andersonDarling, 3)} (${fmt(f.adPValue, 3)}, ${f.adNote})`,
          ]),
        },
      },
      {
        title: `FINAL ANSWER — BINNED OBSERVED VS EXPECTED (${selected.distribution.toUpperCase()})`,
        description: selected.chiValid
          ? `χ² merges bins with Eᵢ < 5 internally (${selected.mergedBins} effective bins, df = ${selected.degreesOfFreedom}).`
          : `χ² goodness-of-fit is N/A: only ${selected.mergedBins} effective bin(s) remain after merging Eᵢ < 5 (insufficient sample size; need n ≳ 10–15 for this fit). Rely on K–S and A².`,
        type: 'CUSTOM_TABLE',
        table: {
          title: 'HISTOGRAM BINS',
          headers: ['Interval', 'Observed (O)', 'Expected (E)', '(O − E)² / E'],
          rows: binRows.map((b) => [
            `[${fmt(b.lower, 2)}, ${fmt(b.upper, 2)}]`,
            String(b.observed),
            fmt(b.expected, 3),
            fmt(b.contribution, 4),
          ]),
        },
      }
    ),
  };
}

/* ───────────────────────── Combinatorics & Bayes' Theorem (IE/OR) ───────────────────────── */

function bigFactorial(k) {
  let acc = 1n;
  for (let i = 2; i <= k; i += 1) acc *= BigInt(i);
  return acc;
}

function formatBigIntVal(b) {
  const s = b.toString();
  if (s.length <= 15) return s;
  return `${s[0]}.${s.slice(1, 5)} × 10^${s.length - 1}`;
}

export function combinatoricsCalc({
  rule = 'COMBINATION',
  n = 10,
  r = 3,
  stages = [4, 3, 2],
  context = '',
} = {}) {
  const rMode = String(rule || 'COMBINATION').trim().toUpperCase();

  if (rMode === 'FUNDAMENTAL_COUNTING') {
    const arr = (Array.isArray(stages) ? stages : String(stages ?? '').split(/[\s,;×x*]+/))
      .map((v) => String(v).trim())
      .filter(Boolean)
      .map(Number);
    if (arr.length < 2 || arr.length > 10 || arr.some((v) => !Number.isInteger(v) || v < 1 || v > 10000)) {
      throw new Error('Fundamental Counting requires 2 to 10 positive integer stage counts.');
    }
    const totalBig = arr.reduce((acc, v) => acc * BigInt(v), 1n);
    const totalStr = formatBigIntVal(totalBig);
    const totalNum = Number(totalBig);
    const expr = arr.join(' × ');
    const opContext = context || 'Product configuration / multi-stage assembly routing combinations';

    return {
      mode: 'COMBINATORICS',
      rule: rMode,
      title: 'FUNDAMENTAL COUNTING PRINCIPLE',
      stages: arr,
      result: Number.isFinite(totalNum) ? totalNum : null,
      resultString: totalStr,
      metrics: [
        { label: 'TOTAL CONFIGURATIONS', value: totalStr, primary: true },
        { label: 'STAGES (k)', value: String(arr.length) },
        { label: 'EXPANSION', value: expr.length <= 24 ? expr : `${arr[0]} × … × ${arr[arr.length - 1]}` },
      ],
      conclusion: `Across ${arr.length} sequential stages (${expr}), there are ${totalStr} total distinct configurations (${opContext}).`,
      steps: makeSteps(
        {
          title: 'STEP 1 — STAGE PARAMETERS',
          description: opContext,
          type: 'GIVEN',
          rows: [
            ['Rule', 'Fundamental Counting Principle (Multiplication Rule)'],
            ['Number of Stages (k)', String(arr.length)],
            ['Choices per Stage', arr.map((v, i) => `Stage ${i + 1}: ${v}`).join(', ')],
          ],
        },
        {
          title: 'STEP 2 — SEQUENTIAL PRODUCT EXPANSION',
          description: 'Multiply independent stage choices m₁ × m₂ × … × mₖ.',
          type: 'STEPS',
          rows: [
            ['Formula', 'Total = m₁ × m₂ × … × mₖ'],
            ['Product', `${expr} = ${totalStr}`],
          ],
        },
        {
          title: 'FINAL ANSWER — TOTAL COUNT',
          description: 'Distinct multi-stage configurations.',
          type: 'FINAL',
          rows: [['Total Ways', totalStr]],
        }
      ),
    };
  }

  const N = Number(n);
  const R = Number(r);
  if (!Number.isInteger(N) || !Number.isInteger(R) || N < 0 || R < 0 || R > N || N > 170) {
    throw new Error('Enter integers satisfying 0 ≤ r ≤ n ≤ 170.');
  }

  const nFact = bigFactorial(N);
  const rFact = bigFactorial(R);
  const nrFact = bigFactorial(N - R);
  const permBig = nFact / nrFact;
  const combBig = permBig / rFact;

  const isPerm = rMode === 'PERMUTATION';
  const chosenBig = isPerm ? permBig : combBig;
  const chosenStr = formatBigIntVal(chosenBig);
  const chosenNum = Number(chosenBig);

  const cancelFactors = [];
  if (R === 0) {
    cancelFactors.push('1');
  } else if (R <= 10) {
    for (let k = N; k > N - R; k -= 1) cancelFactors.push(String(k));
  } else {
    cancelFactors.push(String(N), String(N - 1), '…', String(N - R + 1));
  }
  const cancelExpr = cancelFactors.join(' × ');
  const opContext =
    context ||
    (isPerm
      ? 'Ordered job sequencing / workstation assignment (order matters)'
      : 'Lot acceptance sampling / selecting r items from N without replacement (order does not matter)');

  return {
    mode: 'COMBINATORICS',
    rule: isPerm ? 'PERMUTATION' : 'COMBINATION',
    title: isPerm ? 'PERMUTATIONS (nPr)' : 'COMBINATIONS (nCr)',
    n: N,
    r: R,
    result: Number.isFinite(chosenNum) ? chosenNum : null,
    resultString: chosenStr,
    metrics: [
      { label: isPerm ? `${N}P${R}` : `${N}C${R}`, value: chosenStr, primary: true },
      { label: 'ORDER MATTERS', value: isPerm ? 'YES' : 'NO' },
      { label: 'n!', value: formatBigIntVal(nFact) },
      { label: '(n − r)!', value: formatBigIntVal(nrFact) },
    ],
    conclusion: isPerm
      ? `There are ${chosenStr} ordered arrangements (nPr) when selecting ${R} from ${N} (${opContext}).`
      : `There are ${chosenStr} unordered subsets (nCr) when sampling ${R} from ${N} (${opContext}).`,
    steps: makeSteps(
      {
        title: 'STEP 1 — COUNTING PARAMETERS',
        description: opContext,
        type: 'GIVEN',
        rows: [
          ['Counting Rule', isPerm ? 'Permutation nPr (Ordered)' : 'Combination nCr (Unordered)'],
          ['Total Items (n)', String(N)],
          ['Selected Items (r)', String(R)],
          ['Order Matters?', isPerm ? 'Yes — sequences differ' : 'No — subsets are identical'],
        ],
      },
      {
        title: 'STEP 2 — FACTORIAL EXPANSION & CANCELLATION',
        description: isPerm
          ? 'nPr = n! / (n − r)! cancels the trailing (n − r)! terms.'
          : 'nCr = n! / [r! (n − r)!] = nPr / r! removes duplicate orderings.',
        type: 'STEPS',
        rows: [
          ['n!', formatBigIntVal(nFact)],
          ['(n − r)!', formatBigIntVal(nrFact)],
          ...(isPerm ? [] : [['r!', formatBigIntVal(rFact)]]),
          ['Cancelled Product (nPr)', `${cancelExpr} = ${formatBigIntVal(permBig)}`],
          ...(isPerm ? [] : [['Divide by r!', `${formatBigIntVal(permBig)} / ${formatBigIntVal(rFact)} = ${chosenStr}`]]),
        ],
      },
      {
        title: `FINAL ANSWER — ${isPerm ? 'nPr' : 'nCr'}`,
        description: opContext,
        type: 'FINAL',
        rows: [[isPerm ? `P(${N}, ${R})` : `C(${N}, ${R})`, chosenStr]],
      }
    ),
  };
}

export function bayesTheoremCalc({
  subMode = 'BAYES_TABLE',
  pA = 0.2,
  pB = 0.15,
  pAandB = 0.06,
  hypotheses = [
    { name: 'Supplier A', prior: 0.5, likelihood: 0.02 },
    { name: 'Supplier B', prior: 0.3, likelihood: 0.04 },
    { name: 'Supplier C', prior: 0.2, likelihood: 0.05 },
  ],
} = {}) {
  const sm = String(subMode || 'BAYES_TABLE').trim().toUpperCase();

  if (sm === 'CONDITIONAL') {
    const a = Number(pA);
    const b = Number(pB);
    const ab = Number(pAandB);
    if (![a, b, ab].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) {
      throw new Error('All probabilities P(A), P(B), and P(A ∩ B) must lie in [0, 1].');
    }
    if (b <= 0) {
      throw new Error('Conditional probability P(A | B) requires P(B) > 0.');
    }
    if (ab > Math.min(a, b) + 1e-9) {
      throw new Error('Joint probability P(A ∩ B) cannot exceed min(P(A), P(B)).');
    }
    const pAGivenB = ab / b;
    const pBGivenA = a > 0 ? ab / a : null;
    const pAUnionB = Math.min(1, Math.max(0, a + b - ab));
    const prod = a * b;
    const isIndependent = Math.abs(ab - prod) < 1e-6;

    return {
      mode: 'BAYES',
      subMode: 'CONDITIONAL',
      title: 'CONDITIONAL PROBABILITY & INDEPENDENCE CHECK',
      pA: a,
      pB: b,
      pAandB: ab,
      pAGivenB,
      pBGivenA,
      pAUnionB,
      isIndependent,
      metrics: [
        { label: 'P(A | B)', value: fmt(pAGivenB, 4), primary: true },
        { label: 'P(B | A)', value: pBGivenA !== null ? fmt(pBGivenA, 4) : 'N/A' },
        { label: 'P(A ∪ B)', value: fmt(pAUnionB, 4) },
        { label: 'INDEPENDENT?', value: isIndependent ? 'YES' : 'NO' },
      ],
      conclusion: isIndependent
        ? `Events A and B are statistically independent because P(A ∩ B) = ${fmt(ab, 4)} matches P(A)·P(B) = ${fmt(prod, 4)}.`
        : `Events A and B are dependent: knowing B occurred updates probability of A from ${fmt(a, 4)} to P(A | B) = ${fmt(pAGivenB, 4)}.`,
      steps: makeSteps(
        {
          title: 'STEP 1 — GIVEN EVENT PROBABILITIES',
          description: 'Inspection / operational event inputs (0 ≤ P ≤ 1).',
          type: 'GIVEN',
          rows: [
            ['P(A)', fmt(a, 6)],
            ['P(B)', fmt(b, 6)],
            ['Joint P(A ∩ B)', fmt(ab, 6)],
          ],
        },
        {
          title: 'FINAL ANSWER — CONDITIONAL & UNION METRICS',
          description: 'P(A | B) = P(A ∩ B) / P(B); independence holds when P(A ∩ B) = P(A)·P(B).',
          type: 'FINAL',
          rows: [
            ['P(A | B) = P(A ∩ B) / P(B)', fmt(pAGivenB, 6)],
            ['P(B | A) = P(A ∩ B) / P(A)', pBGivenA !== null ? fmt(pBGivenA, 6) : 'Undefined (P(A) = 0)'],
            ['P(A ∪ B) = P(A) + P(B) − P(A ∩ B)', fmt(pAUnionB, 6)],
            ['P(A) · P(B)', fmt(prod, 6)],
            ['Independent?', isIndependent ? 'YES (|P(A∩B) − P(A)P(B)| < 10⁻⁶)' : 'NO (dependent events)'],
          ],
        }
      ),
    };
  }

  // BAYES_TABLE
  const rawList = Array.isArray(hypotheses) ? hypotheses : [];
  if (rawList.length < 2 || rawList.length > 5) {
    throw new Error("Bayes' Theorem table requires 2 to 5 mutually exclusive states/hypotheses.");
  }
  const parsed = rawList.map((item, idx) => {
    const name = String(item?.name || `State ${idx + 1}`).trim() || `State ${idx + 1}`;
    const prior = Number(item?.prior);
    const likelihood = Number(item?.likelihood);
    if (!Number.isFinite(prior) || prior < 0 || prior > 1) {
      throw new Error(`Prior P(${name}) must be between 0 and 1.`);
    }
    if (!Number.isFinite(likelihood) || likelihood < 0 || likelihood > 1) {
      throw new Error(`Likelihood P(B | ${name}) must be between 0 and 1.`);
    }
    return { name, prior, likelihood };
  });

  const priorSum = parsed.reduce((s, r) => s + r.prior, 0);
  if (Math.abs(priorSum - 1) > 1e-3) {
    throw new Error(`Prior probabilities must sum to 1.0 (currently ${fmt(priorSum, 4)}).`);
  }

  const totalProb = parsed.reduce((s, r) => s + r.prior * r.likelihood, 0);
  if (!(totalProb > 0)) {
    throw new Error('Law of Total Probability P(B) must be greater than 0 to compute posteriors.');
  }

  const rows = parsed.map((r) => {
    const joint = r.prior * r.likelihood;
    const posterior = joint / totalProb;
    return { ...r, joint, posterior };
  });

  const mostLikely = rows.reduce((best, cur) => (cur.posterior > best.posterior ? cur : best), rows[0]);
  const totalExpr = rows.map((r) => `(${fmt(r.prior, 4)} × ${fmt(r.likelihood, 4)})`).join(' + ');

  return {
    mode: 'BAYES',
    subMode: 'BAYES_TABLE',
    title: "BAYES' THEOREM & POSTERIOR UPDATING TABLE",
    totalProb,
    rows,
    mostLikely,
    metrics: [
      { label: 'TOTAL P(B)', value: fmt(totalProb, 4), primary: true },
      { label: 'MOST LIKELY STATE', value: mostLikely.name },
      { label: `P(${mostLikely.name} | B)`, value: fmt(mostLikely.posterior, 4) },
      { label: 'STATES', value: String(rows.length) },
    ],
    conclusion: `Given evidence B occurred (P(B) = ${fmt(totalProb, 4)}), the most likely state is "${mostLikely.name}" with posterior probability ${fmt(mostLikely.posterior, 4)} (${fmt(mostLikely.posterior * 100, 2)}%).`,
    steps: makeSteps(
      {
        title: 'STEP 1 — PRIOR PROBABILITIES & LIKELIHOODS',
        description: 'Mutually exclusive, collectively exhaustive hypotheses Aᵢ (∑ P(Aᵢ) = 1).',
        type: 'GIVEN',
        rows: rows.map((r) => [r.name, `Prior = ${fmt(r.prior, 4)} · P(B | ${r.name}) = ${fmt(r.likelihood, 4)}`]),
      },
      {
        title: 'STEP 2 — LAW OF TOTAL PROBABILITY P(B)',
        description: 'P(B) = ∑ P(Aᵢ) · P(B | Aᵢ)',
        type: 'STEPS',
        rows: [
          ['Term-by-Term Sum', totalExpr],
          ['Total Probability P(B)', fmt(totalProb, 6)],
        ],
      },
      {
        title: "FINAL ANSWER — BAYES' POSTERIOR UPDATING TABLE",
        description: 'P(Aᵢ | B) = [P(Aᵢ) · P(B | Aᵢ)] / P(B)',
        type: 'CUSTOM_TABLE',
        table: {
          title: 'BAYES POSTERIOR TABLE',
          headers: ['State / Hypothesis (Aᵢ)', 'Prior P(Aᵢ)', 'Likelihood P(B|Aᵢ)', 'Joint P(Aᵢ ∩ B)', 'Posterior P(Aᵢ|B)'],
          rows: [
            ...rows.map((r) => [
              r.name,
              fmt(r.prior, 4),
              fmt(r.likelihood, 4),
              fmt(r.joint, 6),
              `${fmt(r.posterior, 6)} (${fmt(r.posterior * 100, 2)}%)`,
            ]),
            ['TOTAL', fmt(priorSum, 4), '—', fmt(totalProb, 6), '1.0000 (100.00%)'],
          ],
        },
      }
    ),
  };
}

/* ───────────────────────── Dispatcher & Random Generator ───────────────────────── */

export function runStatisticalAnalysis(mode, input = {}) {
  const normalized = String(mode || 'DESCRIPTIVE').toUpperCase();
  if (['DESCRIPTIVE', 'DESCRIPTIVE_STATS', 'CI'].includes(normalized)) {
    return descriptiveStats(input.data, input.confidence ?? 0.95);
  }
  if (['COMBINATORICS', 'COUNTING', 'PERMUTATIONS', 'COMBINATIONS'].includes(normalized)) {
    return combinatoricsCalc(input);
  }
  if (['BAYES', 'CONDITIONAL', 'BAYES_THEOREM'].includes(normalized)) {
    return bayesTheoremCalc(input);
  }
  if (['DISTRIBUTION', 'PROBABILITY_DISTRIBUTIONS'].includes(normalized)) {
    return probabilityDistribution(input);
  }
  if (['HYPOTHESIS', 'HYPOTHESIS_TESTING'].includes(normalized)) {
    return hypothesisTest(input);
  }
  if (['CORRELATION', 'REGRESSION', 'CORRELATION_REGRESSION'].includes(normalized)) {
    return correlationRegression(input.xData, input.yData, input);
  }
  if (['NONPARAMETRIC', 'NONPARAMETRIC_TESTS'].includes(normalized)) {
    return nonparametricTest(input);
  }
  if (['FITTING', 'DISTRIBUTION_FITTING', 'DISTRIBUTION_FITTING_TESTS'].includes(normalized)) {
    return distributionFitting(input);
  }
  throw new Error(`Unknown statistical analysis mode: ${mode}`);
}

export function generateRandomStatProblem(mode = 'DESCRIPTIVE') {
  const m = String(mode || 'DESCRIPTIVE').toUpperCase();
  const rInt = (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo;

  if (m === 'COMBINATORICS') {
    const pick = ['COMBINATION', 'PERMUTATION', 'FUNDAMENTAL_COUNTING'][rInt(0, 2)];
    if (pick === 'FUNDAMENTAL_COUNTING') {
      return {
        rule: 'FUNDAMENTAL_COUNTING',
        stages: [rInt(2, 5), rInt(2, 4), rInt(2, 5)],
        context: 'Assembly routing & component configuration options',
      };
    }
    const n = rInt(6, 12);
    const r = rInt(2, Math.min(4, n - 1));
    return {
      rule: pick,
      n,
      r,
      context:
        pick === 'PERMUTATION'
          ? 'Assigning r priority jobs to n ordered workstation slots'
          : 'Selecting r units from a production lot of n for QA inspection',
    };
  }
  if (m === 'BAYES') {
    const scenarios = [
      {
        subMode: 'BAYES_TABLE',
        hypotheses: [
          { name: 'Supplier A', prior: 0.5, likelihood: 0.02 },
          { name: 'Supplier B', prior: 0.3, likelihood: 0.04 },
          { name: 'Supplier C', prior: 0.2, likelihood: 0.05 },
        ],
      },
      {
        subMode: 'BAYES_TABLE',
        hypotheses: [
          { name: 'Machine Good', prior: 0.75, likelihood: 0.03 },
          { name: 'Machine Worn', prior: 0.25, likelihood: 0.18 },
        ],
      },
      {
        subMode: 'BAYES_TABLE',
        hypotheses: [
          { name: 'High Demand', prior: 0.4, likelihood: 0.75 },
          { name: 'Low Demand', prior: 0.6, likelihood: 0.2 },
        ],
      },
    ];
    return scenarios[rInt(0, scenarios.length - 1)];
  }

  if (m === 'DISTRIBUTION') {
    const pick = ['normal', 'binomial', 'poisson', 'exponential', 'uniform', 't', 'chisquare', 'geometric', 'hypergeometric'];
    const distribution = pick[rInt(0, pick.length - 1)];
    if (distribution === 'normal') return { distribution, mean: 100, sd: 15, x: rInt(80, 125) };
    if (distribution === 'binomial') return { distribution, trials: rInt(8, 20), probability: 0.4, x: rInt(2, 8) };
    if (distribution === 'poisson') return { distribution, rate: rInt(2, 6), x: rInt(1, 7) };
    if (distribution === 'exponential') return { distribution, rate: 0.5, x: rInt(1, 5) };
    if (distribution === 'uniform') return { distribution, a: 10, b: 30, x: rInt(12, 28) };
    if (distribution === 't') return { distribution, df: rInt(5, 25), x: Number((Math.random() * 2.5).toFixed(2)) };
    if (distribution === 'chisquare') return { distribution, df: rInt(3, 12), x: rInt(4, 15) };
    if (distribution === 'geometric') return { distribution, probability: 0.25, x: rInt(1, 6) };
    return { distribution, popSize: 40, popSuccess: 15, trials: 8, x: rInt(1, 5) };
  }
  if (m === 'HYPOTHESIS') {
    const base = Array.from({ length: 10 }, () => rInt(42, 62));
    return { test: 'ONE_SAMPLE_T', data: base, mu0: 50, alpha: 0.05, tail: 'TWO_TAILED' };
  }
  if (m === 'CORRELATION') {
    const xData = Array.from({ length: 8 }, (_, i) => i * 2 + rInt(1, 3));
    const slope = rInt(2, 4);
    const yData = xData.map((v) => v * slope + rInt(1, 6));
    return { xData, yData, alpha: 0.05 };
  }
  if (m === 'NONPARAMETRIC') {
    const data = Array.from({ length: 10 }, () => rInt(10, 35));
    return { test: 'WILCOXON', data, hypothesizedMedian: 20, alpha: 0.05, tail: 'TWO_TAILED' };
  }
  if (m === 'FITTING') {
    const data = Array.from({ length: 18 }, () => rInt(15, 45) + Math.round((Math.random() - 0.5) * 6));
    return { data, distribution: 'auto', bins: 5, alpha: 0.05 };
  }
  return { data: Array.from({ length: 10 }, () => rInt(12, 48)), confidence: 0.95 };
}
