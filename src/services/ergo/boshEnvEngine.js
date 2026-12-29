/**
 * boshEnvEngine.js
 * Environmental Ergonomics & BOSH / ISO solvers:
 * 1. Noise Exposure (dB addition, Inverse Square Law, Dose %, 8-hr TWA, NRR)
 * 2. Heat Stress — WBGT (ISO 7243 Indoor/Outdoor & work-rest regimen)
 * 3. Illumination — Lumen Method & Inverse Square Law (ISO 8995-1)
 * 4. Vibration Exposure — HAV (ISO 5349) & WBV (ISO 2631) A(8)
 * 5. BOSH Safety Metrics (FR, SR, TRIR, LTIR, DART, Airborne Mixture Σ C/TLV)
 */

function r4(v) {
  return Number(Number(v).toFixed(4));
}

export function solveNoiseExposure({
  exchangeRateDb = 5,
  criterionDb = 90,
  intervals = [
    { label: 'Press Line', splDb: 92, hours: 3 },
    { label: 'Assembly', splDb: 86, hours: 3 },
    { label: 'Packing', splDb: 82, hours: 2 },
  ],
  splSources = [88, 88, 85],
  refSplDb = 96,
  refDistM = 1,
  targetDistM = 4,
  nrrDb = 25,
} = {}) {
  const er = Number(exchangeRateDb) === 3 ? 3 : 5;
  const crit = Number(criterionDb) || 90;
  const list = Array.isArray(intervals) ? intervals : [];
  if (list.length === 0) {
    return { error: 'Add at least one noise exposure interval.' };
  }

  let doseSum = 0;
  const evaluated = list.map((it, idx) => {
    const spl = Number(it.splDb) || 0;
    const hrs = Math.max(0, Number(it.hours) || 0);
    const allowedHrs = 8 / Math.pow(2, (spl - crit) / er);
    const partialDose = allowedHrs > 0 ? (hrs / allowedHrs) * 100 : 0;
    doseSum += partialDose;
    return {
      idx: idx + 1,
      label: String(it.label || `Zone ${idx + 1}`),
      splDb: spl,
      hours: hrs,
      allowedHrs: r4(allowedHrs),
      partialDosePct: r4(partialDose),
    };
  });

  const twaDb = doseSum > 0 ? crit + (er / Math.log10(2)) * Math.log10(doseSum / 100) : 0;

  // Decibel addition of concurrent sources
  const srcs = (Array.isArray(splSources) ? splSources : String(splSources).split(/[,\s]+/))
    .map(Number)
    .filter((v) => Number.isFinite(v) && v >= 0);
  const combinedSpl = srcs.length > 0 ? 10 * Math.log10(srcs.reduce((acc, s) => acc + Math.pow(10, s / 10), 0)) : null;

  // Inverse square law attenuation
  const d1 = Math.max(0.01, Number(refDistM) || 1);
  const d2 = Math.max(0.01, Number(targetDistM) || 1);
  const attenSpl = Number(refSplDb) - 20 * Math.log10(d2 / d1);

  // OSHA NRR derated protection
  const nrr = Math.max(0, Number(nrrDb) || 0);
  const deratedNrr = Math.max(0, (nrr - 7) / 2);
  const protectedTwa = Math.max(0, twaDb - deratedNrr);

  let riskCode = 'SAFE';
  let statusText = 'COMPLIANT — BELOW ACTION LEVEL (DOSE < 50%)';
  if (doseSum >= 100) {
    riskCode = 'HIGH';
    statusText = 'EXCEEDS PEL — HEARING PROTECTION & CONTROLS REQUIRED (DOSE ≥ 100%)';
  } else if (doseSum >= 50) {
    riskCode = 'ELEVATED';
    statusText = 'ABOVE ACTION LEVEL — HEARING CONSERVATION PROGRAM (50–99%)';
  }

  const stepStrings = [
    `Exchange rate = ${er} dB (${er === 3 ? 'ISO/NIOSH' : 'OSHA/DOLE OSHS'}), Criterion = ${crit} dBA (8 hr).`,
    `Total Noise Dose: D = 100 × Σ(Cᵢ / Tᵢ) = ${r4(doseSum)}%.`,
    `8-hr TWA: ${crit} + (${er} / log₁₀2) × log₁₀(${r4(doseSum)} / 100) = ${r4(twaDb)} dBA.`,
    ...(combinedSpl !== null ? [`Combined concurrent sources [${srcs.join(', ')}] dB = ${r4(combinedSpl)} dBA.`] : []),
    `Inverse Square attenuation (${d1} m → ${d2} m from ${refSplDb} dBA): ${r4(attenSpl)} dBA.`,
    `OSHA NRR derating (${nrr} dB → (${nrr} − 7) / 2 = ${r4(deratedNrr)} dB): Protected TWA = ${r4(protectedTwa)} dBA.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN NOISE EXPOSURE INTERVALS',
      description: `Criterion ${crit} dBA with ${er} dB exchange rate (${er === 3 ? 'ISO 1999 / NIOSH' : 'OSHA / DOLE OSHS'}).`,
      tableHeaders: ['#', 'ZONE', 'SPL (dBA)', 'DURATION (hr)'],
      tableRows: evaluated.map((e) => [e.idx, e.label, e.splDb, e.hours]),
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: DOSE, TWA, dB ADDITION & ATTENUATION',
      description: 'Allowed exposure duration Tᵢ halves for each exchange-rate step above the criterion level.',
      tableHeaders: ['#', 'ZONE', 'SPL (dBA)', 'Cᵢ (hr)', 'ALLOWED Tᵢ (hr)', 'DOSE %'],
      tableRows: evaluated.map((e) => [e.idx, e.label, e.splDb, e.hours, e.allowedHrs, `${e.partialDosePct}%`]),
      equations: [
        `Total Dose = ${r4(doseSum)}% · 8-hr TWA = ${r4(twaDb)} dBA`,
        ...(combinedSpl !== null ? [`Combined SPL = ${r4(combinedSpl)} dBA · Attenuated @ ${d2} m = ${r4(attenSpl)} dBA`] : []),
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: NOISE COMPLIANCE & NRR',
      description: statusText,
      metrics: [
        { label: '8-hr TWA', value: `${r4(twaDb)} dBA`, primary: true, tone: riskCode === 'HIGH' ? 'danger' : riskCode === 'ELEVATED' ? 'warning' : 'success' },
        { label: 'Noise Dose', value: `${r4(doseSum)}%`, tone: riskCode === 'HIGH' ? 'danger' : riskCode === 'ELEVATED' ? 'warning' : 'success' },
        { label: 'Protected TWA', value: `${r4(protectedTwa)} dBA` },
        { label: 'Combined SPL', value: combinedSpl !== null ? `${r4(combinedSpl)} dBA` : '—' },
      ],
      riskCode,
      statusText,
    },
  ];

  return {
    mode: 'NOISE',
    exchangeRateDb: er,
    criterionDb: crit,
    intervals: evaluated,
    dosePct: r4(doseSum),
    twaDb: r4(twaDb),
    combinedSpl: combinedSpl !== null ? r4(combinedSpl) : null,
    attenuatedSpl: r4(attenSpl),
    deratedNrr: r4(deratedNrr),
    protectedTwa: r4(protectedTwa),
    riskCode,
    statusText,
    steps,
    stepStrings,
  };
}

export function solveHeatStressWBGT({
  setting = 'INDOOR',
  tnwC = 26,
  tgC = 32,
  taC = 30,
  metabolicClass = 'MODERATE',
} = {}) {
  const isOutdoor = String(setting || 'INDOOR').toUpperCase() === 'OUTDOOR';
  const tnw = Number(tnwC) || 0;
  const tg = Number(tgC) || 0;
  const ta = Number(taC) || 0;
  const mc = String(metabolicClass || 'MODERATE').toUpperCase();

  const wbgt = isOutdoor ? 0.7 * tnw + 0.2 * tg + 0.1 * ta : 0.7 * tnw + 0.3 * tg;

  // ACGIH / ISO 7243 acclimatized threshold limits (°C)
  const limits = {
    LIGHT: { cont: 30.0, r75: 30.6, r50: 31.4, r25: 32.2 },
    MODERATE: { cont: 28.0, r75: 29.0, r50: 30.0, r25: 31.1 },
    HEAVY: { cont: 26.0, r75: 27.5, r50: 29.0, r25: 30.0 },
    VERY_HEAVY: { cont: 25.0, r75: 26.5, r50: 28.0, r25: 29.0 },
  };
  const lim = limits[mc] || limits.MODERATE;

  let regimen = 'CONTINUOUS WORK ALLOWED';
  let riskCode = 'SAFE';
  if (wbgt > lim.r25) {
    regimen = 'STOP WORK / EXTREME HEAT HAZARD';
    riskCode = 'HIGH';
  } else if (wbgt > lim.r50) {
    regimen = '25% WORK / 75% REST PER HOUR';
    riskCode = 'HIGH';
  } else if (wbgt > lim.r75) {
    regimen = '50% WORK / 50% REST PER HOUR';
    riskCode = 'ELEVATED';
  } else if (wbgt > lim.cont) {
    regimen = '75% WORK / 25% REST PER HOUR';
    riskCode = 'ELEVATED';
  }

  const stepStrings = [
    `ISO 7243 ${isOutdoor ? 'Outdoor (solar load)' : 'Indoor (no solar load)'} WBGT formula.`,
    isOutdoor
      ? `WBGT = 0.7(${tnw}) + 0.2(${tg}) + 0.1(${ta}) = ${r4(wbgt)} °C.`
      : `WBGT = 0.7(${tnw}) + 0.3(${tg}) = ${r4(wbgt)} °C.`,
    `Metabolic class ${mc} continuous limit = ${lim.cont} °C → ${regimen}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN THERMAL MEASUREMENTS',
      description: 'Natural wet-bulb (Tnw), globe (Tg), and optional dry-bulb (Ta) temperatures.',
      rows: [
        { param: 'Setting', value: isOutdoor ? 'Outdoor (with solar load)' : 'Indoor (no solar load)' },
        { param: 'Natural Wet-Bulb (Tnw)', value: `${tnw} °C` },
        { param: 'Globe Temperature (Tg)', value: `${tg} °C` },
        ...(isOutdoor ? [{ param: 'Dry-Bulb Air Temp (Ta)', value: `${ta} °C` }] : []),
        { param: 'Metabolic Workload Class', value: mc },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: WBGT CALCULATION & ISO 7243 BANDS',
      description: 'Compare WBGT against acclimatized work–rest threshold limits.',
      rows: [
        { code: 'WBGT', label: 'Computed Index', formula: isOutdoor ? '0.7 Tnw + 0.2 Tg + 0.1 Ta' : '0.7 Tnw + 0.3 Tg', value: `${r4(wbgt)} °C` },
        { code: '100%', label: 'Continuous Limit', formula: mc, value: `≤ ${lim.cont} °C` },
        { code: '75/25', label: '75% Work / 25% Rest', formula: mc, value: `≤ ${lim.r75} °C` },
        { code: '50/50', label: '50% Work / 50% Rest', formula: mc, value: `≤ ${lim.r50} °C` },
        { code: '25/75', label: '25% Work / 75% Rest', formula: mc, value: `≤ ${lim.r25} °C` },
      ],
      equations: [`WBGT = ${r4(wbgt)} °C → ${regimen}`],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: HEAT STRESS REGIMEN',
      description: regimen,
      metrics: [
        { label: 'WBGT Index', value: `${r4(wbgt)} °C`, primary: true, tone: riskCode === 'HIGH' ? 'danger' : riskCode === 'ELEVATED' ? 'warning' : 'success' },
        { label: 'Continuous Limit', value: `${lim.cont} °C` },
        { label: 'Setting', value: isOutdoor ? 'OUTDOOR' : 'INDOOR' },
      ],
      riskCode,
      regimen,
    },
  ];

  return {
    mode: 'WBGT',
    setting: isOutdoor ? 'OUTDOOR' : 'INDOOR',
    tnwC: tnw,
    tgC: tg,
    taC: ta,
    metabolicClass: mc,
    wbgt: r4(wbgt),
    limits: lim,
    regimen,
    riskCode,
    steps,
    stepStrings,
  };
}

