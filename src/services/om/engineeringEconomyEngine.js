/**
 * engineeringEconomyEngine.js
 * Pure JS 17th CIE Engineering Economy math engine (zero UI dependencies).
 * Modes:
 *   - TVM: Time Value of Money & Equivalence (F/P, P/F, A/P, P/A, F/A, A/F, P/G, A/G, i_eff)
 *   - PROJECT: PW, AW, FW, IRR, B/C Ratio, Simple & Discounted Payback
 *   - DEPRECIATION: Straight-Line (SL), Declining Balance / DDB, SYD, MACRS (3/5/7/10-yr)
 *   - BREAKEVEN: CVP Break-Even (units, revenue, CM) & Defender vs. Challenger EUAC Replacement
 */

const MACRS_TABLES = {
  3: [0.3333, 0.4445, 0.1481, 0.0741],
  5: [0.2, 0.32, 0.192, 0.1152, 0.1152, 0.0576],
  7: [0.1429, 0.2449, 0.1749, 0.1249, 0.0893, 0.0892, 0.0893, 0.0446],
  10: [0.1, 0.18, 0.144, 0.1152, 0.0922, 0.0737, 0.0655, 0.0655, 0.0656, 0.0655, 0.0328],
};

const round = (v, d = 4) => (Number.isFinite(v) ? Number(v.toFixed(d)) : null);
const fmtMoney = (v) =>
  Number.isFinite(v)
    ? `${v < 0 ? '-' : ''}$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : 'N/A';
const fmtPct = (v) => (Number.isFinite(v) ? `${(v * 100).toFixed(4)}%` : 'N/A');

function capitalRecoveryFactor(i, n) {
  if (n <= 0) return NaN;
  if (Math.abs(i) < 1e-12) return 1 / n;
  const g = (1 + i) ** n;
  return (i * g) / (g - 1);
}

function presentWorthFactorA(i, n) {
  if (n <= 0) return NaN;
  if (Math.abs(i) < 1e-12) return n;
  const g = (1 + i) ** n;
  return (g - 1) / (i * g);
}

function solveTVM(input = {}) {
  const principal = Number(input.principal ?? 10000);
  const annualSeries = Number(input.annualSeries ?? 0);
  const gradient = Number(input.gradient ?? 0);
  const nominalRatePct = Number(input.ratePct ?? 8);
  const n = Math.max(1, Math.round(Number(input.n ?? 5)));
  const compoundingPerYear = Math.max(1, Math.round(Number(input.compoundingPerYear ?? 1)));
  const continuous = Boolean(input.continuous);

  if (!Number.isFinite(nominalRatePct) || nominalRatePct < -50 || nominalRatePct > 500) {
    throw new Error('Interest rate must be between -50% and 500%.');
  }
  const r = nominalRatePct / 100;
  const iEff = continuous ? Math.exp(r) - 1 : (1 + r / compoundingPerYear) ** compoundingPerYear - 1;
  const i = iEff;

  const g = (1 + i) ** n;
  const FP = g;
  const PF = 1 / g;
  const FA = Math.abs(i) < 1e-12 ? n : (g - 1) / i;
  const AF = 1 / FA;
  const PA = presentWorthFactorA(i, n);
  const AP = capitalRecoveryFactor(i, n);
  const PG =
    Math.abs(i) < 1e-12
      ? (n * (n - 1)) / 2
      : ((g - 1) / (i * i * g)) - n / (i * g);
  const AG =
    Math.abs(i) < 1e-12
      ? (n - 1) / 2
      : 1 / i - n / (g - 1);

  const futureFromP = principal * FP;
  const presentFromF = principal * PF;
  const presentEquivalent = principal + annualSeries * PA + gradient * PG;
  const annualEquivalent = presentEquivalent * AP;
  const futureEquivalent = presentEquivalent * FP;

  const steps = [
    `Nominal rate r = ${nominalRatePct}% compounded ${continuous ? 'continuously' : `${compoundingPerYear}×/year`} over n = ${n} years.`,
    continuous
      ? `Effective Annual Interest Rate: i_eff = e^r − 1 = e^${r.toFixed(4)} − 1 = ${fmtPct(iEff)}.`
      : `Effective Annual Interest Rate: i_eff = (1 + r/m)^m − 1 = (1 + ${r.toFixed(4)}/${compoundingPerYear})^${compoundingPerYear} − 1 = ${fmtPct(iEff)}.`,
    `Single-Payment Factors: (F/P, i, n) = ${FP.toFixed(6)}, (P/F, i, n) = ${PF.toFixed(6)}.`,
    `Uniform-Series Factors: (F/A) = ${FA.toFixed(6)}, (A/F) = ${AF.toFixed(6)}, (P/A) = ${PA.toFixed(6)}, (A/P) = ${AP.toFixed(6)}.`,
    `Arithmetic Gradient Factors: (P/G) = ${PG.toFixed(6)}, (A/G) = ${AG.toFixed(6)}.`,
    `Combined Equivalence: PW = P + A(P/A) + G(P/G) = ${fmtMoney(presentEquivalent)}; AW = PW(A/P) = ${fmtMoney(annualEquivalent)}; FW = PW(F/P) = ${fmtMoney(futureEquivalent)}.`,
  ];

  return {
    mode: 'TVM',
    title: 'TIME VALUE OF MONEY & EQUIVALENCE',
    metrics: [
      { label: 'EFFECTIVE RATE (i_eff)', value: fmtPct(iEff) },
      { label: 'FUTURE WORTH OF P (F/P)', value: fmtMoney(futureFromP) },
      { label: 'PRESENT WORTH OF F (P/F)', value: fmtMoney(presentFromF) },
      { label: 'EQUIVALENT PW', value: fmtMoney(presentEquivalent) },
      { label: 'EQUIVALENT AW (EUAC)', value: fmtMoney(annualEquivalent) },
      { label: 'EQUIVALENT FW', value: fmtMoney(futureEquivalent) },
    ],
    factors: [
      { symbol: '(F/P, i, n)', formula: '(1 + i)^n', value: round(FP, 6) },
      { symbol: '(P/F, i, n)', formula: '1 / (1 + i)^n', value: round(PF, 6) },
      { symbol: '(F/A, i, n)', formula: '((1 + i)^n − 1) / i', value: round(FA, 6) },
      { symbol: '(A/F, i, n)', formula: 'i / ((1 + i)^n − 1)', value: round(AF, 6) },
      { symbol: '(P/A, i, n)', formula: '((1 + i)^n − 1) / [i(1 + i)^n]', value: round(PA, 6) },
      { symbol: '(A/P, i, n)', formula: '[i(1 + i)^n] / ((1 + i)^n − 1)', value: round(AP, 6) },
      { symbol: '(P/G, i, n)', formula: '[(1+i)^n − in − 1] / [i²(1+i)^n]', value: round(PG, 6) },
      { symbol: '(A/G, i, n)', formula: '1/i − n / ((1+i)^n − 1)', value: round(AG, 6) },
    ],
    steps,
    summary: { iEff: round(iEff, 6), FP: round(FP, 6), PF: round(PF, 6), PW: round(presentEquivalent, 2), AW: round(annualEquivalent, 2), FW: round(futureEquivalent, 2) },
  };
}

function npvAtRate(cashFlows, rate) {
  return cashFlows.reduce((acc, cf, t) => acc + cf / (1 + rate) ** t, 0);
}

function computeIRR(cashFlows) {
  const hasPos = cashFlows.some((c) => c > 0);
  const hasNeg = cashFlows.some((c) => c < 0);
  if (!hasPos || !hasNeg) return null;

  // Scan for sign change between -90% and +500%
  const grid = [];
  for (let r = -0.9; r <= 5.0; r += 0.05) {
    grid.push([r, npvAtRate(cashFlows, r)]);
  }
  let lo = null;
  let hi = null;
  for (let k = 0; k < grid.length - 1; k += 1) {
    const [r1, f1] = grid[k];
    const [r2, f2] = grid[k + 1];
    if (f1 === 0) return r1;
    if (f1 * f2 < 0) {
      lo = r1;
      hi = r2;
      break;
    }
  }
  if (lo === null || hi === null) return null;
  for (let iter = 0; iter < 80; iter += 1) {
    const mid = (lo + hi) / 2;
    const fMid = npvAtRate(cashFlows, mid);
    const fLo = npvAtRate(cashFlows, lo);
    if (Math.abs(fMid) < 1e-8) return mid;
    if (fLo * fMid <= 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

function solveProjectEval(input = {}) {
  const marrPct = Number(input.marrPct ?? 10);
  const rawFlows = Array.isArray(input.cashFlows)
    ? input.cashFlows.map(Number).filter((v) => Number.isFinite(v))
    : [-50000, 15000, 18000, 20000, 22000, 16000];
  if (rawFlows.length < 2) {
    throw new Error('Enter at least 2 cash flows (Year 0 initial investment + at least Year 1).');
  }
  const i = marrPct / 100;
  const n = rawFlows.length - 1;
  const pw = npvAtRate(rawFlows, i);
  const fw = pw * (1 + i) ** n;
  const aw = pw * capitalRecoveryFactor(i, n);
  const irr = computeIRR(rawFlows);

  let pvBenefits = 0;
  let pvCosts = 0;
  let cumSimple = 0;
  let cumDisc = 0;
  let simplePayback = null;
  let discPayback = null;

  const schedule = rawFlows.map((cf, t) => {
    const discFactor = 1 / (1 + i) ** t;
    const pv = cf * discFactor;
    if (cf >= 0) pvBenefits += pv;
    else pvCosts += Math.abs(pv);

    const prevSimple = cumSimple;
    cumSimple += cf;
    if (simplePayback === null && t > 0 && prevSimple < 0 && cumSimple >= 0 && cf > 0) {
      simplePayback = t - 1 + Math.abs(prevSimple) / cf;
    }

    const prevDisc = cumDisc;
    cumDisc += pv;
    if (discPayback === null && t > 0 && prevDisc < 0 && cumDisc >= 0 && pv > 0) {
      discPayback = t - 1 + Math.abs(prevDisc) / pv;
    }

    return { year: t, cashFlow: round(cf, 2), pv: round(pv, 2), cumSimple: round(cumSimple, 2), cumDisc: round(cumDisc, 2) };
  });

  const bcRatio = pvCosts > 0 ? pvBenefits / pvCosts : null;
  const decision = pw >= 0 ? 'ACCEPT (PW ≥ 0)' : 'REJECT (PW < 0)';

  const steps = [
    `MARR = ${marrPct}%, Horizon n = ${n} years, Cash flows = [${rawFlows.map((v) => fmtMoney(v)).join(', ')}].`,
    `Present Worth: PW = ∑ CFₜ / (1 + i)^t = ${fmtMoney(pw)} → ${decision}.`,
    `Annual Worth: AW = PW × (A/P, ${marrPct}%, ${n}) = ${fmtMoney(aw)}.`,
    `Future Worth: FW = PW × (F/P, ${marrPct}%, ${n}) = ${fmtMoney(fw)}.`,
    `Internal Rate of Return (IRR where PW(i*) = 0): ${irr !== null ? fmtPct(irr) : 'No unique real root in [−90%, 500%]'}.`,
    `Benefit–Cost Ratio: B/C = PV(Benefits) / PV(Costs) = ${fmtMoney(pvBenefits)} / ${fmtMoney(pvCosts)} = ${bcRatio !== null ? bcRatio.toFixed(4) : 'N/A'}.`,
    `Simple Payback = ${simplePayback !== null ? `${simplePayback.toFixed(2)} yrs` : 'Not recovered'}; Discounted Payback = ${discPayback !== null ? `${discPayback.toFixed(2)} yrs` : 'Not recovered'}.`,
  ];

  return {
    mode: 'PROJECT',
    title: 'PROJECT EVALUATION (PW · AW · FW · IRR · B/C)',
    metrics: [
      { label: 'DECISION', value: decision },
      { label: 'PRESENT WORTH (PW)', value: fmtMoney(pw) },
      { label: 'ANNUAL WORTH (AW)', value: fmtMoney(aw) },
      { label: 'FUTURE WORTH (FW)', value: fmtMoney(fw) },
      { label: 'IRR (i*)', value: irr !== null ? fmtPct(irr) : 'N/A' },
      { label: 'B/C RATIO', value: bcRatio !== null ? bcRatio.toFixed(4) : 'N/A' },
      { label: 'SIMPLE PAYBACK', value: simplePayback !== null ? `${simplePayback.toFixed(2)} yrs` : 'N/R' },
      { label: 'DISCOUNTED PAYBACK', value: discPayback !== null ? `${discPayback.toFixed(2)} yrs` : 'N/R' },
    ],
    table: {
      columns: ['YEAR', 'CASH FLOW', 'PV @ MARR', 'CUM. SIMPLE', 'CUM. DISCOUNTED'],
      rows: schedule.map((r) => [
        r.year,
        fmtMoney(r.cashFlow),
        fmtMoney(r.pv),
        fmtMoney(r.cumSimple),
        fmtMoney(r.cumDisc),
      ]),
    },
    steps,
    summary: { pw: round(pw, 2), aw: round(aw, 2), fw: round(fw, 2), irr: irr !== null ? round(irr, 6) : null, bcRatio: bcRatio !== null ? round(bcRatio, 4) : null },
  };
}

function solveDepreciation(input = {}) {
  const cost = Number(input.cost ?? 100000);
  const salvage = Number(input.salvage ?? 10000);
  const life = Math.max(1, Math.min(30, Math.round(Number(input.life ?? 5))));
  const method = String(input.depMethod || 'SL').toUpperCase();
  const dbFactor = Number(input.dbFactor ?? 2);

  if (!(cost > 0)) throw new Error('Initial cost (B) must be greater than 0.');
  if (salvage < 0 || salvage >= cost) throw new Error('Salvage value (S) must satisfy 0 ≤ S < B.');

  const rows = [];
  const steps = [`Asset Cost B = ${fmtMoney(cost)}, Salvage S = ${fmtMoney(salvage)}, Useful Life N = ${life} yrs, Method = ${method}.`];

  if (method === 'SL') {
    const dep = (cost - salvage) / life;
    let bv = cost;
    steps.push(`Straight-Line Formula: Dₜ = (B − S) / N = (${fmtMoney(cost)} − ${fmtMoney(salvage)}) / ${life} = ${fmtMoney(dep)}/yr.`);
    for (let t = 1; t <= life; t += 1) {
      bv -= dep;
      rows.push([t, fmtMoney(dep), fmtMoney(dep * t), fmtMoney(Math.max(salvage, bv))]);
    }
  } else if (method === 'DDB' || method === 'DB') {
    const rate = Math.min(1, dbFactor / life);
    let bv = cost;
    let acc = 0;
    steps.push(`Declining Balance Rate: d = ${dbFactor}/N = ${(rate * 100).toFixed(4)}%/yr. Dₜ = d × BVₜ₋₁ (floored at S).`);
    for (let t = 1; t <= life; t += 1) {
      let dep = bv * rate;
      if (bv - dep < salvage) dep = Math.max(0, bv - salvage);
      bv -= dep;
      acc += dep;
      rows.push([t, fmtMoney(dep), fmtMoney(acc), fmtMoney(bv)]);
    }
  } else if (method === 'SYD') {
    const sydSum = (life * (life + 1)) / 2;
    let bv = cost;
    let acc = 0;
    steps.push(`Sum-of-the-Years'-Digits: SYD = N(N+1)/2 = ${sydSum}. Dₜ = [(N − t + 1) / SYD] × (B − S).`);
    for (let t = 1; t <= life; t += 1) {
      const dep = ((life - t + 1) / sydSum) * (cost - salvage);
      bv -= dep;
      acc += dep;
      rows.push([t, fmtMoney(dep), fmtMoney(acc), fmtMoney(Math.max(salvage, bv))]);
    }
  } else if (method === 'MACRS') {
    const macrsClass = MACRS_TABLES[life] ? life : 5;
    const rates = MACRS_TABLES[macrsClass];
    let bv = cost;
    let acc = 0;
    steps.push(`MACRS ${macrsClass}-Year GDS Recovery (salvage ignored, half-year convention over ${rates.length} tax years).`);
    rates.forEach((rate, idx) => {
      const dep = cost * rate;
      bv -= dep;
      acc += dep;
      rows.push([`${idx + 1} (${(rate * 100).toFixed(2)}%)`, fmtMoney(dep), fmtMoney(acc), fmtMoney(Math.max(0, bv))]);
    });
  } else {
    throw new Error(`Unsupported depreciation method: ${method}`);
  }

  return {
    mode: 'DEPRECIATION',
    title: `DEPRECIATION SCHEDULE (${method})`,
    metrics: [
      { label: 'FIRST COST (B)', value: fmtMoney(cost) },
      { label: 'SALVAGE VALUE (S)', value: fmtMoney(salvage) },
      { label: 'DEPRECIABLE BASE', value: fmtMoney(method === 'MACRS' ? cost : cost - salvage) },
      { label: 'YEAR 1 DEPRECIATION', value: rows[0]?.[1] || 'N/A' },
    ],
    table: {
      columns: ['YEAR', 'DEPRECIATION (Dₜ)', 'ACCUMULATED DEP.', 'BOOK VALUE (BVₜ)'],
      rows,
    },
    steps,
    summary: { method, cost, salvage, life, yearCount: rows.length },
  };
}

