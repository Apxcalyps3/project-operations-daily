const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const variance = (values, sample = true) => {
  const center = mean(values);
  return values.reduce((sum, x) => sum + (x - center) ** 2, 0) / Math.max(1, values.length - (sample ? 1 : 0));
};
const erf = (x) => {
  const sign = Math.sign(x) || 1;
  const z = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * z);
  return sign * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z));
};
const normalCdf = (x, mu = 0, sigma = 1) => 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
const assertData = (data) => {
  const values = (Array.isArray(data) ? data : []).map(Number);
  if (values.length < 2 || values.some((x) => !Number.isFinite(x))) throw new Error('Enter at least two finite numeric observations.');
  return values;
};
const choose = (n, k) => { let out = 1; for (let i = 1; i <= k; i += 1) out *= (n - i + 1) / i; return out; };
const gammaQ = (a, x) => {
  if (x <= 0) return 1;
  const gln = (z) => { const c = [676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7]; let y = z - 1; let s = 0.99999999999980993; c.forEach((v, i) => { s += v / (y + i + 1); }); const t = y + c.length - 0.5; return 0.5 * Math.log(2 * Math.PI) + (y + 0.5) * Math.log(t) - t + Math.log(s); };
  const g = gln(a); let term = 1 / a; let sum = term; let ap = a;
  for (let i = 0; i < 200; i += 1) { ap += 1; term *= x / ap; sum += term; if (Math.abs(term) < Math.abs(sum) * 1e-14) break; }
  if (x < a + 1) return 1 - sum * Math.exp(-x + a * Math.log(x) - g);
  let b = x + 1 - a; let c = 1e30; let d = 1 / b; let h = d;
  for (let i = 1; i < 200; i += 1) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-30) d = 1e-30; c = b + an / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const delta = d * c; h *= delta; if (Math.abs(delta - 1) < 1e-14) break; }
  return Math.exp(-x + a * Math.log(x) - g) * h;
};
const chiSquareP = (statistic, df) => gammaQ(df / 2, statistic / 2);

