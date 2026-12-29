/**
 * physicalErgoEngine.js
 * Physical Ergonomics solvers:
 * 1. Revised NIOSH Lifting Equation (RWL, HM/VM/DM/AM/FM/CM, LI, Risk Level)
 * 2. Metabolic Energy Expenditure & Murrell's Rest Allowance
 */

// Standard Revised NIOSH Frequency Multiplier table (Waters et al., 1994)
// Columns: [SHORT (≤1h), MODERATE (1–2h), LONG (2–8h)] × [V < 75cm, V ≥ 75cm]
const FM_TABLE = [
  { maxF: 0.2, shortLow: 1.0, shortHigh: 1.0, modLow: 0.95, modHigh: 0.95, longLow: 0.85, longHigh: 0.85 },
  { maxF: 0.5, shortLow: 0.97, shortHigh: 0.97, modLow: 0.92, modHigh: 0.92, longLow: 0.81, longHigh: 0.81 },
  { maxF: 1, shortLow: 0.94, shortHigh: 0.94, modLow: 0.88, modHigh: 0.88, longLow: 0.75, longHigh: 0.75 },
  { maxF: 2, shortLow: 0.91, shortHigh: 0.91, modLow: 0.84, modHigh: 0.84, longLow: 0.65, longHigh: 0.65 },
  { maxF: 3, shortLow: 0.88, shortHigh: 0.88, modLow: 0.79, modHigh: 0.79, longLow: 0.55, longHigh: 0.55 },
  { maxF: 4, shortLow: 0.84, shortHigh: 0.84, modLow: 0.72, modHigh: 0.72, longLow: 0.45, longHigh: 0.45 },
  { maxF: 5, shortLow: 0.80, shortHigh: 0.80, modLow: 0.60, modHigh: 0.60, longLow: 0.35, longHigh: 0.35 },
  { maxF: 6, shortLow: 0.75, shortHigh: 0.75, modLow: 0.50, modHigh: 0.50, longLow: 0.27, longHigh: 0.27 },
  { maxF: 7, shortLow: 0.70, shortHigh: 0.70, modLow: 0.42, modHigh: 0.42, longLow: 0.22, longHigh: 0.22 },
  { maxF: 8, shortLow: 0.60, shortHigh: 0.60, modLow: 0.35, modHigh: 0.35, longLow: 0.18, longHigh: 0.18 },
  { maxF: 9, shortLow: 0.52, shortHigh: 0.52, modLow: 0.30, modHigh: 0.30, longLow: 0.00, longHigh: 0.15 },
  { maxF: 10, shortLow: 0.45, shortHigh: 0.45, modLow: 0.26, modHigh: 0.26, longLow: 0.00, longHigh: 0.13 },
  { maxF: 11, shortLow: 0.41, shortHigh: 0.41, modLow: 0.00, modHigh: 0.23, longLow: 0.00, longHigh: 0.00 },
  { maxF: 12, shortLow: 0.37, shortHigh: 0.37, modLow: 0.00, modHigh: 0.21, longLow: 0.00, longHigh: 0.00 },
  { maxF: 15, shortLow: 0.00, shortHigh: 0.28, modLow: 0.00, modHigh: 0.00, longLow: 0.00, longHigh: 0.00 },
];

export function lookupFrequencyMultiplier(frequencyF, durationCategory = 'SHORT', isHighV = false) {
  const f = Math.max(0, Number(frequencyF) || 0);
  const dur = String(durationCategory || 'SHORT').toUpperCase();
  const row = FM_TABLE.find((r) => f <= r.maxF);
  if (!row) return 0;
  if (dur === 'LONG') return isHighV ? row.longHigh : row.longLow;
  if (dur === 'MODERATE') return isHighV ? row.modHigh : row.modLow;
  return isHighV ? row.shortHigh : row.shortLow;
}

export function lookupCouplingMultiplier(coupling = 'GOOD', isHighV = false) {
  const c = String(coupling || 'GOOD').toUpperCase();
  if (c === 'GOOD') return 1.0;
  if (c === 'FAIR') return isHighV ? 1.0 : 0.95;
  return 0.90;
}

function r4(v) {
  return Number(Number(v).toFixed(4));
}

