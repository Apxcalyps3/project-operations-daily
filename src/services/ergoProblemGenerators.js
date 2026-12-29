/**
 * ergoProblemGenerators.js
 * Randomized solvable problem generators for all 4 Ergonomics & Motion Study solvers.
 */

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

export function generateRandomPhysicalErgoProblem(mode = 'NIOSH') {
  const m = String(mode || 'NIOSH').toUpperCase();
  if (m === 'METABOLIC') {
    return {
      mode: 'METABOLIC',
      taskEnergyKcalMin: String(pick([6.2, 6.8, 7.4, 8.0, 8.5])),
      maxAcceptableKcalMin: String(pick([4.5, 5.0, 5.2])),
      basalKcalMin: '1.5',
      shiftMinutes: String(pick([420, 450, 480])),
    };
  }
  return {
    mode: 'NIOSH',
    units: 'METRIC',
    loadWeight: String(randInt(10, 22)),
    horizontalH: String(pick([25, 30, 35, 40, 45, 50])),
    verticalV: String(pick([45, 55, 65, 75, 85, 95])),
    travelD: String(pick([25, 35, 45, 60, 75])),
    asymmetryA: String(pick([0, 15, 30, 45, 60])),
    frequencyF: String(pick([0.5, 1, 2, 3, 4])),
    durationCategory: pick(['SHORT', 'MODERATE', 'LONG']),
    coupling: pick(['GOOD', 'FAIR', 'POOR']),
  };
}

export function generateRandomCognitiveErgoProblem(mode = 'FITTS') {
  const m = String(mode || 'FITTS').toUpperCase();
  if (m === 'HICK') {
    return {
      mode: 'HICK',
      aMs: String(pick([150, 180, 200, 220])),
      bMs: String(pick([140, 155, 170])),
      numChoices: String(pick([2, 4, 6, 8, 12, 16])),
    };
  }
  if (m === 'SDT') {
    const hits = randInt(32, 47);
    const fa = randInt(3, 18);
    return {
      mode: 'SDT',
      hits: String(hits),
      misses: String(50 - hits),
      falseAlarms: String(fa),
      correctRejections: String(50 - fa),
    };
  }
  return {
    mode: 'FITTS',
    aMs: String(pick([80, 100, 120])),
    bMs: String(pick([130, 150, 175])),
    distanceD: String(pick([120, 200, 320, 480, 640])),
    targetWidthW: String(pick([20, 32, 40, 60, 80])),
  };
}

export function generateRandomMotionStudyProblem(mode = 'PMTS') {
  const m = String(mode || 'PMTS').toUpperCase();
  if (m === 'TWO_HAND') {
    return {
      mode: 'TWO_HAND',
      elements: [
        { id: '1', leftDesc: 'Reach & grasp base', leftTime: String(pick([1.2, 1.5, 1.8])), leftType: 'WORK', rightDesc: 'Idle / wait', rightTime: '1.5', rightType: 'IDLE' },
        { id: '2', leftDesc: 'Hold base', leftTime: '2.0', leftType: 'IDLE', rightDesc: 'Pick & insert pin', rightTime: String(pick([1.8, 2.0, 2.4])), rightType: 'WORK' },
        { id: '3', leftDesc: 'Position cover', leftTime: String(pick([1.4, 1.6, 2.0])), leftType: 'WORK', rightDesc: 'Reach screwdriver', rightTime: String(pick([1.2, 1.5])), rightType: 'WORK' },
        { id: '4', leftDesc: 'Hold assembly', leftTime: '1.0', leftType: 'IDLE', rightDesc: 'Fasten screw', rightTime: String(pick([1.5, 2.2])), rightType: 'WORK' },
      ],
    };
  }
  return {
    mode: 'PMTS',
    system: 'MTM1',
    allowancePct: String(pick([10, 12, 15, 18])),
    elements: [
      { code: 'R14B', description: 'Reach to part', tmu: String(pick([10.5, 12.9, 14.4, 17.0])) },
      { code: 'G1A', description: 'Grasp part', tmu: String(pick([2.0, 3.5, 5.6])) },
      { code: 'M12B', description: 'Move to fixture', tmu: String(pick([12.2, 13.4, 14.6])) },
      { code: 'P1SE', description: 'Position part', tmu: String(pick([5.6, 9.1, 11.2])) },
      { code: 'RL1', description: 'Release load', tmu: '2.0' },
    ],
  };
}

export function generateRandomTimeStudyProblem(mode = 'STANDARD_TIME') {
  const m = String(mode || 'STANDARD_TIME').toUpperCase();
  if (m === 'WORK_SAMPLING') {
    const total = pick([200, 250, 300, 400]);
    const count = Math.round(total * pick([0.2, 0.25, 0.3, 0.35]));
    return {
      mode: 'WORK_SAMPLING',
      pEstimate: String(pick([0.2, 0.25, 0.3, 0.4])),
      zValue: String(pick([1.645, 1.96, 2.576])),
      marginError: String(pick([0.02, 0.03, 0.04, 0.05])),
      observedCount: String(count),
      totalObservations: String(total),
    };
  }
  if (m === 'LEARNING_CURVE') {
    return {
      mode: 'LEARNING_CURVE',
      firstUnitTime: String(pick([60, 80, 100, 120, 150])),
      learningRatePct: String(pick([75, 80, 85, 90])),
      targetUnit: String(pick([4, 6, 8, 10, 12, 16])),
    };
  }
  const base = pick([1.1, 1.5, 2.2, 3.0]);
  const obs = Array.from({ length: 5 }, () => Number((base + (Math.random() - 0.5) * 0.24).toFixed(2)));
  return {
    mode: 'STANDARD_TIME',
    allowanceMethod: pick(['STANDARD', 'ALLOWANCE_FACTOR']),
    observations: obs,
    ratingPct: String(pick([90, 95, 100, 105, 110, 115])),
    allowancePct: String(pick([10, 12, 15, 18, 20])),
    zValue: '1.96',
    accuracyPct: '5',
  };
}