export function descriptiveStats(data, confidence = 0.95) {
  const x = assertData(data); const n = x.length; const m = mean(x); const sd = Math.sqrt(variance(x));
  const sorted = [...x].sort((a, b) => a - b); const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const z = confidence >= 0.99 ? 2.576 : confidence >= 0.95 ? 1.96 : 1.645; const margin = z * sd / Math.sqrt(n);
  return { n, mean: m, median, variance: variance(x), standardDeviation: sd, min: sorted[0], max: sorted[n - 1], range: sorted[n - 1] - sorted[0], confidence, confidenceInterval: [m - margin, m + margin] };
}
export function probabilityDistribution({ distribution = 'normal', x, mean: mu = 0, sd = 1, trials = 10, probability = 0.5, rate = 1 } = {}) {
  const value = Number(x); const sigma = Number(sd); const p = Number(probability); const n = Number(trials); const lambda = Number(rate);
  if (!Number.isFinite(value)) throw new Error('Provide a finite x value.');
  let cdf; let pdf;
  if (distribution === 'normal') { if (sigma <= 0) throw new Error('Standard deviation must be positive.'); cdf = normalCdf(value, Number(mu), sigma); pdf = Math.exp(-0.5 * ((value - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI)); }
  else if (distribution === 'binomial') { if (!Number.isInteger(n) || n < 0 || p < 0 || p > 1) throw new Error('Binomial inputs require integer n and probability from 0 to 1.'); const k = Math.floor(value); pdf = k < 0 || k > n ? 0 : choose(n, k) * p ** k * (1 - p) ** (n - k); cdf = Array.from({ length: Math.min(n, k) + 1 }, (_, i) => choose(n, i) * p ** i * (1 - p) ** (n - i)).reduce((a, b) => a + b, 0); }
  else if (distribution === 'poisson') { if (lambda < 0) throw new Error('Rate must be nonnegative.'); const k = Math.floor(value); const fact = (m) => { let f = 1; for (let i = 2; i <= m; i += 1) f *= i; return f; }; pdf = k < 0 ? 0 : Math.exp(-lambda) * lambda ** k / fact(k); cdf = Array.from({ length: Math.max(0, k + 1) }, (_, i) => Math.exp(-lambda) * lambda ** i / fact(i)).reduce((a, b) => a + b, 0); }
  else if (distribution === 'exponential') { if (lambda <= 0) throw new Error('Rate must be positive.'); pdf = value < 0 ? 0 : lambda * Math.exp(-lambda * value); cdf = value < 0 ? 0 : 1 - Math.exp(-lambda * value); }
  else throw new Error('Unsupported distribution.');
  return { distribution, x: value, pdf, cdf, upperTail: 1 - cdf };
}
export function hypothesisTest({ data, mu0 = 0, alpha = 0.05 } = {}) {
  const x = assertData(data); const stats = descriptiveStats(x); const standardError = stats.standardDeviation / Math.sqrt(x.length); const t = (stats.mean - Number(mu0)) / standardError;
  const pValue = 2 * (1 - normalCdf(Math.abs(t))); return { test: 'one-sample t (normal approximation)', statistic: t, pValue, alpha: Number(alpha), rejectNull: pValue < alpha, mean: stats.mean, standardError, df: x.length - 1 };
}
export function correlationRegression(xData, yData) {
  const x = assertData(xData); const y = assertData(yData); if (x.length !== y.length) throw new Error('X and Y must have equal lengths.');
  const mx = mean(x); const my = mean(y); const sxx = x.reduce((s, v) => s + (v - mx) ** 2, 0); const syy = y.reduce((s, v) => s + (v - my) ** 2, 0); const sxy = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0); const slope = sxy / sxx;
  return { correlation: sxy / Math.sqrt(sxx * syy), rSquared: (sxy / Math.sqrt(sxx * syy)) ** 2, slope, intercept: my - slope * mx, n: x.length };
}
export function nonparametricTest({ data, hypothesizedMedian = 0 } = {}) {
  const x = assertData(data); const diffs = x.map((v) => v - Number(hypothesizedMedian)).filter((v) => v !== 0); const positives = diffs.filter((v) => v > 0).length; const n = diffs.length;
  const z = n ? (positives - n / 2) / Math.sqrt(n / 4) : 0; return { test: 'sign test', n, positive: positives, negative: n - positives, statistic: z, pValue: 2 * (1 - normalCdf(Math.abs(z))), hypothesizedMedian: Number(hypothesizedMedian) };
}
export function distributionFitting({ data, distribution = 'normal', bins = 5 } = {}) {
  const x = assertData(data); const k = Math.max(3, Math.floor(Number(bins))); const lo = Math.min(...x); const hi = Math.max(...x); const width = (hi - lo) / k || 1; const observed = Array(k).fill(0); x.forEach((v) => observed[Math.min(k - 1, Math.floor((v - lo) / width))]++);
  const mu = mean(x); const sd = Math.sqrt(variance(x)); const sorted = [...x].sort((a, b) => a - b);
  const cdfs = {
    normal: (v) => normalCdf(v, mu, sd || 1),
    exponential: (v) => v < lo ? 0 : 1 - Math.exp(-(v - lo) / Math.max(1e-12, mu - lo)),
    uniform: (v) => Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1))),
  };
  const names = distribution === 'auto' || distribution === 'AUTO' ? Object.keys(cdfs) : [String(distribution).toLowerCase()];
  const fits = names.filter((name) => cdfs[name]).map((name) => {
    const cdf = cdfs[name]; const expected = observed.map((_, i) => { const left = i === 0 ? 0 : cdf(lo + i * width); const right = i === k - 1 ? 1 : cdf(lo + (i + 1) * width); return x.length * Math.max(1e-12, right - left); });
    const chiSquare = observed.reduce((sum, o, i) => sum + (o - expected[i]) ** 2 / Math.max(expected[i], 1e-12), 0); const df = Math.max(1, k - (name === 'uniform' ? 0 : 2) - 1);
    const ksD = sorted.reduce((d, v, i) => Math.max(d, Math.abs(cdf(v) - (i + 1) / x.length), Math.abs(cdf(v) - i / x.length)), 0);
    const ad = -x.length - sorted.reduce((sum, v, i) => sum + (2 * i + 1) * (Math.log(Math.max(1e-12, cdf(v))) + Math.log(Math.max(1e-12, 1 - cdf(sorted[x.length - 1 - i])))), 0) / x.length;
    return { distribution: name, expected, chiSquare, degreesOfFreedom: df, chiSquareP: chiSquareP(chiSquare, df), ksD, andersonDarling: ad };
  });
  if (!fits.length) throw new Error('Choose normal, exponential, uniform, or auto distribution fitting.');
  const best = [...fits].sort((a, b) => a.andersonDarling - b.andersonDarling)[0]; const selected = fits[0];
  return { n: x.length, distribution: selected.distribution, parameters: { mean: mu, standardDeviation: sd, minimum: lo, maximum: hi }, bins: observed.map((o, i) => ({ lower: lo + i * width, upper: lo + (i + 1) * width, observed: o, expected: selected.expected[i] })), chiSquare: selected.chiSquare, degreesOfFreedom: selected.degreesOfFreedom, chiSquarePValue: selected.chiSquareP, ksD: selected.ksD, andersonDarling: selected.andersonDarling, fits, bestFit: best.distribution };
}
export function runStatisticalAnalysis(mode, input = {}) {
  const normalized = String(mode).toUpperCase();
  if (['DESCRIPTIVE', 'DESCRIPTIVE_STATS', 'CI'].includes(normalized)) return descriptiveStats(input.data, input.confidence);
  if (['DISTRIBUTION', 'PROBABILITY_DISTRIBUTIONS'].includes(normalized)) return probabilityDistribution(input);
  if (['HYPOTHESIS', 'HYPOTHESIS_TESTING'].includes(normalized)) return hypothesisTest(input);
  if (['CORRELATION', 'REGRESSION', 'CORRELATION_REGRESSION'].includes(normalized)) return correlationRegression(input.xData, input.yData);
  if (['NONPARAMETRIC', 'NONPARAMETRIC_TESTS'].includes(normalized)) return nonparametricTest(input);
  if (['FITTING', 'DISTRIBUTION_FITTING', 'DISTRIBUTION_FITTING_TESTS'].includes(normalized)) return distributionFitting(input);
  throw new Error(`Unknown statistical analysis mode: ${mode}`);
}
