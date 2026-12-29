/**
 * ergoDailyChallengesService.js
 * Deterministic date-seeded Daily Challenges for Ergonomics & Motion Study (5 Tracks):
 * 1. ERGO_PE — Physical Ergonomics (NIOSH / Murrell's Rest / Anthropometry)
 * 2. ERGO_CE — Cognitive Ergonomics (Fitts / Hick–Hyman / SDT / NASA-TLX / THERP)
 * 3. ERGO_MS — Motion Study (MTM-1 / Two-Handed Balance / Worker–Machine N*)
 * 4. ERGO_TS — Time Study & Work Measurement (Standard Time / Wright's / Westinghouse)
 * 5. ERGO_BE — Environmental Ergonomics & BOSH / ISO (Noise TWA, WBGT, Lumen, Vibration, FR)
 */

import { solveNioshLifting, solveMetabolicRest, solveAnthropometry } from './ergo/physicalErgoEngine.js';
import { solveFittsLaw, solveHickHyman, solveSignalDetection, solveNasaTlx, solveTherp } from './ergo/cognitiveErgoEngine.js';
import { solvePMTS, solveTwoHandBalance, solveManMachine } from './ergo/motionStudyEngine.js';
import { solveStandardTime, solveLearningCurve, solveWestinghouseRating } from './ergo/timeStudyEngine.js';
import { solveNoiseExposure, solveHeatStressWBGT, solveIlluminationLumen, solveVibrationExposure, solveBoshSafetyMetrics } from './ergo/boshEnvEngine.js';

export const ERGO_CHALLENGE_KEYS = {
  ERGO_PE: 'op_challenge_ergo_pe_solved',
  ERGO_CE: 'op_challenge_ergo_ce_solved',
  ERGO_MS: 'op_challenge_ergo_ms_solved',
  ERGO_TS: 'op_challenge_ergo_ts_solved',
  ERGO_BE: 'op_challenge_ergo_be_solved',
};