function solveBreakEvenAndReplacement(input = {}) {
  const fixedCost = Number(input.fixedCost ?? 40000);
  const pricePerUnit = Number(input.pricePerUnit ?? 50);
  const varCostPerUnit = Number(input.varCostPerUnit ?? 30);
  const targetUnits = Number(input.targetUnits ?? 3000);

  const cm = pricePerUnit - varCostPerUnit;
  if (!(cm > 0)) throw new Error('Unit price must exceed variable cost per unit (positive Contribution Margin).');
  const cmRatio = cm / pricePerUnit;
  const bepUnits = fixedCost / cm;
  const bepRevenue = fixedCost / cmRatio;
  const profitAtQ = cm * targetUnits - fixedCost;

  // Optional Defender vs. Challenger EUAC Replacement Analysis
  const ratePct = Number(input.ratePct ?? 10);
  const i = ratePct / 100;
  const defP = Number(input.defCost ?? 18000);
  const defS = Number(input.defSalvage ?? 3000);
  const defOp = Number(input.defAnnualCost ?? 6500);
  const defN = Math.max(1, Math.round(Number(input.defLife ?? 4)));
  const chaP = Number(input.chaCost ?? 42000);
  const chaS = Number(input.chaSalvage ?? 8000);
  const chaOp = Number(input.chaAnnualCost ?? 3200);
  const chaN = Math.max(1, Math.round(Number(input.chaLife ?? 6)));

  const defEUAC = defP * capitalRecoveryFactor(i, defN) - defS * (capitalRecoveryFactor(i, defN) - i) + defOp;
  const chaEUAC = chaP * capitalRecoveryFactor(i, chaN) - chaS * (capitalRecoveryFactor(i, chaN) - i) + chaOp;
  const replaceWinner = chaEUAC < defEUAC ? 'REPLACE (CHALLENGER LOWER EUAC)' : 'KEEP DEFENDER (LOWER EUAC)';

  const steps = [
    `Contribution Margin: CM = P − v = ${fmtMoney(pricePerUnit)} − ${fmtMoney(varCostPerUnit)} = ${fmtMoney(cm)}/unit (CMR = ${(cmRatio * 100).toFixed(2)}%).`,
    `Break-Even Quantity: Q_BE = FC / CM = ${fmtMoney(fixedCost)} / ${fmtMoney(cm)} = ${bepUnits.toFixed(2)} units.`,
    `Break-Even Revenue: R_BE = FC / CMR = ${fmtMoney(bepRevenue)}. Profit at Q = ${targetUnits}: ${fmtMoney(profitAtQ)}.`,
    `Replacement EUAC @ ${ratePct}%: EUAC = P(A/P, i, N) − S(A/F, i, N) + AOC.`,
    `Defender EUAC = ${fmtMoney(defEUAC)}/yr; Challenger EUAC = ${fmtMoney(chaEUAC)}/yr → ${replaceWinner}.`,
  ];

  return {
    mode: 'BREAKEVEN',
    title: 'BREAK-EVEN (CVP) & REPLACEMENT (EUAC)',
    metrics: [
      { label: 'CONTRIBUTION MARGIN', value: fmtMoney(cm) },
      { label: 'CM RATIO', value: `${(cmRatio * 100).toFixed(2)}%` },
      { label: 'BREAK-EVEN UNITS', value: `${bepUnits.toFixed(2)}` },
      { label: 'BREAK-EVEN REVENUE', value: fmtMoney(bepRevenue) },
      { label: `PROFIT @ Q=${targetUnits}`, value: fmtMoney(profitAtQ) },
      { label: 'DEFENDER EUAC', value: fmtMoney(defEUAC) },
      { label: 'CHALLENGER EUAC', value: fmtMoney(chaEUAC) },
      { label: 'DECISION', value: replaceWinner },
    ],
    table: {
      columns: ['ALTERNATIVE', 'FIRST COST / MV', 'SALVAGE', 'ANNUAL O&M', 'LIFE', 'EUAC / YR'],
      rows: [
        ['DEFENDER', fmtMoney(defP), fmtMoney(defS), fmtMoney(defOp), `${defN} yrs`, fmtMoney(defEUAC)],
        ['CHALLENGER', fmtMoney(chaP), fmtMoney(chaS), fmtMoney(chaOp), `${chaN} yrs`, fmtMoney(chaEUAC)],
      ],
    },
    steps,
    summary: { bepUnits: round(bepUnits, 2), bepRevenue: round(bepRevenue, 2), cm: round(cm, 2), defEUAC: round(defEUAC, 2), chaEUAC: round(chaEUAC, 2) },
  };
}

