/**
 * motionStudyEngine.js
 * Motion Study solvers:
 * 1. Predetermined Motion Time Systems (MTM-1 & MOST TMU conversion, Standard Time & Output Rate)
 * 2. Two-Handed (Left/Right Hand) Balance Efficiency
 */

export const TMU_TO_SECONDS = 0.036;
export const TMU_TO_MINUTES = 0.0006;

function r4(v) {
  return Number(Number(v).toFixed(4));
}

export function solvePMTS({
  system = 'MTM1',
  allowancePct = 15,
  elements = [
    { code: 'R14B', description: 'Reach to part (14 in)', tmu: 14.4 },
    { code: 'G1A', description: 'Grasp part', tmu: 2.0 },
    { code: 'M14B', description: 'Move to fixture', tmu: 14.6 },
    { code: 'P1SE', description: 'Position part', tmu: 5.6 },
    { code: 'RL1', description: 'Release load', tmu: 2.0 },
  ],
} = {}) {
  const sys = String(system || 'MTM1').toUpperCase() === 'MOST' ? 'MOST' : 'MTM1';
  const list = Array.isArray(elements) ? elements : [];
  if (list.length === 0) {
    return { error: 'Add at least one motion element.' };
  }

  const normalized = list.map((el, idx) => {
    const rawVal = Number(el.tmu ?? el.indexSum ?? 0);
    const tmu = sys === 'MOST' ? rawVal * 10 : rawVal;
    return {
      idx: idx + 1,
      code: String(el.code || `E${idx + 1}`),
      description: String(el.description || `Motion ${idx + 1}`),
      rawValue: rawVal,
      tmu: Number.isFinite(tmu) ? Math.max(0, tmu) : 0,
    };
  });

  const totalTmu = normalized.reduce((acc, e) => acc + e.tmu, 0);
  const normalSeconds = totalTmu * TMU_TO_SECONDS;
  const normalMinutes = totalTmu * TMU_TO_MINUTES;
  const allow = Math.max(0, Number(allowancePct) || 0) / 100;
  const stdSeconds = normalSeconds * (1 + allow);
  const stdMinutes = normalMinutes * (1 + allow);
  const outputPerHour = stdSeconds > 0 ? 3600 / stdSeconds : 0;

  const stepStrings = [
    `System: ${sys === 'MOST' ? 'MOST (1 index unit = 10 TMU)' : 'MTM-1 (1 TMU = 0.036 s = 0.0006 min)'}.`,
    `Sum of motion elements (${normalized.length} items): Total TMU = ${r4(totalTmu)} TMU.`,
    `Normal Time: ${r4(totalTmu)} × 0.036 s = ${r4(normalSeconds)} s (${r4(normalMinutes)} min).`,
    `Standard Time (with ${allowancePct}% allowance): ${r4(normalSeconds)} × (1 + ${r4(allow)}) = ${r4(stdSeconds)} s (${r4(stdMinutes)} min).`,
    `Standard Output Rate: 3600 / ${r4(stdSeconds)} = ${r4(outputPerHour)} units/hr.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: `STEP 0: GIVEN ${sys === 'MOST' ? 'MOST' : 'MTM-1'} MOTION ELEMENTS`,
      description: sys === 'MOST' ? '1 MOST index unit = 10 TMU; 1 TMU = 0.036 s.' : '1 TMU = 0.036 s = 0.0006 min.',
      elements: normalized,
      allowancePct: Number(allowancePct) || 0,
      system: sys,
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: TMU CONVERSION & ALLOWANCE',
      description: 'Sum element TMUs, convert to normal time, apply PFD allowance, and calculate hourly rate.',
      rows: [
        { code: 'ΣTMU', label: 'Total TMU', formula: `${normalized.length} motion elements`, value: `${r4(totalTmu)} TMU` },
        { code: 'NT', label: 'Normal Time', formula: `${r4(totalTmu)} × 0.036 s`, value: `${r4(normalSeconds)} s (${r4(normalMinutes)} min)` },
        { code: 'A', label: 'Allowance Factor', formula: `1 + ${r4(allow)}`, value: `${allowancePct}%` },
        { code: 'ST', label: 'Standard Time', formula: `${r4(normalSeconds)} × (1 + ${r4(allow)})`, value: `${r4(stdSeconds)} s (${r4(stdMinutes)} min)` },
        { code: 'Rate', label: 'Output Rate', formula: `3600 / ${r4(stdSeconds)}`, value: `${r4(outputPerHour)} units/hr` },
      ],
      equations: [
        `NT = ${r4(totalTmu)} TMU × 0.036 s/TMU = ${r4(normalSeconds)} s`,
        `ST = ${r4(normalSeconds)} × (1 + ${r4(allow)}) = ${r4(stdSeconds)} s`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: STANDARD TIME & OUTPUT RATE',
      description: `Standard cycle time is ${r4(stdSeconds)} s (${r4(stdMinutes)} min), yielding ${r4(outputPerHour)} units/hr.`,
      metrics: [
        { label: 'Standard Time (s)', value: `${r4(stdSeconds)} s`, primary: true },
        { label: 'Total TMU', value: `${r4(totalTmu)} TMU` },
        { label: 'Normal Time', value: `${r4(normalSeconds)} s` },
        { label: 'Output Rate', value: `${r4(outputPerHour)} u/hr` },
      ],
    },
  ];

  return {
    mode: 'PMTS',
    system: sys,
    allowancePct: Number(allowancePct) || 0,
    elements: normalized,
    totalTmu: r4(totalTmu),
    normalSeconds: r4(normalSeconds),
    normalMinutes: r4(normalMinutes),
    stdSeconds: r4(stdSeconds),
    stdMinutes: r4(stdMinutes),
    outputPerHour: r4(outputPerHour),
    steps,
    stepStrings,
  };
}

export function solveTwoHandBalance({
  elements = [
    { id: '1', leftDesc: 'Reach & grasp housing', leftTime: 1.8, leftType: 'WORK', rightDesc: 'Wait', rightTime: 1.8, rightType: 'IDLE' },
    { id: '2', leftDesc: 'Hold housing', leftTime: 2.2, leftType: 'IDLE', rightDesc: 'Insert bolt', rightTime: 2.2, rightType: 'WORK' },
    { id: '3', leftDesc: 'Move assembly', leftTime: 1.5, leftType: 'WORK', rightDesc: 'Move to bin', rightTime: 1.5, rightType: 'WORK' },
    { id: '4', leftDesc: 'Release', leftTime: 0.5, leftType: 'WORK', rightDesc: 'Grasp next bolt', rightTime: 0.5, rightType: 'WORK' },
  ],
} = {}) {
  const list = Array.isArray(elements) ? elements : [];
  if (list.length === 0) {
    return { error: 'Add at least one two-handed operation step.' };
  }

  let leftActive = 0;
  let leftIdle = 0;
  let rightActive = 0;
  let rightIdle = 0;
  let cycleTime = 0;

  const normalized = list.map((el, idx) => {
    const lt = Math.max(0, Number(el.leftTime ?? 0) || 0);
    const rt = Math.max(0, Number(el.rightTime ?? 0) || 0);
    const lType = String(el.leftType || 'WORK').toUpperCase() === 'IDLE' ? 'IDLE' : 'WORK';
    const rType = String(el.rightType || 'WORK').toUpperCase() === 'IDLE' ? 'IDLE' : 'WORK';
    const stepDur = Math.max(lt, rt);

    cycleTime += stepDur;
    if (lType === 'WORK') leftActive += lt;
    else leftIdle += lt;
    if (rType === 'WORK') rightActive += rt;
    else rightIdle += rt;

    return {
      idx: idx + 1,
      leftDesc: String(el.leftDesc || `L${idx + 1}`),
      leftTime: lt,
      leftType: lType,
      rightDesc: String(el.rightDesc || `R${idx + 1}`),
      rightTime: rt,
      rightType: rType,
      stepDur,
    };
  });

  if (cycleTime <= 0) {
    return { error: 'Total cycle time must be greater than zero.' };
  }

  const leftUtilPct = (leftActive / cycleTime) * 100;
  const rightUtilPct = (rightActive / cycleTime) * 100;
  const balanceEfficiencyPct = ((leftActive + rightActive) / (2 * cycleTime)) * 100;
  const balanceDelayPct = 100 - balanceEfficiencyPct;

  const stepStrings = [
    `Total Cycle Time (sum of controlling hand durations): ${r4(cycleTime)} s.`,
    `Left Hand: Active = ${r4(leftActive)} s (${r4(leftUtilPct)}%), Idle/Hold = ${r4(leftIdle)} s.`,
    `Right Hand: Active = ${r4(rightActive)} s (${r4(rightUtilPct)}%), Idle/Hold = ${r4(rightIdle)} s.`,
    `Two-Hand Balance Efficiency = (${r4(leftActive)} + ${r4(rightActive)}) / (2 × ${r4(cycleTime)}) × 100% = ${r4(balanceEfficiencyPct)}%.`,
    `Balance Delay = 100% − ${r4(balanceEfficiencyPct)}% = ${r4(balanceDelayPct)}%.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: TWO-HANDED OPERATION CHART',
      description: 'Simultaneous Left and Right hand activities across each cycle step.',
      elements: normalized,
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: UTILIZATION & BALANCE CALCULATION',
      description: 'Compute active vs. idle/hold time for each hand against total controlling cycle time.',
      rows: [
        { code: 'CT', label: 'Controlling Cycle Time', formula: `Σ max(Lᵢ, Rᵢ)`, value: `${r4(cycleTime)} s` },
        { code: 'L', label: 'Left Hand Active / Idle', formula: `${r4(leftUtilPct)}% utilization`, value: `${r4(leftActive)} s / ${r4(leftIdle)} s` },
        { code: 'R', label: 'Right Hand Active / Idle', formula: `${r4(rightUtilPct)}% utilization`, value: `${r4(rightActive)} s / ${r4(rightIdle)} s` },
        { code: 'Eff', label: 'Balance Efficiency', formula: `(${r4(leftActive)} + ${r4(rightActive)}) / (2 × ${r4(cycleTime)}) × 100%`, value: `${r4(balanceEfficiencyPct)}%` },
        { code: 'Delay', label: 'Balance Delay', formula: `100% − ${r4(balanceEfficiencyPct)}%`, value: `${r4(balanceDelayPct)}%` },
      ],
      equations: [
        `Efficiency = (${r4(leftActive)} + ${r4(rightActive)}) / (2 × ${r4(cycleTime)}) × 100% = ${r4(balanceEfficiencyPct)}%`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: TWO-HAND BALANCE EFFICIENCY',
      description: `Two-hand balance efficiency is ${r4(balanceEfficiencyPct)}% with ${r4(balanceDelayPct)}% balance delay.`,
      metrics: [
        { label: 'Balance Efficiency', value: `${r4(balanceEfficiencyPct)}%`, primary: true },
        { label: 'Balance Delay', value: `${r4(balanceDelayPct)}%` },
        { label: 'Cycle Time', value: `${r4(cycleTime)} s` },
        { label: 'L / R Utilization', value: `${r4(leftUtilPct)}% / ${r4(rightUtilPct)}%` },
      ],
    },
  ];

  return {
    mode: 'TWO_HAND',
    elements: normalized,
    cycleTime: r4(cycleTime),
    leftActive: r4(leftActive),
    leftIdle: r4(leftIdle),
    rightActive: r4(rightActive),
    rightIdle: r4(rightIdle),
    leftUtilPct: r4(leftUtilPct),
    rightUtilPct: r4(rightUtilPct),
    balanceEfficiencyPct: r4(balanceEfficiencyPct),
    balanceDelayPct: r4(balanceDelayPct),
    steps,
    stepStrings,
  };
}