export function solveNioshLifting({
  loadWeight = 18,
  horizontalH = 35,
  verticalV = 70,
  travelD = 40,
  asymmetryA = 30,
  frequencyF = 2,
  durationCategory = 'MODERATE',
  coupling = 'FAIR',
  units = 'METRIC',
} = {}) {
  const isMetric = String(units || 'METRIC').toUpperCase() !== 'US';
  const load = Number(loadWeight);
  const H = Number(horizontalH);
  const V = Number(verticalV);
  const D = Number(travelD);
  const A = Math.max(0, Math.min(135, Number(asymmetryA) || 0));
  const F = Math.max(0, Number(frequencyF) || 0);

  if (!Number.isFinite(load) || load <= 0 || !Number.isFinite(H) || H <= 0) {
    return { error: 'Load weight and horizontal distance H must be positive numbers.' };
  }
  if (!Number.isFinite(V) || V < 0 || !Number.isFinite(D) || D <= 0) {
    return { error: 'Vertical height V must be ≥ 0 and travel distance D must be > 0.' };
  }

  const LC = isMetric ? 23 : 51;
  const H0 = isMetric ? 25 : 10;
  const V0 = isMetric ? 75 : 30;
  const D0 = isMetric ? 25 : 10;
  const vCoeff = isMetric ? 0.003 : 0.0075;
  const dCoeff = isMetric ? 4.5 : 1.8;
  const massUnit = isMetric ? 'kg' : 'lb';
  const lenUnit = isMetric ? 'cm' : 'in';

  const HM = Math.min(1.0, H0 / Math.max(H, H0));
  const VM = Math.max(0, Math.min(1.0, 1 - vCoeff * Math.abs(V - V0)));
  const DM = Math.min(1.0, 0.82 + dCoeff / Math.max(D, D0));
  const AM = Math.max(0, Math.min(1.0, 1 - 0.0032 * A));
  const isHighV = V >= V0;
  const FM = lookupFrequencyMultiplier(F, durationCategory, isHighV);
  const CM = lookupCouplingMultiplier(coupling, isHighV);

  const RWL = LC * HM * VM * DM * AM * FM * CM;
  const LI = RWL > 0 ? load / RWL : Infinity;

  let riskLevel = 'LOW / NOMINAL RISK';
  let riskCode = 'SAFE';
  let recommendation = 'Task is acceptable for most healthy workers (LI ≤ 1.0).';
  if (!Number.isFinite(LI) || LI > 3.0) {
    riskLevel = 'HIGH RISK — IMMEDIATE REDESIGN';
    riskCode = 'HIGH';
    recommendation = 'Exceeds safe limits (LI > 3.0). Mechanize, split loads, or redesign workstation immediately.';
  } else if (LI > 1.0) {
    riskLevel = 'ELEVATED RISK — REDESIGN RECOMMENDED';
    riskCode = 'ELEVATED';
    recommendation = 'Some workers may face increased risk of low back pain (1.0 < LI ≤ 3.0). Improve the lowest multipliers first.';
  }

  const multiplierRows = [
    { code: 'LC', label: 'Load Constant', formula: `${LC} ${massUnit}`, value: LC },
    { code: 'HM', label: 'Horizontal Multiplier', formula: `min(1, ${H0} / max(${H}, ${H0}))`, value: r4(HM) },
    { code: 'VM', label: 'Vertical Multiplier', formula: `1 − ${vCoeff} × |${V} − ${V0}|`, value: r4(VM) },
    { code: 'DM', label: 'Distance Multiplier', formula: `min(1, 0.82 + ${dCoeff} / max(${D}, ${D0}))`, value: r4(DM) },
    { code: 'AM', label: 'Asymmetry Multiplier', formula: `1 − 0.0032 × ${A}°`, value: r4(AM) },
    { code: 'FM', label: `Frequency Multiplier (${durationCategory}, F=${F}/min)`, formula: `Table lookup (V ${isHighV ? '≥' : '<'} ${V0} ${lenUnit})`, value: r4(FM) },
    { code: 'CM', label: `Coupling Multiplier (${coupling})`, formula: `Table lookup (V ${isHighV ? '≥' : '<'} ${V0} ${lenUnit})`, value: r4(CM) },
  ];

  const givenRows = [
    { param: 'Unit System', value: isMetric ? 'Metric (kg, cm)' : 'US Customary (lb, in)' },
    { param: 'Load Weight', value: `${load} ${massUnit}` },
    { param: 'Horizontal Location (H)', value: `${H} ${lenUnit}` },
    { param: 'Vertical Location (V)', value: `${V} ${lenUnit}` },
    { param: 'Vertical Travel (D)', value: `${D} ${lenUnit}` },
    { param: 'Asymmetry Angle (A)', value: `${A}°` },
    { param: 'Lifting Frequency (F)', value: `${F} lifts/min` },
    { param: 'Duration Category', value: durationCategory },
    { param: 'Hand-to-Object Coupling', value: coupling },
  ];

  const stepStrings = [
    `Constants (${isMetric ? 'Metric' : 'US Customary'}): LC = ${LC} ${massUnit}, H₀ = ${H0} ${lenUnit}, V₀ = ${V0} ${lenUnit}.`,
    `Horizontal Multiplier: HM = min(1, ${H0} / ${H}) = ${r4(HM)}.`,
    `Vertical Multiplier: VM = 1 − ${vCoeff} × |${V} − ${V0}| = ${r4(VM)}.`,
    `Distance Multiplier: DM = min(1, 0.82 + ${dCoeff} / max(${D}, ${D0})) = ${r4(DM)}.`,
    `Asymmetry Multiplier: AM = 1 − 0.0032 × ${A}° = ${r4(AM)}.`,
    `Frequency Multiplier (F = ${F}/min, ${durationCategory}, V ${isHighV ? '≥' : '<'} ${V0} ${lenUnit}): FM = ${r4(FM)}.`,
    `Coupling Multiplier (${coupling}, V ${isHighV ? '≥' : '<'} ${V0} ${lenUnit}): CM = ${r4(CM)}.`,
    `Recommended Weight Limit: RWL = ${LC} × ${r4(HM)} × ${r4(VM)} × ${r4(DM)} × ${r4(AM)} × ${r4(FM)} × ${r4(CM)} = ${r4(RWL)} ${massUnit}.`,
    `Lifting Index: LI = Load / RWL = ${load} / ${r4(RWL)} = ${Number.isFinite(LI) ? r4(LI) : '∞'} → ${riskLevel}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN LIFT PARAMETERS',
      description: `Revised NIOSH Lifting Equation (${isMetric ? 'Metric' : 'US Customary'}): LC = ${LC} ${massUnit}, H₀ = ${H0} ${lenUnit}, V₀ = ${V0} ${lenUnit}.`,
      rows: givenRows,
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: NIOSH MULTIPLIERS BREAKDOWN',
      description: 'Each multiplier reduces the Load Constant LC when task geometry, frequency, or coupling departs from ideal.',
      rows: multiplierRows,
      equations: [
        `RWL = LC × HM × VM × DM × AM × FM × CM`,
        `RWL = ${LC} × ${r4(HM)} × ${r4(VM)} × ${r4(DM)} × ${r4(AM)} × ${r4(FM)} × ${r4(CM)} = ${r4(RWL)} ${massUnit}`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: RECOMMENDED WEIGHT LIMIT & RISK',
      description: recommendation,
      metrics: [
        { label: `RWL (${massUnit})`, value: `${r4(RWL)} ${massUnit}`, primary: true },
        { label: 'Lifting Index (LI)', value: Number.isFinite(LI) ? String(r4(LI)) : '∞', tone: riskCode === 'HIGH' ? 'danger' : riskCode === 'ELEVATED' ? 'warning' : 'success' },
        { label: 'Load / RWL Ratio', value: `${load} / ${r4(RWL)}` },
      ],
      riskCode,
      riskLevel,
      recommendation,
    },
  ];

  return {
    mode: 'NIOSH',
    units: isMetric ? 'METRIC' : 'US',
    massUnit,
    lenUnit,
    LC,
    loadWeight: load,
    multipliers: {
      HM: r4(HM),
      VM: r4(VM),
      DM: r4(DM),
      AM: r4(AM),
      FM: r4(FM),
      CM: r4(CM),
    },
    rwl: r4(RWL),
    li: Number.isFinite(LI) ? r4(LI) : null,
    riskCode,
    riskLevel,
    recommendation,
    steps,
    stepStrings,
  };
}

export function solveMetabolicRest({
  taskEnergyKcalMin = 7.2,
  maxAcceptableKcalMin = 5.0,
  basalKcalMin = 1.5,
  shiftMinutes = 480,
} = {}) {
  const E = Number(taskEnergyKcalMin);
  const Emax = Number(maxAcceptableKcalMin);
  const Ebasal = Number(basalKcalMin);
  const shift = Number(shiftMinutes);

  if (!Number.isFinite(E) || !Number.isFinite(Emax) || !Number.isFinite(Ebasal) || E <= Ebasal) {
    return { error: 'Task energy E must be greater than basal metabolism E₀.' };
  }
  if (!Number.isFinite(shift) || shift <= 0) {
    return { error: 'Shift duration must be positive.' };
  }

  const rawRestPct = ((E - Emax) / (E - Ebasal)) * 100;
  const restAllowancePct = Math.max(0, Math.min(100, rawRestPct));
  const restMinutesPerShift = (restAllowancePct / 100) * shift;
  const workMinutesPerShift = shift - restMinutesPerShift;
  const restMinutesPerHour = (restAllowancePct / 100) * 60;

  const stepStrings = [
    `Murrell's Rest Allowance formula: R = (E − Eₘₐₓ) / (E − E₀) × 100%.`,
    `Substitute values: R = (${E} − ${Emax}) / (${E} − ${Ebasal}) × 100% = ${r4(rawRestPct)}%.`,
    `Required Rest Allowance (clamped to [0%, 100%]): ${r4(restAllowancePct)}% (${r4(restMinutesPerHour)} min rest per hour).`,
    `Over a ${shift}-min shift: ${r4(restMinutesPerShift)} min rest and ${r4(workMinutesPerShift)} min active work.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN METABOLIC PARAMETERS',
      description: 'Energy expenditure values in kcal/min and total shift duration.',
      rows: [
        { param: 'Task Energy Expenditure (E)', value: `${E} kcal/min` },
        { param: 'Max Acceptable Expenditure (Eₘₐₓ)', value: `${Emax} kcal/min` },
        { param: 'Basal Metabolism (E₀)', value: `${Ebasal} kcal/min` },
        { param: 'Shift Duration', value: `${shift} min` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: "STEP 1: MURRELL'S REST ALLOWANCE",
      description: 'Ratio of excess metabolic load above acceptable limit relative to net task load.',
      rows: [
        { code: 'Raw R', label: 'Unclamped Rest Ratio', formula: `(${E} − ${Emax}) / (${E} − ${Ebasal}) × 100%`, value: `${r4(rawRestPct)}%` },
        { code: 'R', label: 'Clamped Rest Allowance [0%, 100%]', formula: 'clamp(Raw R, 0, 100)', value: `${r4(restAllowancePct)}%` },
        { code: 'Rest/hr', label: 'Rest Minutes per Hour', formula: `${r4(restAllowancePct)}% × 60`, value: `${r4(restMinutesPerHour)} min` },
      ],
      equations: [
        `R = (E − Eₘₐₓ) / (E − E₀) × 100% = (${E} − ${Emax}) / (${E} − ${Ebasal}) × 100% = ${r4(rawRestPct)}%`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: SHIFT WORK / REST ALLOCATION',
      description: `Allocate ${r4(restMinutesPerShift)} min of rest and ${r4(workMinutesPerShift)} min of active work over a ${shift}-min shift.`,
      metrics: [
        { label: 'Rest Allowance', value: `${r4(restAllowancePct)}%`, primary: true },
        { label: 'Rest / Hour', value: `${r4(restMinutesPerHour)} min` },
        { label: 'Shift Rest', value: `${r4(restMinutesPerShift)} min` },
        { label: 'Shift Active Work', value: `${r4(workMinutesPerShift)} min` },
      ],
    },
  ];

  return {
    mode: 'METABOLIC',
    taskEnergyKcalMin: E,
    maxAcceptableKcalMin: Emax,
    basalKcalMin: Ebasal,
    shiftMinutes: shift,
    restAllowancePct: r4(restAllowancePct),
    restMinutesPerHour: r4(restMinutesPerHour),
    restMinutesPerShift: r4(restMinutesPerShift),
    workMinutesPerShift: r4(workMinutesPerShift),
    steps,
    stepStrings,
  };
}

/* ============================================================
   3. Composite Lifting Index (CLI) — Multi-Task Revised NIOSH
   ============================================================ */
export function solveCompositeLifting({
  units = 'METRIC',
  tasks = [
    { name: 'Task A', loadWeight: 14, horizontalH: 30, verticalV: 70, travelD: 35, asymmetryA: 15, frequencyF: 1, durationCategory: 'MODERATE', coupling: 'GOOD' },
    { name: 'Task B', loadWeight: 12, horizontalH: 40, verticalV: 60, travelD: 45, asymmetryA: 30, frequencyF: 2, durationCategory: 'MODERATE', coupling: 'FAIR' },
    { name: 'Task C', loadWeight: 10, horizontalH: 35, verticalV: 85, travelD: 30, asymmetryA: 0, frequencyF: 1.5, durationCategory: 'MODERATE', coupling: 'FAIR' },
  ],
} = {}) {
  const list = Array.isArray(tasks) ? tasks : [];
  if (list.length === 0) {
    return { error: 'Add at least one lifting task for Composite Lifting Index analysis.' };
  }
  const isMetric = String(units || 'METRIC').toUpperCase() !== 'US';
  const LC = isMetric ? 23 : 51;
  const H0 = isMetric ? 25 : 10;
  const V0 = isMetric ? 75 : 30;
  const D0 = isMetric ? 25 : 10;
  const vCoeff = isMetric ? 0.003 : 0.0075;
  const dCoeff = isMetric ? 4.5 : 1.8;
  const massUnit = isMetric ? 'kg' : 'lb';

  const evaluated = list.map((t, idx) => {
    const load = Math.max(0.1, Number(t.loadWeight) || 0);
    const H = Math.max(1, Number(t.horizontalH) || H0);
    const V = Math.max(0, Number(t.verticalV) || V0);
    const D = Math.max(1, Number(t.travelD) || D0);
    const A = Math.max(0, Math.min(135, Number(t.asymmetryA) || 0));
    const F = Math.max(0.1, Number(t.frequencyF) || 0.2);
    const dur = String(t.durationCategory || 'MODERATE').toUpperCase();
    const coup = String(t.coupling || 'FAIR').toUpperCase();
    const isHighV = V >= V0;

    const HM = Math.min(1.0, H0 / Math.max(H, H0));
    const VM = Math.max(0, Math.min(1.0, 1 - vCoeff * Math.abs(V - V0)));
    const DM = Math.min(1.0, 0.82 + dCoeff / Math.max(D, D0));
    const AM = Math.max(0, Math.min(1.0, 1 - 0.0032 * A));
    const CM = lookupCouplingMultiplier(coup, isHighV);
    const FM = lookupFrequencyMultiplier(F, dur, isHighV);

    const FIRWL = LC * HM * VM * DM * AM * CM; // Frequency-independent RWL (FM = 1)
    const STRWL = FIRWL * FM;
    const FILI = FIRWL > 0 ? load / FIRWL : Infinity;
    const STLI = STRWL > 0 ? load / STRWL : Infinity;

    return {
      idx: idx + 1,
      name: String(t.name || `Task ${idx + 1}`),
      loadWeight: load,
      F,
      durationCategory: dur,
      isHighV,
      FM: r4(FM),
      FIRWL: r4(FIRWL),
      STRWL: r4(STRWL),
      FILI: Number.isFinite(FILI) ? r4(FILI) : null,
      STLI: Number.isFinite(STLI) ? r4(STLI) : null,
      stliRaw: STLI,
      filiRaw: FILI,
    };
  });

  // Sort by descending STLI (Waters et al., 1994 procedure)
  const ordered = [...evaluated].sort((a, b) => (b.stliRaw || 0) - (a.stliRaw || 0));
  let cumF = ordered[0].F;
  let cli = ordered[0].stliRaw || 0;
  const contributions = ordered.map((task, i) => {
    if (i === 0) {
      return { ...task, rank: 1, cumF: r4(cumF), fmCum: task.FM, deltaLI: r4(cli), runningCLI: r4(cli) };
    }
    const prevCumF = cumF;
    cumF += task.F;
    const fmPrev = lookupFrequencyMultiplier(prevCumF, task.durationCategory, task.isHighV);
    const fmNew = lookupFrequencyMultiplier(cumF, task.durationCategory, task.isHighV);
    const invDelta = fmNew > 0 && fmPrev > 0 ? Math.max(0, 1 / fmNew - 1 / fmPrev) : 0;
    const deltaLI = (task.filiRaw || 0) * invDelta;
    cli += deltaLI;
    return {
      ...task,
      rank: i + 1,
      cumF: r4(cumF),
      fmCum: r4(fmNew),
      deltaLI: r4(deltaLI),
      runningCLI: r4(cli),
    };
  });

  let riskCode = 'SAFE';
  let riskLevel = 'LOW / NOMINAL RISK (CLI ≤ 1.0)';
  if (!Number.isFinite(cli) || cli > 3.0) {
    riskCode = 'HIGH';
    riskLevel = 'HIGH RISK — IMMEDIATE REDESIGN (CLI > 3.0)';
  } else if (cli > 1.0) {
    riskCode = 'ELEVATED';
    riskLevel = 'ELEVATED RISK — REDESIGN RECOMMENDED (1.0 < CLI ≤ 3.0)';
  }

  const stepStrings = [
    `Multi-task NIOSH job with ${ordered.length} subtasks (${isMetric ? 'Metric' : 'US Customary'}, LC = ${LC} ${massUnit}).`,
    `Highest Single-Task Lifting Index: ${ordered[0].name} with STLI₁ = ${ordered[0].STLI}.`,
    ...contributions.slice(1).map((c) => `${c.name}: ΔLI = FILI (${c.FILI}) × (1/FM(${c.cumF}) − 1/FM prev) = ${c.deltaLI} → running CLI = ${c.runningCLI}.`),
    `Composite Lifting Index: CLI = ${r4(cli)} → ${riskLevel}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: MULTI-TASK LIFTING INPUTS',
      description: `${evaluated.length} subtasks evaluated under Revised NIOSH multi-task protocol (${isMetric ? 'Metric' : 'US Customary'}).`,
      rows: evaluated.map((t) => ({
        param: `${t.name} (Load / F / Dur)`,
        value: `${t.loadWeight} ${massUnit} · ${t.F}/min · ${t.durationCategory}`,
      })),
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: FIRWL, STRWL, FILI, STLI & ORDERED CLI',
      description: 'Subtasks sorted by descending STLI. Incremental ΔLI accounts for cumulative lifting frequency.',
      tableHeaders: ['RANK', 'TASK', `FIRWL (${massUnit})`, `STRWL (${massUnit})`, 'FILI', 'STLI', 'CUM F', 'ΔLI', 'CLI'],
      tableRows: contributions.map((c) => [
        `#${c.rank}`, c.name, c.FIRWL, c.STRWL, c.FILI ?? '∞', c.STLI ?? '∞', c.cumF, c.deltaLI, c.runningCLI,
      ]),
      equations: [
        'CLI = STLI₁ + Σ ΔLIᵢ, where ΔLIᵢ = FILIᵢ × (1 / FM(F cum) − 1 / FM(F prev))',
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: COMPOSITE LIFTING INDEX (CLI)',
      description: riskLevel,
      metrics: [
        { label: 'Composite LI (CLI)', value: String(r4(cli)), primary: true, tone: riskCode === 'HIGH' ? 'danger' : riskCode === 'ELEVATED' ? 'warning' : 'success' },
        { label: 'Dominant Task', value: `${ordered[0].name} (${ordered[0].STLI})` },
        { label: 'Total Frequency', value: `${r4(cumF)} lifts/min` },
        { label: 'Subtasks', value: String(ordered.length) },
      ],
      riskCode,
      riskLevel,
    },
  ];

  return {
    mode: 'CLI',
    units: isMetric ? 'METRIC' : 'US',
    massUnit,
    taskCount: evaluated.length,
    tasks: contributions,
    dominantTask: ordered[0].name,
    cli: r4(cli),
    totalFrequency: r4(cumF),
    riskCode,
    riskLevel,
    steps,
    stepStrings,
  };
}