export function runEngineeringEconomy(mode = 'TVM', input = {}) {
  const m = String(mode || 'TVM').toUpperCase();
  if (m === 'TVM') return solveTVM(input);
  if (m === 'PROJECT') return solveProjectEval(input);
  if (m === 'DEPRECIATION') return solveDepreciation(input);
  if (m === 'BREAKEVEN') return solveBreakEvenAndReplacement(input);
  throw new Error(`Unknown Engineering Economy mode: ${mode}`);
}

export function generateRandomEEProblem(mode = 'TVM') {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const m = String(mode || 'TVM').toUpperCase();
  if (m === 'PROJECT') {
    const cap = pick([40000, 50000, 75000, 100000]);
    return {
      marrPct: pick([8, 10, 12]),
      cashFlows: [-cap, Math.round(cap * 0.3), Math.round(cap * 0.35), Math.round(cap * 0.4), Math.round(cap * 0.32)],
    };
  }
  if (m === 'DEPRECIATION') {
    return {
      cost: pick([60000, 80000, 120000, 150000]),
      salvage: pick([5000, 10000, 15000]),
      life: pick([5, 7]),
      depMethod: pick(['SL', 'DDB', 'SYD', 'MACRS']),
      dbFactor: 2,
    };
  }
  if (m === 'BREAKEVEN') {
    const v = pick([20, 25, 30, 35]);
    return {
      fixedCost: pick([30000, 45000, 60000]),
      pricePerUnit: v + pick([15, 20, 25]),
      varCostPerUnit: v,
      targetUnits: pick([2500, 3500, 4000]),
      ratePct: pick([8, 10, 12]),
      defCost: pick([15000, 18000, 22000]),
      defSalvage: 3000,
      defAnnualCost: pick([6000, 7000]),
      defLife: 4,
      chaCost: pick([38000, 45000]),
      chaSalvage: 8000,
      chaAnnualCost: pick([2800, 3500]),
      chaLife: 6,
    };
  }
  return {
    principal: pick([5000, 10000, 15000, 25000]),
    annualSeries: pick([0, 1000, 2000]),
    gradient: pick([0, 250, 500]),
    ratePct: pick([6, 8, 10, 12]),
    n: pick([4, 5, 6, 8, 10]),
    compoundingPerYear: pick([1, 2, 4, 12]),
    continuous: false,
  };
}