export function solveIlluminationLumen({
  targetLux = 500,
  areaM2 = 120,
  lampsPerLuminaire = 2,
  lumensPerLamp = 3200,
  cu = 0.65,
  mf = 0.80,
  intensityCd = 1200,
  distanceM = 2.0,
} = {}) {
  const E = Math.max(1, Number(targetLux) || 500);
  const A = Math.max(0.1, Number(areaM2) || 120);
  const n = Math.max(1, Number(lampsPerLuminaire) || 1);
  const phi = Math.max(1, Number(lumensPerLamp) || 3200);
  const CU = Math.max(0.05, Math.min(1, Number(cu) || 0.65));
  const MF = Math.max(0.05, Math.min(1, Number(mf) || 0.8));

  const denom = n * phi * CU * MF;
  const exactLuminaires = (E * A) / denom;
  const requiredLuminaires = Math.ceil(exactLuminaires);
  const achievedLux = (requiredLuminaires * denom) / A;

  const I = Math.max(0, Number(intensityCd) || 0);
  const d = Math.max(0.05, Number(distanceM) || 1);
  const pointLux = I / (d * d);

  const stepStrings = [
    `Lumen Method (ISO 8995-1): N = (E × A) / (n × Φ × CU × MF).`,
    `N = (${E} × ${A}) / (${n} × ${phi} × ${CU} × ${MF}) = ${r4(exactLuminaires)} → round up to ${requiredLuminaires} luminaires.`,
    `Achieved average illuminance = ${r4(achievedLux)} lux.`,
    `Inverse Square Law point illuminance: E = I / d² = ${I} / ${d}² = ${r4(pointLux)} lux.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN LIGHTING DESIGN PARAMETERS',
      description: 'ISO 8995-1 interior lighting design via the Lumen Method.',
      rows: [
        { param: 'Target Illuminance (E)', value: `${E} lux` },
        { param: 'Work Plane Area (A)', value: `${A} m²` },
        { param: 'Lamps / Luminaire (n) × Lumens (Φ)', value: `${n} × ${phi} lm` },
        { param: 'CU / Maintenance Factor (MF)', value: `${CU} / ${MF}` },
        { param: 'Point Source (I / d)', value: `${I} cd @ ${d} m` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: REQUIRED LUMINAIRES & POINT LUX',
      description: 'Always round luminaire count upward to guarantee target lux.',
      rows: [
        { code: 'N exact', label: 'Exact Luminaires', formula: `(${E} × ${A}) / (${n} × ${phi} × ${CU} × ${MF})`, value: String(r4(exactLuminaires)) },
        { code: 'N', label: 'Installed Luminaires', formula: '⌈N exact⌉', value: String(requiredLuminaires) },
        { code: 'E actual', label: 'Achieved Illuminance', formula: 'N × n × Φ × CU × MF / A', value: `${r4(achievedLux)} lux` },
        { code: 'E point', label: 'Point Source (I / d²)', formula: `${I} / ${d}²`, value: `${r4(pointLux)} lux` },
      ],
      equations: [`N = ⌈${r4(exactLuminaires)}⌉ = ${requiredLuminaires} luminaires`],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: LIGHTING FIXTURE COUNT',
      description: `Install ${requiredLuminaires} luminaires to achieve ${r4(achievedLux)} lux average illuminance.`,
      metrics: [
        { label: 'Required Luminaires', value: String(requiredLuminaires), primary: true },
        { label: 'Achieved Lux', value: `${r4(achievedLux)} lx` },
        { label: 'Exact N', value: String(r4(exactLuminaires)) },
        { label: 'Point Lux (I/d²)', value: `${r4(pointLux)} lx` },
      ],
    },
  ];

  return {
    mode: 'LUMEN',
    targetLux: E,
    areaM2: A,
    exactLuminaires: r4(exactLuminaires),
    requiredLuminaires,
    achievedLux: r4(achievedLux),
    pointLux: r4(pointLux),
    steps,
    stepStrings,
  };
}

export function solveVibrationExposure({
  vibrationType = 'HAV',
  rmsAccel = 3.6,
  exposureHours = 4,
} = {}) {
  const isWbv = String(vibrationType || 'HAV').toUpperCase() === 'WBV';
  const av = Math.max(0, Number(rmsAccel) || 0);
  const T = Math.max(0, Number(exposureHours) || 0);
  const a8 = av * Math.sqrt(T / 8);

  const eav = isWbv ? 0.5 : 2.5;
  const elv = isWbv ? 1.15 : 5.0;
  const timeToEav = av > 0 ? 8 * (eav / av) ** 2 : Infinity;
  const timeToElv = av > 0 ? 8 * (elv / av) ** 2 : Infinity;

  let riskCode = 'SAFE';
  let statusText = `BELOW EAV (< ${eav} m/s²)`;
  if (a8 >= elv) {
    riskCode = 'HIGH';
    statusText = `EXCEEDS ELV (≥ ${elv} m/s²) — STOP / REDUCE EXPOSURE`;
  } else if (a8 >= eav) {
    riskCode = 'ELEVATED';
    statusText = `ABOVE EAV (${eav}–${elv} m/s²) — CONTROLS REQUIRED`;
  }

  const stepStrings = [
    `${isWbv ? 'ISO 2631 Whole-Body Vibration (WBV)' : 'ISO 5349 Hand-Arm Vibration (HAV)'}: A(8) = aᵥ √(T / 8).`,
    `A(8) = ${av} × √(${T} / 8) = ${r4(a8)} m/s².`,
    `Thresholds: EAV = ${eav} m/s², ELV = ${elv} m/s² → ${statusText}.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN VIBRATION PARAMETERS',
      description: isWbv ? 'ISO 2631 Whole-Body Vibration daily exposure.' : 'ISO 5349 Hand-Arm Vibration daily exposure.',
      rows: [
        { param: 'Vibration Type', value: isWbv ? 'WBV (ISO 2631)' : 'HAV (ISO 5349)' },
        { param: 'RMS Acceleration (aᵥ)', value: `${av} m/s²` },
        { param: 'Daily Exposure Time (T)', value: `${T} hr` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: 8-HOUR EXPOSURE A(8)',
      description: 'Compare A(8) against Exposure Action Value (EAV) and Exposure Limit Value (ELV).',
      rows: [
        { code: 'A(8)', label: 'Daily Exposure', formula: `${av} × √(${T} / 8)`, value: `${r4(a8)} m/s²` },
        { code: 't EAV', label: 'Time to Reach EAV', formula: `8 × (${eav} / ${av})²`, value: Number.isFinite(timeToEav) ? `${r4(timeToEav)} hr` : '∞' },
        { code: 't ELV', label: 'Time to Reach ELV', formula: `8 × (${elv} / ${av})²`, value: Number.isFinite(timeToElv) ? `${r4(timeToElv)} hr` : '∞' },
      ],
      equations: [`A(8) = ${r4(a8)} m/s² (EAV = ${eav}, ELV = ${elv})`],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: VIBRATION COMPLIANCE',
      description: statusText,
      metrics: [
        { label: 'Daily A(8)', value: `${r4(a8)} m/s²`, primary: true, tone: riskCode === 'HIGH' ? 'danger' : riskCode === 'ELEVATED' ? 'warning' : 'success' },
        { label: 'EAV / ELV', value: `${eav} / ${elv}` },
        { label: 'Time to ELV', value: Number.isFinite(timeToElv) ? `${r4(timeToElv)} hr` : '∞' },
      ],
      riskCode,
      statusText,
    },
  ];

  return {
    mode: 'VIBRATION',
    vibrationType: isWbv ? 'WBV' : 'HAV',
    rmsAccel: av,
    exposureHours: T,
    a8: r4(a8),
    eav,
    elv,
    timeToEav: Number.isFinite(timeToEav) ? r4(timeToEav) : null,
    timeToElv: Number.isFinite(timeToElv) ? r4(timeToElv) : null,
    riskCode,
    statusText,
    steps,
    stepStrings,
  };
}

export function solveBoshSafetyMetrics({
  disablingInjuries = 4,
  lostWorkdays = 42,
  totalManHours = 500000,
  recordableCases = 9,
  dartCases = 5,
  chemicals = [
    { name: 'Toluene', conc: 25, tlv: 50 },
    { name: 'Acetone', conc: 120, tlv: 250 },
  ],
} = {}) {
  const inj = Math.max(0, Number(disablingInjuries) || 0);
  const days = Math.max(0, Number(lostWorkdays) || 0);
  const hrs = Number(totalManHours);
  const rec = Math.max(0, Number(recordableCases) || 0);
  const dart = Math.max(0, Number(dartCases) || 0);

  if (!Number.isFinite(hrs) || hrs <= 0) {
    return { error: 'Total man-hours must be greater than zero.' };
  }

  const fr = (inj * 1e6) / hrs;
  const sr = (days * 1e6) / hrs;
  const trir = (rec * 200000) / hrs;
  const ltir = (inj * 200000) / hrs;
  const dartRate = (dart * 200000) / hrs;

  const chemList = (Array.isArray(chemicals) ? chemicals : []).filter((c) => Number(c.tlv) > 0);
  const chemEval = chemList.map((c) => {
    const conc = Math.max(0, Number(c.conc) || 0);
    const tlv = Math.max(0.0001, Number(c.tlv));
    return { name: String(c.name || 'Agent'), conc, tlv, ratio: r4(conc / tlv) };
  });
  const mixtureIndex = chemEval.reduce((acc, c) => acc + c.ratio, 0);
  const chemSafe = mixtureIndex <= 1.0;

  const stepStrings = [
    `DOLE BOSH Frequency Rate: FR = (${inj} × 10⁶) / ${hrs} = ${r4(fr)}.`,
    `DOLE BOSH Severity Rate: SR = (${days} × 10⁶) / ${hrs} = ${r4(sr)}.`,
    `OSHA Rates (per 200,000 hrs): TRIR = ${r4(trir)}, LTIR = ${r4(ltir)}, DART = ${r4(dartRate)}.`,
    ...(chemEval.length > 0
      ? [`Airborne Mixture Index: Σ(Cᵢ / TLVᵢ) = ${r4(mixtureIndex)} → ${chemSafe ? 'COMPLIANT (≤ 1.0)' : 'EXCEEDS TLV (> 1.0)'}.`]
      : []),
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: GIVEN SAFETY & INDUSTRIAL HYGIENE DATA',
      description: 'DOLE OSHS / BOSH (per 1,000,000 hrs) & OSHA (per 200,000 hrs) inputs.',
      rows: [
        { param: 'Disabling Injuries / Lost Workdays', value: `${inj} cases / ${days} days` },
        { param: 'Total Man-Hours Worked', value: hrs.toLocaleString() },
        { param: 'OSHA Recordable / DART Cases', value: `${rec} / ${dart}` },
        { param: 'Airborne Chemicals Entered', value: String(chemEval.length) },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: SAFETY RATES & MIXTURE EXPOSURE',
      description: 'Additive mixture rule assumes similar toxicological target organs.',
      tableHeaders: ['METRIC', 'FORMULA', 'VALUE'],
      tableRows: [
        ['Frequency Rate (FR)', 'Injuries × 10⁶ / Man-Hours', r4(fr)],
        ['Severity Rate (SR)', 'Lost Days × 10⁶ / Man-Hours', r4(sr)],
        ['OSHA TRIR', 'Recordables × 200,000 / Man-Hours', r4(trir)],
        ['OSHA LTIR', 'Lost-Time Cases × 200,000 / Man-Hours', r4(ltir)],
        ['OSHA DART', 'DART Cases × 200,000 / Man-Hours', r4(dartRate)],
        ...(chemEval.length > 0 ? [['Mixture Index Σ(C/TLV)', chemEval.map((c) => `${c.conc}/${c.tlv}`).join(' + '), `${r4(mixtureIndex)} (${chemSafe ? 'OK' : 'EXCEEDS'})`]] : []),
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: BOSH SAFETY & EXPOSURE SUMMARY',
      description: chemEval.length > 0
        ? `Chemical mixture index is ${r4(mixtureIndex)} (${chemSafe ? 'compliant ≤ 1.0' : 'exceeds TLV > 1.0'}).`
        : `FR = ${r4(fr)}, SR = ${r4(sr)}, TRIR = ${r4(trir)}.`,
      metrics: [
        { label: 'Frequency Rate (FR)', value: String(r4(fr)), primary: true },
        { label: 'Severity Rate (SR)', value: String(r4(sr)) },
        { label: 'OSHA TRIR', value: String(r4(trir)) },
        { label: 'Mixture Σ(C/TLV)', value: chemEval.length > 0 ? String(r4(mixtureIndex)) : '—', tone: chemEval.length === 0 ? 'neutral' : chemSafe ? 'success' : 'danger' },
      ],
    },
  ];

  return {
    mode: 'SAFETY',
    fr: r4(fr),
    sr: r4(sr),
    trir: r4(trir),
    ltir: r4(ltir),
    dartRate: r4(dartRate),
    chemicals: chemEval,
    mixtureIndex: r4(mixtureIndex),
    chemSafe,
    steps,
    stepStrings,
  };
}