function getDateHash(dateStr) {
  let hash = 0;
  for (let i = 0; i < String(dateStr || '').length; i += 1) {
    hash = (hash << 5) - hash + String(dateStr).charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getDailyERGOPhysicalModel(dateStr) {
  const hash = getDateHash(dateStr);
  if (hash % 2 === 0) {
    const loadWeight = 12 + (hash % 10);
    const horizontalH = 25 + ((hash >> 2) % 5) * 5;
    const verticalV = 50 + ((hash >> 3) % 5) * 10;
    const travelD = 30 + ((hash >> 4) % 4) * 10;
    const asymmetryA = ((hash >> 5) % 4) * 15;
    const frequencyF = [0.5, 1, 2, 3][(hash >> 6) % 4];
    const durationCategory = ['SHORT', 'MODERATE', 'LONG'][(hash >> 7) % 3];
    const coupling = ['GOOD', 'FAIR', 'POOR'][(hash >> 8) % 3];
    const payload = {
      mode: 'NIOSH',
      units: 'METRIC',
      loadWeight: String(loadWeight),
      horizontalH: String(horizontalH),
      verticalV: String(verticalV),
      travelD: String(travelD),
      asymmetryA: String(asymmetryA),
      frequencyF: String(frequencyF),
      durationCategory,
      coupling,
    };
    const res = solveNioshLifting(payload);
    return {
      type: 'ERGO_PE',
      course: 'ERGO',
      solverCode: 'PE',
      solverRoute: '/solver/ergo/physical',
      title: 'DAILY PHYSICAL ERGONOMICS (NIOSH)',
      subtitle: 'REVISED NIOSH LIFTING EQUATION',
      prompt: `Compute the Recommended Weight Limit (RWL in kg) for a metric lifting task: Load = ${loadWeight} kg, H = ${horizontalH} cm, V = ${verticalV} cm, D = ${travelD} cm, A = ${asymmetryA}°, F = ${frequencyF}/min (${durationCategory}), Coupling = ${coupling}.`,
      targetLabel: 'Recommended Weight Limit (RWL, kg)',
      expectedValue: res.rwl,
      tolerance: 0.15,
      answerUnit: 'kg',
      hint: 'RWL = 23 × HM × VM × DM × AM × FM × CM',
      solutionSteps: res.stepStrings || [],
      model: payload,
    };
  }
  const taskEnergyKcalMin = Number((6.0 + (hash % 6) * 0.5).toFixed(1));
  const maxAcceptableKcalMin = 5.0;
  const payload = {
    mode: 'METABOLIC',
    taskEnergyKcalMin: String(taskEnergyKcalMin),
    maxAcceptableKcalMin: String(maxAcceptableKcalMin),
    basalKcalMin: '1.5',
    shiftMinutes: '480',
  };
  const res = solveMetabolicRest(payload);
  return {
    type: 'ERGO_PE',
    course: 'ERGO',
    solverCode: 'PE',
    solverRoute: '/solver/ergo/physical',
    title: 'DAILY PHYSICAL ERGONOMICS (REST)',
    subtitle: "MURRELL'S METABOLIC REST ALLOWANCE",
    prompt: `A task requires E = ${taskEnergyKcalMin} kcal/min. With Eₘₐₓ = 5.0 kcal/min and basal E₀ = 1.5 kcal/min, calculate Murrell's Rest Allowance (%).`,
    targetLabel: 'Rest Allowance (%)',
    expectedValue: res.restAllowancePct,
    tolerance: 0.25,
    answerUnit: '%',
    hint: 'R = (E − Eₘₐₓ) / (E − E₀) × 100%',
    solutionSteps: res.stepStrings || [],
    model: payload,
  };
}

export function getDailyERGOCognitiveModel(dateStr) {
  const hash = getDateHash(dateStr);
  const variant = hash % 3;
  if (variant === 0) {
    const distanceD = [160, 240, 320, 480, 640][(hash >> 2) % 5];
    const targetWidthW = [20, 32, 40, 64][(hash >> 3) % 4];
    const aMs = 100;
    const bMs = 150;
    const payload = { mode: 'FITTS', aMs: String(aMs), bMs: String(bMs), distanceD: String(distanceD), targetWidthW: String(targetWidthW) };
    const res = solveFittsLaw(payload);
    return {
      type: 'ERGO_CE',
      course: 'ERGO',
      solverCode: 'CE',
      solverRoute: '/solver/ergo/cognitive',
      title: "DAILY COGNITIVE ERGO (FITTS'S LAW)",
      subtitle: 'SHANNON INDEX OF DIFFICULTY',
      prompt: `Find the Movement Time MT (ms) using Shannon Fitts's Law: a = ${aMs} ms, b = ${bMs} ms/bit, D = ${distanceD} px, W = ${targetWidthW} px.`,
      targetLabel: 'Movement Time (ms)',
      expectedValue: res.mtMs,
      tolerance: 1.5,
      answerUnit: 'ms',
      hint: 'MT = a + b · log₂(D/W + 1)',
      solutionSteps: res.stepStrings || [],
      model: payload,
    };
  }
  if (variant === 1) {
    const numChoices = [4, 6, 8, 12, 16][(hash >> 2) % 5];
    const aMs = 200;
    const bMs = 155;
    const payload = { mode: 'HICK', aMs: String(aMs), bMs: String(bMs), numChoices: String(numChoices) };
    const res = solveHickHyman(payload);
    return {
      type: 'ERGO_CE',
      course: 'ERGO',
      solverCode: 'CE',
      solverRoute: '/solver/ergo/cognitive',
      title: "DAILY COGNITIVE ERGO (HICK'S LAW)",
      subtitle: 'CHOICE REACTION TIME',
      prompt: `Calculate Choice Reaction Time RT (ms) for n = ${numChoices} equally likely stimuli with a = ${aMs} ms and b = ${bMs} ms/bit.`,
      targetLabel: 'Reaction Time (ms)',
      expectedValue: res.rtMs,
      tolerance: 1.5,
      answerUnit: 'ms',
      hint: 'RT = a + b · log₂(n)',
      solutionSteps: res.stepStrings || [],
      model: payload,
    };
  }
  const hits = 34 + (hash % 12);
  const fa = 4 + ((hash >> 2) % 12);
  const payload = { mode: 'SDT', hits: String(hits), misses: String(50 - hits), falseAlarms: String(fa), correctRejections: String(50 - fa) };
  const res = solveSignalDetection(payload);
  return {
    type: 'ERGO_CE',
    course: 'ERGO',
    solverCode: 'CE',
    solverRoute: '/solver/ergo/cognitive',
    title: 'DAILY COGNITIVE ERGO (SDT)',
    subtitle: 'SIGNAL DETECTION SENSITIVITY',
    prompt: `In a detection task (50 signal, 50 noise trials): Hits = ${hits}, Misses = ${50 - hits}, False Alarms = ${fa}, Correct Rejections = ${50 - fa}. Compute sensitivity d′.`,
    targetLabel: 'Sensitivity (d′)',
    expectedValue: res.dPrime,
    tolerance: 0.05,
    answerUnit: '',
    hint: 'd′ = z(H) − z(FA)',
    solutionSteps: res.stepStrings || [],
    model: payload,
  };
}

export function getDailyERGOMotionModel(dateStr) {
  const hash = getDateHash(dateStr);
  if (hash % 2 === 0) {
    const allow = [10, 12, 15, 18][(hash >> 2) % 4];
    const r = 10 + (hash % 6);
    const elements = [
      { code: 'R14B', description: 'Reach to part', tmu: String(r) },
      { code: 'G1A', description: 'Grasp part', tmu: '2.0' },
      { code: 'M12B', description: 'Move to fixture', tmu: '13.4' },
      { code: 'P1SE', description: 'Position', tmu: '5.6' },
      { code: 'RL1', description: 'Release', tmu: '2.0' },
    ];
    const payload = { mode: 'PMTS', system: 'MTM1', allowancePct: String(allow), elements };
    const res = solvePMTS(payload);
    return {
      type: 'ERGO_MS',
      course: 'ERGO',
      solverCode: 'MS',
      solverRoute: '/solver/ergo/motion-study',
      title: 'DAILY MOTION STUDY (MTM-1)',
      subtitle: 'TMU TO STANDARD TIME',
      prompt: `Convert an MTM-1 cycle totaling ${res.totalTmu} TMU into Standard Time (seconds) using a ${allow}% allowance.`,
      targetLabel: 'Standard Time (s)',
      expectedValue: res.stdSeconds,
      tolerance: 0.05,
      answerUnit: 's',
      hint: '1 TMU = 0.036 s; ST = NT × (1 + A)',
      solutionSteps: res.stepStrings || [],
      model: payload,
    };
  }
  const t1 = 1.2 + (hash % 5) * 0.2;
  const elements = [
    { id: '1', leftDesc: 'Reach & grasp', leftTime: String(Number(t1.toFixed(1))), leftType: 'WORK', rightDesc: 'Wait', rightTime: String(Number(t1.toFixed(1))), rightType: 'IDLE' },
    { id: '2', leftDesc: 'Hold base', leftTime: '2.0', leftType: 'IDLE', rightDesc: 'Insert pin', rightTime: '2.0', rightType: 'WORK' },
    { id: '3', leftDesc: 'Move cover', leftTime: '1.5', leftType: 'WORK', rightDesc: 'Move to bin', rightTime: '1.5', rightType: 'WORK' },
  ];
  const payload = { mode: 'TWO_HAND', elements };
  const res = solveTwoHandBalance(payload);
  return {
    type: 'ERGO_MS',
    course: 'ERGO',
    solverCode: 'MS',
    solverRoute: '/solver/ergo/motion-study',
    title: 'DAILY MOTION STUDY (2-HAND)',
    subtitle: 'TWO-HANDED BALANCE EFFICIENCY',
    prompt: `Compute the Two-Hand Balance Efficiency (%) for a 3-step operation: Step 1 (L: work ${t1.toFixed(1)}s, R: idle ${t1.toFixed(1)}s), Step 2 (L: hold 2.0s, R: work 2.0s), Step 3 (L: work 1.5s, R: work 1.5s).`,
    targetLabel: 'Balance Efficiency (%)',
    expectedValue: res.balanceEfficiencyPct,
    tolerance: 0.25,
    answerUnit: '%',
    hint: 'Eff = (L active + R active) / (2 × Cycle Time) × 100%',
    solutionSteps: res.stepStrings || [],
    model: payload,
  };
}

export function getDailyERGOTimeStudyModel(dateStr) {
  const hash = getDateHash(dateStr);
  if (hash % 2 === 0) {
    const base = 1.2 + (hash % 6) * 0.2;
    const obs = [base, base + 0.08, base - 0.06, base + 0.04, base - 0.06].map((v) => Number(v.toFixed(2)));
    const ratingPct = [95, 100, 105, 110][(hash >> 2) % 4];
    const allowancePct = [12, 15, 18][(hash >> 3) % 3];
    const payload = {
      mode: 'STANDARD_TIME',
      allowanceMethod: 'STANDARD',
      observations: obs,
      ratingPct: String(ratingPct),
      allowancePct: String(allowancePct),
      zValue: '1.96',
      accuracyPct: '5',
    };
    const res = solveStandardTime(payload);
    return {
      type: 'ERGO_TS',
      course: 'ERGO',
      solverCode: 'TS',
      solverRoute: '/solver/ergo/time-study',
      title: 'DAILY TIME STUDY (ST)',
      subtitle: 'NORMAL & STANDARD TIME',
      prompt: `Given readings [${obs.join(', ')}] min, performance rating PR = ${ratingPct}%, and allowance A = ${allowancePct}% (Standard Formula), compute Standard Time ST (min).`,
      targetLabel: 'Standard Time (min)',
      expectedValue: res.standardTime,
      tolerance: 0.03,
      answerUnit: 'min',
      hint: 'NT = OT × (PR/100); ST = NT × (1 + A)',
      solutionSteps: res.stepStrings || [],
      model: payload,
    };
  }
  const t1 = [80, 100, 120, 150][(hash >> 2) % 4];
  const lr = [75, 80, 85][(hash >> 3) % 3];
  const n = [4, 6, 8, 10][(hash >> 4) % 4];
  const payload = {
    mode: 'LEARNING_CURVE',
    firstUnitTime: String(t1),
    learningRatePct: String(lr),
    targetUnit: String(n),
  };
  const res = solveLearningCurve(payload);
  return {
    type: 'ERGO_TS',
    course: 'ERGO',
    solverCode: 'TS',
    solverRoute: '/solver/ergo/time-study',
    title: "DAILY TIME STUDY (WRIGHT'S)",
    subtitle: 'LEARNING CURVE PROJECTION',
    prompt: `A process has first-unit time T₁ = ${t1} min and an ${lr}% learning curve. Compute the expected time Tₙ for unit n = ${n}.`,
    targetLabel: `Unit ${n} Time (min)`,
    expectedValue: res.unitTime,
    tolerance: 0.35,
    answerUnit: 'min',
    hint: 'Tₙ = T₁ · nᵇ, where b = ln(r) / ln(2)',
    solutionSteps: res.stepStrings || [],
    model: payload,
  };
}

export function getDailyERGOBoshEnvModel(dateStr) {
  const hash = getDateHash(dateStr);
  const v = hash % 5;
  if (v === 0) {
    const spl = [88, 92, 95][(hash >> 2) % 3];
    const hrs = [2, 3, 4][(hash >> 3) % 3];
    const payload = { mode: 'NOISE', exchangeRateDb: '5', criterionDb: '90', intervals: [{ label: 'Work Zone', splDb: String(spl), hours: String(hrs) }, { label: 'Quiet Zone', splDb: '80', hours: String(8 - hrs) }], splSources: `${spl}, ${spl}`, refSplDb: '96', refDistM: '1', targetDistM: '4', nrrDb: '25' };
    const res = solveNoiseExposure(payload);
    return {
      type: 'ERGO_BE', course: 'ERGO', solverCode: 'BE', solverRoute: '/solver/ergo/bosh-env',
      title: 'DAILY BOSH / ISO (NOISE DOSE)', subtitle: 'OSHA / DOLE OSHS 5 dB EXCHANGE RATE',
      prompt: `A worker is exposed to ${spl} dBA for ${hrs} hrs and 80 dBA for ${8 - hrs} hrs. Compute the 8-hr Noise Dose (%) using a 90 dBA criterion and 5 dB exchange rate.`,
      targetLabel: 'Noise Dose (%)', expectedValue: res.dosePct, tolerance: 0.5, answerUnit: '%',
      hint: 'Allowed time Tᵢ halves every 5 dB above 90 dBA; D = 100 × Σ(Cᵢ / Tᵢ)', solutionSteps: res.stepStrings || [], model: payload,
    };
  }
  if (v === 1) {
    const tnw = 24 + (hash % 5);
    const tg = 30 + ((hash >> 2) % 6);
    const payload = { mode: 'WBGT', setting: 'INDOOR', tnwC: String(tnw), tgC: String(tg), taC: '30', metabolicClass: 'MODERATE' };
    const res = solveHeatStressWBGT(payload);
    return {
      type: 'ERGO_BE', course: 'ERGO', solverCode: 'BE', solverRoute: '/solver/ergo/bosh-env',
      title: 'DAILY BOSH / ISO (WBGT HEAT)', subtitle: 'ISO 7243 INDOOR HEAT STRESS',
      prompt: `Compute the Indoor WBGT (°C) for Tnw = ${tnw} °C and Tg = ${tg} °C.`,
      targetLabel: 'WBGT (°C)', expectedValue: res.wbgt, tolerance: 0.1, answerUnit: '°C',
      hint: 'Indoor WBGT = 0.7 Tnw + 0.3 Tg', solutionSteps: res.stepStrings || [], model: payload,
    };
  }
  if (v === 2) {
    const targetLux = [300, 500, 750][(hash >> 2) % 3];
    const areaM2 = [80, 100, 120, 160][(hash >> 3) % 4];
    const payload = { mode: 'LUMEN', targetLux: String(targetLux), areaM2: String(areaM2), lampsPerLuminaire: '2', lumensPerLamp: '3200', cu: '0.65', mf: '0.80', intensityCd: '1200', distanceM: '2' };
    const res = solveIlluminationLumen(payload);
    return {
      type: 'ERGO_BE', course: 'ERGO', solverCode: 'BE', solverRoute: '/solver/ergo/bosh-env',
      title: 'DAILY BOSH / ISO (LUMEN METHOD)', subtitle: 'ISO 8995-1 LIGHTING DESIGN',
      prompt: `A ${areaM2} m² room needs ${targetLux} lux using 2-lamp luminaires (3200 lm/lamp, CU = 0.65, MF = 0.80). Find the required number of luminaires (rounded up).`,
      targetLabel: 'Required Luminaires', expectedValue: res.requiredLuminaires, tolerance: 0.1, answerUnit: 'fixtures',
      hint: 'N = ⌈(E × A) / (n × Φ × CU × MF)⌉', solutionSteps: res.stepStrings || [], model: payload,
    };
  }
  if (v === 3) {
    const av = [2.4, 3.6, 4.8, 6.0][(hash >> 2) % 4];
    const T = [2, 4, 6][(hash >> 3) % 3];
    const payload = { mode: 'VIBRATION', vibrationType: 'HAV', rmsAccel: String(av), exposureHours: String(T) };
    const res = solveVibrationExposure(payload);
    return {
      type: 'ERGO_BE', course: 'ERGO', solverCode: 'BE', solverRoute: '/solver/ergo/bosh-env',
      title: 'DAILY BOSH / ISO (VIBRATION)', subtitle: 'ISO 5349 HAND-ARM A(8)',
      prompt: `A grinder produces aᵥ = ${av} m/s² for T = ${T} hrs/day. Compute the daily 8-hr vibration exposure A(8) in m/s².`,
      targetLabel: 'A(8) (m/s²)', expectedValue: res.a8, tolerance: 0.05, answerUnit: 'm/s²',
      hint: 'A(8) = aᵥ √(T / 8)', solutionSteps: res.stepStrings || [], model: payload,
    };
  }
  const inj = 2 + (hash % 6);
  const hrs = [250000, 500000, 1000000][(hash >> 2) % 3];
  const payload = { mode: 'SAFETY', disablingInjuries: String(inj), lostWorkdays: '40', totalManHours: String(hrs), recordableCases: String(inj + 4), dartCases: String(inj + 1), chemicals: [] };
  const res = solveBoshSafetyMetrics(payload);
  return {
    type: 'ERGO_BE', course: 'ERGO', solverCode: 'BE', solverRoute: '/solver/ergo/bosh-env',
    title: 'DAILY BOSH (FREQUENCY RATE)', subtitle: 'DOLE OSHS INJURY RATE',
    prompt: `A plant recorded ${inj} disabling injuries over ${hrs.toLocaleString()} man-hours. Compute the DOLE BOSH Frequency Rate (per 1,000,000 hrs).`,
    targetLabel: 'Frequency Rate (FR)', expectedValue: res.fr, tolerance: 0.1, answerUnit: '',
    hint: 'FR = (Disabling Injuries × 1,000,000) / Total Man-Hours', solutionSteps: res.stepStrings || [], model: payload,
  };
}

export function getERGOChallengeModelForDate(trackOrDate, dateOrTrack) {
  const isTrackFirst = String(trackOrDate || '').toUpperCase().startsWith('ERGO_');
  const track = String(isTrackFirst ? trackOrDate : dateOrTrack || '').toUpperCase();
  const dateStr = isTrackFirst ? dateOrTrack : trackOrDate;
  let base = null;
  if (track === 'ERGO_PE') {
    const h = getDateHash(dateStr);
    if (h % 3 === 2) {
      const mean = [165, 170, 175][(h >> 2) % 3];
      const sd = [6.5, 7.2, 7.8][(h >> 3) % 3];
      const pct = [5, 95][(h >> 4) % 2];
      const payload = { mode: 'ANTHROPOMETRY', mean: String(mean), stdDev: String(sd), percentile: String(pct), designType: pct === 95 ? 'CLEARANCE' : 'REACH', lowPct: '5', highPct: '95', unit: 'cm' };
      const res = solveAnthropometry(payload);
      base = {
        type: 'ERGO_PE', course: 'ERGO', solverCode: 'PE', solverRoute: '/solver/ergo/physical',
        title: 'DAILY PHYSICAL ERGO (ANTHROPOMETRY)', subtitle: 'PERCENTILE DESIGN (μ ± zσ)',
        prompt: `For stature μ = ${mean} cm and σ = ${sd} cm, compute the ${pct}th percentile (cm).`,
        targetLabel: `P${pct} (cm)`, expectedValue: res.value, tolerance: 0.15, answerUnit: 'cm',
        hint: 'X = μ + zσ (z = ±1.6449 for P95/P5)', solutionSteps: res.stepStrings || [], model: payload,
      };
    } else base = getDailyERGOPhysicalModel(dateStr);
  } else if (track === 'ERGO_CE') {
    const h = getDateHash(dateStr);
    if (h % 5 === 3) {
      const r = { mental: 60 + (h % 30), physical: 30 + (h % 20), temporal: 55 + (h % 25), performance: 40 + (h % 20), effort: 65 + (h % 20), frustration: 35 + (h % 30) };
      const payload = { mode: 'NASA_TLX', modeType: 'RAW', ratings: r, weights: { mental: 3, physical: 2, temporal: 3, performance: 2, effort: 3, frustration: 2 } };
      const res = solveNasaTlx(payload);
      base = {
        type: 'ERGO_CE', course: 'ERGO', solverCode: 'CE', solverRoute: '/solver/ergo/cognitive',
        title: 'DAILY COGNITIVE ERGO (NASA-TLX)', subtitle: 'RAW WORKLOAD SCORE',
        prompt: `Compute the Raw NASA-TLX workload score (unweighted mean) for ratings M=${r.mental}, P=${r.physical}, T=${r.temporal}, Perf=${r.performance}, E=${r.effort}, F=${r.frustration}.`,
        targetLabel: 'Raw NASA-TLX', expectedValue: res.rawScore, tolerance: 0.25, answerUnit: '',
        hint: 'Raw TLX = sum of 6 ratings / 6', solutionSteps: res.stepStrings || [], model: payload,
      };
    } else if (h % 5 === 4) {
      const payload = { mode: 'THERP', structure: 'SERIES', recoveryFactor: '1.0', hepTasks: [{ name: 'Step 1', hep: '0.02' }, { name: 'Step 2', hep: '0.01' }] };
      const res = solveTherp(payload);
      base = {
        type: 'ERGO_CE', course: 'ERGO', solverCode: 'CE', solverRoute: '/solver/ergo/cognitive',
        title: 'DAILY COGNITIVE ERGO (THERP)', subtitle: 'SERIES HUMAN RELIABILITY',
        prompt: 'Compute the series system reliability R (as a decimal 0–1) for two sequential human tasks with HEP₁ = 0.02 and HEP₂ = 0.01.',
        targetLabel: 'System Reliability R', expectedValue: res.netReliability, tolerance: 0.005, answerUnit: '',
        hint: 'R = (1 − HEP₁)(1 − HEP₂)', solutionSteps: res.stepStrings || [], model: payload,
      };
    } else base = getDailyERGOCognitiveModel(dateStr);
  } else if (track === 'ERGO_MS') {
    const h = getDateHash(dateStr);
    if (h % 3 === 2) {
      const L = [1.0, 1.5, 2.0][(h >> 2) % 3];
      const M = [4.0, 5.0, 6.0, 8.0][(h >> 3) % 4];
      const W = 0.5;
      const payload = { mode: 'MAN_MACHINE', loadUnloadMin: String(L), machineRunMin: String(M), walkMin: String(W), numMachines: '0', operatorRateHr: '12', machineRateHr: '18' };
      const res = solveManMachine(payload);
      base = {
        type: 'ERGO_MS', course: 'ERGO', solverCode: 'MS', solverRoute: '/solver/ergo/motion-study',
        title: 'DAILY MOTION STUDY (MAN–MACHINE)', subtitle: 'THEORETICAL MACHINE RATIO N*',
        prompt: `Given load/unload L = ${L} min, machine run M = ${M} min, and walk W = ${W} min, find the theoretical optimal machine ratio N* = (L + M) / (L + W).`,
        targetLabel: 'Optimal Ratio N*', expectedValue: res.nRatio, tolerance: 0.05, answerUnit: '',
        hint: 'N* = (L + M) / (L + W)', solutionSteps: res.stepStrings || [], model: payload,
      };
    } else base = getDailyERGOMotionModel(dateStr);
  } else if (track === 'ERGO_TS') {
    const h = getDateHash(dateStr);
    if (h % 3 === 2) {
      const payload = { mode: 'WESTINGHOUSE', observedTime: '1.50', skillCode: 'C1', effortCode: 'C2', conditionCode: 'D', consistencyCode: 'C', allowancePct: '15', allowanceMethod: 'STANDARD' };
      const res = solveWestinghouseRating(payload);
      base = {
        type: 'ERGO_TS', course: 'ERGO', solverCode: 'TS', solverRoute: '/solver/ergo/time-study',
        title: 'DAILY TIME STUDY (WESTINGHOUSE)', subtitle: 'FOUR-FACTOR RATING',
        prompt: 'An element has OT = 1.50 min with Westinghouse codes Skill C1 (+0.06), Effort C2 (+0.02), Conditions D (0.00), Consistency C (+0.01), and 15% allowance (Standard formula). Compute ST (min).',
        targetLabel: 'Standard Time (min)', expectedValue: res.standardTime, tolerance: 0.03, answerUnit: 'min',
        hint: 'PR = 1 + Σ; NT = OT × PR; ST = NT × (1 + A)', solutionSteps: res.stepStrings || [], model: payload,
      };
    } else base = getDailyERGOTimeStudyModel(dateStr);
  } else if (track === 'ERGO_BE') {
    base = getDailyERGOBoshEnvModel(dateStr);
  }
  if (!base) return null;
  return {
    ...base,
    inputLabel: base.targetLabel || 'ANS:',
    correctValue: base.expectedValue,
    explanation: Array.isArray(base.solutionSteps) ? base.solutionSteps.join(' ') : '',
  };
}

function approxEq(a, b, eps = 0.02) {
  const na = Number(a);
  const nb = Number(b);
  return Number.isFinite(na) && Number.isFinite(nb) && Math.abs(na - nb) <= eps;
}

const SOLVER_CODE_TO_TRACK = {
  PE: 'ERGO_PE',
  CE: 'ERGO_CE',
  MS: 'ERGO_MS',
  TS: 'ERGO_TS',
  BE: 'ERGO_BE',
};

export function matchesERGOModelForDateAndTrack(trackOrDate, modelOrTrack, dateOrModel) {
  // Supports both (dateStr, track, inputModel) and (solverCode, inputModel, dateStr)
  let dateStr = trackOrDate;
  let track = modelOrTrack;
  let inputModel = dateOrModel;
  const firstUpper = String(trackOrDate || '').toUpperCase();
  if (SOLVER_CODE_TO_TRACK[firstUpper] || firstUpper.startsWith('ERGO_')) {
    track = SOLVER_CODE_TO_TRACK[firstUpper] || firstUpper;
    inputModel = modelOrTrack;
    dateStr = dateOrModel;
  } else {
    const tUpper = String(track || '').toUpperCase();
    track = SOLVER_CODE_TO_TRACK[tUpper] || tUpper;
  }

  if (!inputModel || typeof inputModel !== 'object') return false;
  const challenge = getERGOChallengeModelForDate(dateStr, track);
  if (!challenge || !challenge.model) return false;
  const cm = challenge.model;
  if (String(inputModel.mode || '').toUpperCase() !== String(cm.mode || '').toUpperCase()) return false;

  if (track === 'ERGO_PE') {
    if (cm.mode === 'NIOSH') {
      return (
        approxEq(inputModel.loadWeight, cm.loadWeight) &&
        approxEq(inputModel.horizontalH, cm.horizontalH) &&
        approxEq(inputModel.verticalV, cm.verticalV) &&
        approxEq(inputModel.travelD, cm.travelD) &&
        approxEq(inputModel.asymmetryA, cm.asymmetryA)
      );
    }
    if (cm.mode === 'ANTHROPOMETRY') {
      return approxEq(inputModel.mean, cm.mean) && approxEq(inputModel.stdDev, cm.stdDev) && approxEq(inputModel.percentile, cm.percentile);
    }
    return approxEq(inputModel.taskEnergyKcalMin, cm.taskEnergyKcalMin) && approxEq(inputModel.maxAcceptableKcalMin, cm.maxAcceptableKcalMin);
  }
  if (track === 'ERGO_CE') {
    if (cm.mode === 'FITTS') return approxEq(inputModel.distanceD, cm.distanceD) && approxEq(inputModel.targetWidthW, cm.targetWidthW);
    if (cm.mode === 'HICK') return approxEq(inputModel.numChoices, cm.numChoices);
    if (cm.mode === 'NASA_TLX') return approxEq(inputModel.ratings?.mental, cm.ratings?.mental) && approxEq(inputModel.ratings?.temporal, cm.ratings?.temporal);
    if (cm.mode === 'THERP') return (inputModel.hepTasks?.length || 0) === (cm.hepTasks?.length || 0) && approxEq(inputModel.hepTasks?.[0]?.hep, cm.hepTasks?.[0]?.hep);
    return approxEq(inputModel.hits, cm.hits) && approxEq(inputModel.falseAlarms, cm.falseAlarms);
  }
  if (track === 'ERGO_MS') {
    if (cm.mode === 'PMTS') {
      return approxEq(inputModel.allowancePct, cm.allowancePct) && (inputModel.elements?.length || 0) === (cm.elements?.length || 0);
    }
    if (cm.mode === 'MAN_MACHINE') {
      return approxEq(inputModel.loadUnloadMin, cm.loadUnloadMin) && approxEq(inputModel.machineRunMin, cm.machineRunMin) && approxEq(inputModel.walkMin, cm.walkMin);
    }
    return (inputModel.elements?.length || 0) === (cm.elements?.length || 0) && approxEq(inputModel.elements?.[0]?.leftTime, cm.elements?.[0]?.leftTime);
  }
  if (track === 'ERGO_TS') {
    if (cm.mode === 'STANDARD_TIME') {
      return approxEq(inputModel.ratingPct, cm.ratingPct) && approxEq(inputModel.allowancePct, cm.allowancePct);
    }
    if (cm.mode === 'WESTINGHOUSE') {
      return approxEq(inputModel.observedTime, cm.observedTime) && inputModel.skillCode === cm.skillCode && inputModel.effortCode === cm.effortCode;
    }
    return approxEq(inputModel.firstUnitTime, cm.firstUnitTime) && approxEq(inputModel.learningRatePct, cm.learningRatePct) && approxEq(inputModel.targetUnit, cm.targetUnit);
  }
  if (track === 'ERGO_BE') {
    if (cm.mode === 'NOISE') return approxEq(inputModel.intervals?.[0]?.splDb, cm.intervals?.[0]?.splDb) && approxEq(inputModel.intervals?.[0]?.hours, cm.intervals?.[0]?.hours);
    if (cm.mode === 'WBGT') return approxEq(inputModel.tnwC, cm.tnwC) && approxEq(inputModel.tgC, cm.tgC);
    if (cm.mode === 'LUMEN') return approxEq(inputModel.targetLux, cm.targetLux) && approxEq(inputModel.areaM2, cm.areaM2);
    if (cm.mode === 'VIBRATION') return approxEq(inputModel.rmsAccel, cm.rmsAccel) && approxEq(inputModel.exposureHours, cm.exposureHours);
    return approxEq(inputModel.disablingInjuries, cm.disablingInjuries) && approxEq(inputModel.totalManHours, cm.totalManHours);
  }
  return false;
}

export function checkMatchesERGOCurrentDailyProblem(solverCodeOrTrack, inputModel, todayKey) {
  const norm = String(solverCodeOrTrack || '').toUpperCase();
  const track = SOLVER_CODE_TO_TRACK[norm] || norm;
  if (!matchesERGOModelForDateAndTrack(todayKey, track, inputModel)) return null;
  const labelMap = {
    ERGO_PE: 'DAILY ERGO (PHYSICAL ERGONOMICS)',
    ERGO_CE: 'DAILY ERGO (COGNITIVE ERGONOMICS)',
    ERGO_MS: 'DAILY ERGO (MOTION STUDY)',
    ERGO_TS: 'DAILY ERGO (TIME STUDY)',
    ERGO_BE: 'DAILY ERGO (BOSH / ISO)',
  };
  return {
    isMatch: true,
    track: labelMap[track] || track,
    message:
      "CHALLENGE INTEGRITY LOCKOUT: This model matches today's active Daily ERGO Challenge. Current daily problems cannot be solved via the general solver. Please solve it directly in the Daily Challenge section.",
  };
}