export function generateRandomBoshEnvProblem(mode = 'NOISE') {
  const m = String(mode || 'NOISE').toUpperCase();
  if (m === 'WBGT') {
    return {
      mode: 'WBGT',
      setting: pick(['INDOOR', 'OUTDOOR']),
      tnwC: String(pick([24, 25.5, 26.5, 27.5, 28.5])),
      tgC: String(pick([30, 32, 34, 36])),
      taC: String(pick([28, 30, 32, 33])),
      metabolicClass: pick(['LIGHT', 'MODERATE', 'HEAVY']),
    };
  }
  if (m === 'LUMEN') {
    return {
      mode: 'LUMEN',
      targetLux: String(pick([300, 500, 750])),
      areaM2: String(pick([80, 100, 120, 160, 200])),
      lampsPerLuminaire: String(pick([1, 2])),
      lumensPerLamp: String(pick([2800, 3200, 4000])),
      cu: String(pick([0.6, 0.65, 0.7])),
      mf: String(pick([0.75, 0.8, 0.85])),
      intensityCd: String(pick([800, 1200, 1600])),
      distanceM: String(pick([1.5, 2.0, 2.5])),
    };
  }
  if (m === 'VIBRATION') {
    const isWbv = Math.random() < 0.4;
    return {
      mode: 'VIBRATION',
      vibrationType: isWbv ? 'WBV' : 'HAV',
      rmsAccel: String(isWbv ? pick([0.45, 0.7, 1.0, 1.3]) : pick([2.4, 3.6, 4.8, 6.2])),
      exposureHours: String(pick([2, 3, 4, 6, 8])),
    };
  }
  if (m === 'SAFETY') {
    return {
      mode: 'SAFETY',
      disablingInjuries: String(randInt(1, 8)),
      lostWorkdays: String(randInt(12, 120)),
      totalManHours: String(pick([250000, 400000, 500000, 1000000])),
      recordableCases: String(randInt(4, 14)),
      dartCases: String(randInt(2, 9)),
      chemicals: [
        { name: 'Toluene', conc: String(pick([15, 25, 35])), tlv: '50' },
        { name: 'Acetone', conc: String(pick([80, 120, 180])), tlv: '250' },
      ],
    };
  }
  return {
    mode: 'NOISE',
    exchangeRateDb: String(pick([3, 5])),
    criterionDb: String(pick([85, 90])),
    intervals: [
      { label: 'Press Line', splDb: String(pick([90, 92, 95])), hours: String(pick([2, 3, 4])) },
      { label: 'Assembly', splDb: String(pick([85, 86, 88])), hours: '3' },
      { label: 'Packing', splDb: String(pick([78, 82, 84])), hours: '2' },
    ],
    splSources: '88, 88, 85',
    refSplDb: '96',
    refDistM: '1',
    targetDistM: String(pick([2, 4, 8])),
    nrrDb: String(pick([22, 25, 29])),
  };
}

export function generateRandomAnthropometryProblem() {
  return {
    mode: 'ANTHROPOMETRY',
    mean: String(pick([162, 168, 170, 175])),
    stdDev: String(pick([6.2, 6.8, 7.2, 7.8])),
    percentile: String(pick([5, 50, 95])),
    designType: pick(['CLEARANCE', 'REACH', 'ADJUSTABLE']),
    lowPct: '5',
    highPct: '95',
    unit: 'cm',
  };
}

export function generateRandomNasaTlxProblem() {
  return {
    mode: 'NASA_TLX',
    modeType: pick(['RAW', 'WEIGHTED']),
    ratings: {
      mental: String(randInt(40, 90)),
      physical: String(randInt(20, 75)),
      temporal: String(randInt(35, 85)),
      performance: String(randInt(20, 65)),
      effort: String(randInt(40, 90)),
      frustration: String(randInt(20, 80)),
    },
    weights: { mental: '4', physical: '1', temporal: '3', performance: '2', effort: '3', frustration: '2' },
  };
}

export function generateRandomManMachineProblem() {
  return {
    mode: 'MAN_MACHINE',
    loadUnloadMin: String(pick([1.0, 1.5, 2.0])),
    machineRunMin: String(pick([4.0, 5.0, 6.0, 8.0])),
    walkMin: String(pick([0.25, 0.5])),
    numMachines: '0',
    operatorRateHr: String(pick([10, 12, 15])),
    machineRateHr: String(pick([15, 18, 24])),
  };
}

export function generateRandomWestinghouseProblem() {
  return {
    mode: 'WESTINGHOUSE',
    observedTime: String(pick([1.15, 1.45, 1.80, 2.20])),
    skillCode: pick(['B1', 'B2', 'C1', 'C2', 'D', 'E1']),
    effortCode: pick(['B2', 'C1', 'C2', 'D', 'E1']),
    conditionCode: pick(['B', 'C', 'D', 'E']),
    consistencyCode: pick(['B', 'C', 'D', 'E']),
    allowancePct: String(pick([12, 15, 18])),
    allowanceMethod: pick(['STANDARD', 'ALLOWANCE_FACTOR']),
  };
}