/* ============================================================
   3. Worker–Machine (Man–Machine) Chart & Optimal Machine Assignment
   ============================================================ */
export function solveManMachine({
  loadUnloadMin = 1.5,
  machineRunMin = 5.0,
  walkMin = 0.5,
  numMachines = 0,
  operatorRateHr = 12,
  machineRateHr = 18,
} = {}) {
  const L = Math.max(0.01, Number(loadUnloadMin) || 0);
  const M = Math.max(0.01, Number(machineRunMin) || 0);
  const W = Math.max(0, Number(walkMin) || 0);
  const cOp = Math.max(0, Number(operatorRateHr) || 0);
  const cMach = Math.max(0, Number(machineRateHr) || 0);

  const nRatio = (L + M) / (L + W);
  const nLow = Math.max(1, Math.floor(nRatio));
  const nHigh = Math.max(1, Math.ceil(nRatio));

  const evalCount = (n) => {
    const opWork = n * (L + W);
    const machCycle = L + M;
    const cycleTime = Math.max(opWork, machCycle);
    const opIdle = cycleTime - opWork;
    const machIdle = cycleTime - machCycle;
    const opUtilPct = (opWork / cycleTime) * 100;
    const machUtilPct = (machCycle / cycleTime) * 100;
    const unitsPerHr = (60 * n) / cycleTime;
    const hourlyCost = cOp + n * cMach;
    const costPerUnit = unitsPerHr > 0 ? hourlyCost / unitsPerHr : 0;
    return {
      n,
      cycleTime: r4(cycleTime),
      opIdle: r4(opIdle),
      machIdle: r4(machIdle),
      opUtilPct: r4(opUtilPct),
      machUtilPct: r4(machUtilPct),
      unitsPerHr: r4(unitsPerHr),
      costPerUnit: r4(costPerUnit),
    };
  };

  const candLow = evalCount(nLow);
  const candHigh = nHigh !== nLow ? evalCount(nHigh) : candLow;
  const best = candHigh.costPerUnit < candLow.costPerUnit ? candHigh : candLow;
  const active = Number(numMachines) >= 1 ? evalCount(Math.round(Number(numMachines))) : best;

  const stepStrings = [
    `Theoretical machine ratio: N* = (L + M) / (L + W) = (${L} + ${M}) / (${L} + ${W}) = ${r4(nRatio)} machines.`,
    `Compare integer assignments: N = ${candLow.n} ($${candLow.costPerUnit}/unit) vs. N = ${candHigh.n} ($${candHigh.costPerUnit}/unit).`,
    `Optimal assignment: N* = ${best.n} machines → $${best.costPerUnit}/unit (${best.unitsPerHr} units/hr).`,
    `Selected N = ${active.n}: Cycle = ${active.cycleTime} min, Operator Util = ${active.opUtilPct}%, Machine Util = ${active.machUtilPct}%.`,
  ];

  const steps = [
    {
      stepIndex: 0,
      type: 'GIVEN',
      title: 'STEP 0: WORKER–MACHINE PARAMETERS',
      description: 'Synchronous independent servicing cycle times and hourly cost rates.',
      rows: [
        { param: 'Load / Unload Time (L)', value: `${L} min` },
        { param: 'Machine Run Time (M)', value: `${M} min` },
        { param: 'Walk Time Between Machines (W)', value: `${W} min` },
        { param: 'Operator / Machine Rate', value: `${cOp} / ${cMach} per hr` },
      ],
    },
    {
      stepIndex: 1,
      type: 'COMPUTATION',
      title: 'STEP 1: OPTIMAL MACHINE ASSIGNMENT (N*)',
      description: `Theoretical ratio N* = ${r4(nRatio)}. Compare floor and ceiling integers on unit cost.`,
      tableHeaders: ['N', 'CYCLE (min)', 'OP IDLE', 'MACH IDLE', 'OP UTIL %', 'MACH UTIL %', 'UNITS/HR', 'COST/UNIT'],
      tableRows: (candHigh.n !== candLow.n ? [candLow, candHigh] : [candLow]).map((c) => [
        c.n, c.cycleTime, c.opIdle, c.machIdle, `${c.opUtilPct}%`, `${c.machUtilPct}%`, c.unitsPerHr, c.costPerUnit,
      ]),
      equations: [
        `N* = (L + M) / (L + W) = ${r4(nRatio)} → best integer N = ${best.n}`,
      ],
    },
    {
      stepIndex: 2,
      type: 'FINAL_ANSWER',
      title: 'FINAL ANSWER: OPTIMAL WORKER–MACHINE ASSIGNMENT',
      description: `Optimal assignment is ${best.n} machines per operator at ${best.costPerUnit} cost/unit.`,
      metrics: [
        { label: 'Optimal N*', value: `${best.n} machines`, primary: true },
        { label: 'Min Cost / Unit', value: `${best.costPerUnit}` },
        { label: 'Operator Util', value: `${active.opUtilPct}%` },
        { label: 'Machine Util', value: `${active.machUtilPct}%` },
      ],
    },
  ];

  return {
    mode: 'MAN_MACHINE',
    nRatio: r4(nRatio),
    optimalN: best.n,
    minCostPerUnit: best.costPerUnit,
    selectedN: active.n,
    cycleTime: active.cycleTime,
    opUtilPct: active.opUtilPct,
    machUtilPct: active.machUtilPct,
    unitsPerHr: active.unitsPerHr,
    candidates: candHigh.n !== candLow.n ? [candLow, candHigh] : [candLow],
    steps,
    stepStrings,
  };
}