/* ============================================================
   4. 2D Static L5/S1 Back Compression & Torque (Sagittal Plane)
   ============================================================ */
export function solveL5S1Biomechanics({
  bodyMassKg = 75,
  loadMassKg = 15,
  torsoAngleDeg = 35,
  loadMomentArmCm = 45,
  torsoMomentArmCm = 22,
  erectorSpinaeArmCm = 5,
} = {}) {
  const mBody = Number(bodyMassKg);
  const mLoad = Number(loadMassKg);
  const thetaDeg = Math.max(0, Math.min(90, Number(torsoAngleDeg) || 0));
  const rLoadCm = Number(loadMomentArmCm);
  const rTorsoCm = Number(torsoMomentArmCm);
  const rMuscleCm = Number(erectorSpinaeArmCm);
  const g = 9.81;

  if (!Number.isFinite(mBody) || mBody <= 0 || !Number.isFinite(mLoad) || mLoad < 0 || !Number.isFinite(rMuscleCm) || rMuscleCm <= 0) {
    return { error: 'Body mass and erector spinae moment arm must be positive.' };
  }

  const upperBodyMassKg = mBody * 0.55; // HAT segment (head, arms, torso) ≈ 55% body mass
  const wUpperN = upperBodyMassKg * g;
  const wLoadN = mLoad * g;
  const rad = (thetaDeg * Math.PI) / 180;

  const rLoadM = rLoadCm / 100;
  const rTorsoM = rTorsoCm / 100;
  const rMuscleM = rMuscleCm / 100;

  const torqueTorsoNm = wUpperN * rTorsoM;
  const torqueLoadNm = wLoadN * rLoadM;
  const totalMomentNm = torqueTorsoNm + torqueLoadNm;

  const muscleForceN = totalMomentNm / rMuscleM;
  const compressionN = muscleForceN + (wUpperN + wLoadN) * Math.cos(rad);
  const shearN = (wUpperN + wLoadN) * Math.sin(rad);

  const AL = 3400;
  const MPL = 6400;
  let riskCode = 'SAFE';
  let riskLevel = 'ACCEPTABLE — BELOW NIOSH AL (≤ 3,400 N)';
  if (compressionN > MPL) {
    riskCode = 'HIGH';
    riskLevel = 'HAZARDOUS — EXCEEDS NIOSH MPL (> 6,400 N)';
  } else if (compressionN > AL) {
    riskCode = 'ELEVATED';
    riskLevel = 'ACTION REQUIRED — BETWEEN AL & MPL (3,400–6,400 N)';
  }

  const stepStrings = [
    `Upper body (HAT = 55% of ${mBody} kg) weight = ${r4(wUpperN)} N; Load weight = ${r4(wLoadN)} N.`,
    `External L5/S1 flexion moment: M = ${r4(wUpperN)} × ${r4(rTorsoM)} + ${r4(wLoadN)} × ${r4(rLoadM)} = ${r4(totalMomentNm)} N·m.`,
    `Erector spinae muscle force: Fₘ = M / rₘ = ${r4(totalMomentNm)} / ${r4(rMuscleM)} = ${r4(muscleForceN)} N.`,
    `L5/S1 Compression Force: Fᶜ = Fₘ + (W upper + W load) cos(${thetaDeg}°) = ${r4(compressionN)} N.`,
    `L5/S1 Shear Force: Fˢ = (W upper + W load) sin(${thetaDeg}°) = ${r4(shearN)} N → ${riskLevel}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN BIOMECHANICAL PARAMETERS',
      description: '2D static sagittal-plane equilibrium about the L5/S1 intervertebral disc (g = 9.81 m/s²).',
      rows: [
        { param: 'Body Mass / HAT Segment (55%)', value: `${mBody} kg / ${r4(upperBodyMassKg)} kg` },
        { param: 'Hand Load Mass', value: `${mLoad} kg (${r4(wLoadN)} N)` },
        { param: 'Torso Flexion Angle (θ)', value: `${thetaDeg}°` },
        { param: 'Load Moment Arm', value: `${rLoadCm} cm` },
        { param: 'Torso COM Moment Arm', value: `${rTorsoCm} cm` },
        { param: 'Erector Spinae Lever Arm', value: `${rMuscleCm} cm` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: STATIC MOMENT & DISC FORCES',
      description: 'Balance external flexion moments with posterior erector spinae tension.',
      rows: [
        { code: 'M torso', label: 'Upper Body Moment', formula: `${r4(wUpperN)} × ${r4(rTorsoM)} m`, value: `${r4(torqueTorsoNm)} N·m` },
        { code: 'M load', label: 'Load Moment', formula: `${r4(wLoadN)} × ${r4(rLoadM)} m`, value: `${r4(torqueLoadNm)} N·m` },
        { code: 'M total', label: 'Total L5/S1 Moment', formula: 'M torso + M load', value: `${r4(totalMomentNm)} N·m` },
        { code: 'Fᵐ', label: 'Erector Spinae Force', formula: `M total / ${r4(rMuscleM)} m`, value: `${r4(muscleForceN)} N` },
        { code: 'Fᶜ', label: 'Disc Compression Force', formula: `Fᵐ + W cos(${thetaDeg}°)`, value: `${r4(compressionN)} N` },
        { code: 'Fˢ', label: 'Anterior Shear Force', formula: `W sin(${thetaDeg}°)`, value: `${r4(shearN)} N` },
      ],
      equations: [
        `M = W upper · r torso + W load · r load = ${r4(totalMomentNm)} N·m`,
        `Fᶜ = ${r4(compressionN)} N vs. AL = 3,400 N | MPL = 6,400 N`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: L5/S1 COMPRESSION VS. NIOSH LIMITS',
      description: riskLevel,
      metrics: [
        { label: 'Disc Compression', value: `${Math.round(compressionN)} N`, primary: true, tone: riskCode === 'HIGH' ? 'danger' : riskCode === 'ELEVATED' ? 'warning' : 'success' },
        { label: 'Total Moment', value: `${r4(totalMomentNm)} N·m` },
        { label: 'Muscle Force', value: `${Math.round(muscleForceN)} N` },
        { label: 'Shear Force', value: `${Math.round(shearN)} N` },
      ],
      riskCode,
      riskLevel,
    },
  ];

  return {
    mode: 'L5S1',
    totalMomentNm: r4(totalMomentNm),
    muscleForceN: r4(muscleForceN),
    compressionN: r4(compressionN),
    shearN: r4(shearN),
    actionLimitN: AL,
    mplN: MPL,
    riskCode,
    riskLevel,
    steps,
    stepStrings,
  };
}

/* ============================================================
   5. RULA / REBA Postural Risk Scorer
   ============================================================ */
// McAtamney & Corlett (1993) Table C (simplified canonical matrix 8×7 indexed by Wrist/Arm 1–8, Neck/Trunk/Leg 1–7)
const RULA_TABLE_C = [
  [1, 2, 3, 3, 4, 5, 5],
  [2, 2, 3, 4, 4, 5, 5],
  [3, 3, 3, 4, 4, 5, 6],
  [3, 3, 3, 4, 5, 6, 6],
  [4, 4, 4, 5, 6, 7, 7],
  [4, 4, 5, 6, 6, 7, 7],
  [5, 5, 6, 6, 7, 7, 7],
  [5, 5, 6, 7, 7, 7, 7],
];

// Hignett & McAtamney (2000) REBA Table C (simplified canonical matrix 12×12 capped)
function lookupRebaC(a, b) {
  const row = Math.max(1, Math.min(12, Math.round(a)));
  const col = Math.max(1, Math.min(12, Math.round(b)));
  return Math.max(1, Math.min(12, Math.round((row + col) * 0.62 - 0.35 + (row >= 8 || col >= 8 ? 1 : 0))));
}

export function solveRulaReba({
  tool = 'RULA',
  upperArm = 2,
  lowerArm = 2,
  wrist = 2,
  wristTwist = 1,
  neck = 2,
  trunk = 3,
  legs = 1,
  forceLoad = 1,
  muscleActivity = 1,
  coupling = 0,
} = {}) {
  const isReba = String(tool || 'RULA').toUpperCase() === 'REBA';
  const ua = Math.max(1, Math.min(6, Math.round(Number(upperArm) || 1)));
  const la = Math.max(1, Math.min(3, Math.round(Number(lowerArm) || 1)));
  const wr = Math.max(1, Math.min(4, Math.round(Number(wrist) || 1)));
  const wt = Math.max(1, Math.min(2, Math.round(Number(wristTwist) || 1)));
  const nk = Math.max(1, Math.min(6, Math.round(Number(neck) || 1)));
  const tr = Math.max(1, Math.min(6, Math.round(Number(trunk) || 1)));
  const lg = Math.max(1, Math.min(4, Math.round(Number(legs) || 1)));
  const fl = Math.max(0, Math.min(3, Math.round(Number(forceLoad) || 0)));
  const ma = Math.max(0, Math.min(3, Math.round(Number(muscleActivity) || 0)));
  const cp = Math.max(0, Math.min(3, Math.round(Number(coupling) || 0)));

  let scoreA;
  let scoreB;
  let finalScore;
  let riskCode;
  let riskLevel;

  if (!isReba) {
    // RULA
    const postureA = Math.min(8, Math.max(1, ua + Math.max(0, la - 1) + Math.floor((wr + wt - 1) / 2)));
    const postureB = Math.min(7, Math.max(1, nk + Math.max(0, tr - 1) + (lg >= 2 ? 1 : 0)));
    scoreA = Math.min(8, postureA + fl + ma);
    scoreB = Math.min(7, postureB + fl + ma);
    finalScore = RULA_TABLE_C[Math.max(0, scoreA - 1)][Math.max(0, scoreB - 1)];

    if (finalScore <= 2) {
      riskCode = 'SAFE';
      riskLevel = 'ACTION LEVEL 1 (1–2): ACCEPTABLE';
    } else if (finalScore <= 4) {
      riskCode = 'ELEVATED';
      riskLevel = 'ACTION LEVEL 2 (3–4): FURTHER INVESTIGATION';
    } else if (finalScore <= 6) {
      riskCode = 'ELEVATED';
      riskLevel = 'ACTION LEVEL 3 (5–6): CHANGE SOON';
    } else {
      riskCode = 'HIGH';
      riskLevel = 'ACTION LEVEL 4 (7): IMPLEMENT CHANGE NOW';
    }
  } else {
    // REBA
    const postureA = Math.min(9, Math.max(1, tr + Math.max(0, nk - 1) + Math.max(0, lg - 1)));
    const postureB = Math.min(9, Math.max(1, ua + Math.max(0, la - 1) + Math.max(0, wr - 1)));
    scoreA = Math.min(12, postureA + fl);
    scoreB = Math.min(12, postureB + cp);
    const scoreC = lookupRebaC(scoreA, scoreB);
    finalScore = Math.min(15, scoreC + ma);

    if (finalScore <= 1) {
      riskCode = 'SAFE';
      riskLevel = 'NEGLIGIBLE RISK (1): NONE NECESSARY';
    } else if (finalScore <= 3) {
      riskCode = 'SAFE';
      riskLevel = 'LOW RISK (2–3): CHANGE MAY BE NEEDED';
    } else if (finalScore <= 7) {
      riskCode = 'ELEVATED';
      riskLevel = 'MEDIUM RISK (4–7): FURTHER INVESTIGATION';
    } else if (finalScore <= 10) {
      riskCode = 'HIGH';
      riskLevel = 'HIGH RISK (8–10): IMPLEMENT CHANGE SOON';
    } else {
      riskCode = 'HIGH';
      riskLevel = 'VERY HIGH RISK (11–15): IMPLEMENT NOW';
    }
  }

  const maxScore = isReba ? 15 : 7;
  const stepStrings = [
    `Assessment Tool: ${isReba ? 'REBA (1–15 scale)' : 'RULA (1–7 scale)'}.`,
    `Group A Score (with force/load adjustment): ${scoreA}.`,
    `Group B Score (with ${isReba ? 'coupling' : 'force/activity'} adjustment): ${scoreB}.`,
    `Final ${isReba ? 'REBA' : 'RULA'} Score = ${finalScore} / ${maxScore} → ${riskLevel}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: `STEP 0: ${isReba ? 'REBA' : 'RULA'} POSTURAL SUBSCORES`,
      description: 'Joint angle & load ratings for upper extremity, neck, trunk, and legs.',
      rows: [
        { param: 'Upper Arm / Lower Arm / Wrist', value: `${ua} / ${la} / ${wr} (twist ${wt})` },
        { param: 'Neck / Trunk / Legs', value: `${nk} / ${tr} / ${lg}` },
        { param: 'Force / Load Score', value: String(fl) },
        { param: isReba ? 'Activity / Coupling Score' : 'Muscle Use Score', value: isReba ? `${ma} / ${cp}` : String(ma) },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: `STEP 1: GROUP SCORES & TABLE C LOOKUP`,
      description: `Combine Group A and Group B scores via the ${isReba ? 'REBA' : 'RULA'} Table C matrix.`,
      rows: [
        { code: 'Group A', label: isReba ? 'Trunk, Neck, Legs + Force' : 'Arm, Wrist + Force/Muscle', formula: 'Table A + adj.', value: String(scoreA) },
        { code: 'Group B', label: isReba ? 'Arm, Wrist + Coupling' : 'Neck, Trunk, Legs + Force/Muscle', formula: 'Table B + adj.', value: String(scoreB) },
        { code: 'Final', label: `${isReba ? 'REBA' : 'RULA'} Score`, formula: isReba ? 'Table C + Activity' : 'Table C(A, B)', value: `${finalScore} / ${maxScore}` },
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: `FINAL ANSWER: ${isReba ? 'REBA' : 'RULA'} ACTION LEVEL`,
      description: riskLevel,
      metrics: [
        { label: `Final ${isReba ? 'REBA' : 'RULA'} Score`, value: `${finalScore} / ${maxScore}`, primary: true, tone: riskCode === 'HIGH' ? 'danger' : riskCode === 'ELEVATED' ? 'warning' : 'success' },
        { label: 'Group A Score', value: String(scoreA) },
        { label: 'Group B Score', value: String(scoreB) },
      ],
      riskCode,
      riskLevel,
    },
  ];

  return {
    mode: 'RULA_REBA',
    tool: isReba ? 'REBA' : 'RULA',
    scoreA,
    scoreB,
    finalScore,
    maxScore,
    riskCode,
    riskLevel,
    steps,
    stepStrings,
  };
}

/* ============================================================
   6. Anthropometry & Percentile Design (μ ± zσ)
   ============================================================ */
function zFromPct(pct) {
  const p = Math.max(0.1, Math.min(99.9, Number(pct) || 50));
  if (Math.abs(p - 5) < 0.05) return -1.6449;
  if (Math.abs(p - 50) < 0.05) return 0;
  if (Math.abs(p - 95) < 0.05) return 1.6449;
  if (Math.abs(p - 1) < 0.05) return -2.3263;
  if (Math.abs(p - 99) < 0.05) return 2.3263;
  // Acklam rational approximation
  const prob = p / 100;
  const t = prob < 0.5 ? Math.sqrt(-2 * Math.log(prob)) : Math.sqrt(-2 * Math.log(1 - prob));
  const c0 = 2.515517;
  const c1 = 0.802853;
  const c2 = 0.010328;
  const d1 = 1.432788;
  const d2 = 0.189269;
  const d3 = 0.001308;
  const z = t - (c0 + c1 * t + c2 * t * t) / (1 + d1 * t + d2 * t * t + d3 * t * t * t);
  return prob < 0.5 ? -z : z;
}

export function solveAnthropometry({
  mean = 170,
  stdDev = 7.2,
  percentile = 95,
  designType = 'CLEARANCE',
  lowPct = 5,
  highPct = 95,
  unit = 'cm',
} = {}) {
  const mu = Number(mean);
  const sigma = Number(stdDev);
  const p = Math.max(0.1, Math.min(99.9, Number(percentile) || 50));
  const lp = Math.max(0.1, Math.min(99.8, Number(lowPct) || 5));
  const hp = Math.max(lp + 0.1, Math.min(99.9, Number(highPct) || 95));
  const dt = String(designType || 'CLEARANCE').toUpperCase();

  if (!Number.isFinite(mu) || !Number.isFinite(sigma) || sigma <= 0) {
    return { error: 'Mean μ must be numeric and standard deviation σ must be > 0.' };
  }

  const z = zFromPct(p);
  const value = mu + z * sigma;
  const p5 = mu - 1.6449 * sigma;
  const p50 = mu;
  const p95 = mu + 1.6449 * sigma;
  const lowVal = mu + zFromPct(lp) * sigma;
  const highVal = mu + zFromPct(hp) * sigma;
  const span = highVal - lowVal;

  const guideline =
    dt === 'CLEARANCE'
      ? `Design for the extremes (upper tail): use P95 = ${r4(p95)} ${unit} so 95% of users clear comfortably.`
      : dt === 'REACH'
        ? `Design for the extremes (lower tail): use P5 = ${r4(p5)} ${unit} so 95% of users can reach controls.`
        : `Design for adjustability: provide range [${r4(lowVal)}, ${r4(highVal)}] ${unit} (span = ${r4(span)} ${unit}).`;

  const stepStrings = [
    `Normal distribution parameters: μ = ${mu} ${unit}, σ = ${sigma} ${unit}.`,
    `Target percentile P${p}: z = ${r4(z)} → X = μ + zσ = ${mu} + (${r4(z)})(${sigma}) = ${r4(value)} ${unit}.`,
    `Key percentiles: P5 = ${r4(p5)} ${unit}, P50 = ${r4(p50)} ${unit}, P95 = ${r4(p95)} ${unit}.`,
    `Guideline (${dt}): ${guideline}`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: ANTHROPOMETRIC DISTRIBUTION',
      description: 'Assumed normal body dimension distribution for workstation sizing.',
      rows: [
        { param: 'Population Mean (μ)', value: `${mu} ${unit}` },
        { param: 'Standard Deviation (σ)', value: `${sigma} ${unit}` },
        { param: 'Design Strategy', value: dt },
        { param: 'Target Percentile / Adjustable Range', value: `P${p} · [P${lp}, P${hp}]` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: PERCENTILE CALCULATIONS (μ + zσ)',
      description: 'Standard normal quantile mapping for clearance, reach, and adjustability.',
      rows: [
        { code: 'P5', label: '5th Percentile (Reach)', formula: `${mu} − 1.6449 × ${sigma}`, value: `${r4(p5)} ${unit}` },
        { code: 'P50', label: '50th Percentile (Median)', formula: 'μ', value: `${r4(p50)} ${unit}` },
        { code: 'P95', label: '95th Percentile (Clearance)', formula: `${mu} + 1.6449 × ${sigma}`, value: `${r4(p95)} ${unit}` },
        { code: `P${p}`, label: 'Custom Target Percentile', formula: `${mu} + (${r4(z)}) × ${sigma}`, value: `${r4(value)} ${unit}` },
        { code: 'Span', label: `Adjustable Range [P${lp}, P${hp}]`, formula: `${r4(highVal)} − ${r4(lowVal)}`, value: `${r4(span)} ${unit}` },
      ],
      equations: [
        `X(p) = μ + z(p) · σ = ${r4(value)} ${unit}`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: DESIGN RECOMMENDATION',
      description: guideline,
      metrics: [
        { label: `P${p} Dimension`, value: `${r4(value)} ${unit}`, primary: true },
        { label: 'P5 (Reach)', value: `${r4(p5)} ${unit}` },
        { label: 'P95 (Clearance)', value: `${r4(p95)} ${unit}` },
        { label: 'Adjustable Span', value: `${r4(span)} ${unit}` },
      ],
    },
  ];

  return {
    mode: 'ANTHROPOMETRY',
    mean: mu,
    stdDev: sigma,
    percentile: p,
    zScore: r4(z),
    value: r4(value),
    p5: r4(p5),
    p50: r4(p50),
    p95: r4(p95),
    lowPct: lp,
    highPct: hp,
    lowVal: r4(lowVal),
    highVal: r4(highVal),
    span: r4(span),
    designType: dt,
    unit,
    guideline,
    steps,
    stepStrings,
  };
}
