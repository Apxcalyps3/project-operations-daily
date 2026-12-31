/**
 * quizTopicsRegistry.js
 * Single source of truth for all 29 Quizzer topics (OPRE, OPMA, ERGO),
 * the 5 supported test types, solver route mappings, and visual config builders.
 */

export const QUIZ_TEST_TYPES = [
  {
    id: 'MULTIPLE_CHOICE',
    label: 'MULTIPLE CHOICE',
    shortLabel: 'MCQ',
    description: '4 options blending computational problems & conceptual theory MCQs',
  },
  {
    id: 'PROBLEM_SOLVING',
    label: 'PROBLEM SOLVING',
    shortLabel: 'SOLVING',
    description: 'Free-form numerical or fraction calculations across all solver modes',
  },
  {
    id: 'IDENTIFICATION',
    label: 'IDENTIFICATION',
    shortLabel: 'IDENT',
    description: 'Short-answer conceptual terms, laws, methods & formulas',
  },
  {
    id: 'TRUE_FALSE',
    label: 'TRUE / FALSE',
    shortLabel: 'T / F',
    description: 'Balanced conceptual theory & computed statement verification',
  },
  {
    id: 'MIXED',
    label: 'MIXED',
    shortLabel: 'MIXED',
    description: 'Balanced mix of computational & conceptual items across all 4 formats',
  },
];

export const QUIZ_CONTENT_FOCUSES = [
  {
    id: 'MIXED',
    label: 'MIXED',
    shortLabel: 'MIXED',
    description: 'Balanced blend of terminology, computations, and situational logic',
  },
  {
    id: 'TERMINOLOGY_ONLY',
    label: 'TERMINOLOGIES ONLY',
    shortLabel: 'TERMS',
    description: 'Definitions, laws, formulas, and conceptual theory only — no calculations',
  },
  {
    id: 'COMPUTATIONS_ONLY',
    label: 'COMPUTATIONS ONLY',
    shortLabel: 'COMPUTE',
    description: 'Numerical calculations and step-by-step solver problems only',
  },
  {
    id: 'SITUATIONAL_LOGIC',
    label: 'SITUATIONAL LOGIC',
    shortLabel: 'LOGIC',
    description: 'Applied scenarios, method selection, and conceptual reasoning',
  },
];

export const QUIZ_COURSES = [
  { id: 'OPRE', label: 'OPRE', fullLabel: 'Operations Research' },
  { id: 'OPMA', label: 'OPMA', fullLabel: 'Operations Management' },
  { id: 'ERGO', label: 'ERGO', fullLabel: 'Ergonomics & Motion Study' },
  { id: 'STAN', label: 'STAN', fullLabel: 'Statistical Analysis' },
];

export const QUIZ_TOPICS = [
  // ── OPRE (17) ──
  {
    id: 'LP',
    label: 'Linear Programming',
    shortLabel: 'LP',
    course: 'OPRE',
    solverRoute: '/solver/lp',
    visualModule: 'optimization-2d',
    supportsVisual: true,
  },
  {
    id: 'IP',
    label: 'Integer Programming',
    shortLabel: 'IP',
    course: 'OPRE',
    solverRoute: '/solver/ip',
    visualModule: 'optimization-2d',
    supportsVisual: true,
  },
  {
    id: 'SA',
    label: 'Sensitivity Analysis',
    shortLabel: 'SA',
    course: 'OPRE',
    solverRoute: '/solver/sensitivity',
    visualModule: 'optimization-2d',
    supportsVisual: true,
  },
  {
    id: 'TP',
    label: 'Transportation Problem',
    shortLabel: 'TP',
    course: 'OPRE',
    solverRoute: '/solver/special/transportation',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'AS',
    label: 'Assignment Problem',
    shortLabel: 'AS',
    course: 'OPRE',
    solverRoute: '/solver/special/assignment',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'SR',
    label: 'Shortest Route',
    shortLabel: 'SR',
    course: 'OPRE',
    solverRoute: '/solver/special/shortest-route',
    visualModule: 'network-flow',
    supportsVisual: true,
  },
  {
    id: 'NF',
    label: 'Network Flow',
    shortLabel: 'NF',
    course: 'OPRE',
    solverRoute: '/solver/special/network-flow',
    visualModule: 'network-flow',
    supportsVisual: true,
  },
  {
    id: 'PS',
    label: 'Project Scheduling (PERT/CPM)',
    shortLabel: 'PERT/CPM',
    course: 'OPRE',
    solverRoute: '/solver/special/project-scheduling',
    visualModule: 'pert-cpm',
    supportsVisual: true,
  },

  // ── OPRE (Stochastic & Decision) ──
  {
    id: 'DP',
    label: 'Dynamic Programming',
    shortLabel: 'DP',
    course: 'OPRE',
    solverRoute: '/solver/or-2/dynamic-programming',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'QT',
    label: 'Queueing Theory',
    shortLabel: 'QT',
    course: 'OPRE',
    solverRoute: '/solver/or-2/queueing',
    visualModule: 'queueing-sim',
    supportsVisual: true,
  },
  {
    id: 'MC',
    label: 'Markov Chains',
    shortLabel: 'MC',
    course: 'OPRE',
    solverRoute: '/solver/or-2/markov-chains',
    visualModule: 'markov-chain',
    supportsVisual: true,
  },
  {
    id: 'IC',
    label: 'Inventory Control',
    shortLabel: 'IC',
    course: 'OPRE',
    solverRoute: '/solver/or-2/inventory',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'DA',
    label: 'Decision Analysis',
    shortLabel: 'DA',
    course: 'OPRE',
    solverRoute: '/solver/or-2/decision-theory',
    visualModule: 'decision-tree',
    supportsVisual: true,
  },
  {
    id: 'GT',
    label: 'Game Theory',
    shortLabel: 'GT',
    course: 'OPRE',
    solverRoute: '/solver/or-2/game-theory',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'GP',
    label: 'Goal Programming',
    shortLabel: 'GP',
    course: 'OPRE',
    solverRoute: '/solver/or-2/goal-programming',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'NLP',
    label: 'Nonlinear Programming',
    shortLabel: 'NLP',
    course: 'OPRE',
    solverRoute: '/solver/or-2/nonlinear-programming',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'AHP',
    label: 'Analytic Hierarchy Process',
    shortLabel: 'AHP',
    course: 'OPRE',
    solverRoute: '/solver/ahp',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'STAND', label: 'Descriptive Statistics & CIs', shortLabel: 'STAND', course: 'STAN', solverRoute: '/solver/or-2/statistical-analysis/descriptive', visualModule: null, supportsVisual: false,
  },
  { id: 'STANDIST', label: 'Probability Distributions', shortLabel: 'STAN-DIST', course: 'STAN', solverRoute: '/solver/or-2/statistical-analysis/distributions', visualModule: null, supportsVisual: false },
  { id: 'STANH', label: 'Hypothesis Testing', shortLabel: 'STAN-H', course: 'STAN', solverRoute: '/solver/or-2/statistical-analysis/hypothesis', visualModule: null, supportsVisual: false },
  { id: 'STANR', label: 'Correlation & Regression', shortLabel: 'STAN-R', course: 'STAN', solverRoute: '/solver/or-2/statistical-analysis/regression', visualModule: null, supportsVisual: false },
  { id: 'STANNP', label: 'Nonparametric Tests', shortLabel: 'STAN-NP', course: 'STAN', solverRoute: '/solver/or-2/statistical-analysis/nonparametric', visualModule: null, supportsVisual: false },
  { id: 'STANFIT', label: 'Distribution Fitting', shortLabel: 'STAN-FIT', course: 'STAN', solverRoute: '/solver/or-2/statistical-analysis/fitting', visualModule: null, supportsVisual: false },
  // ── OPMA (7) ──
  {
    id: 'ST',
    label: 'Scheduling Theory',
    shortLabel: 'ST',
    course: 'OPMA',
    solverRoute: '/solver/om/scheduling-theory',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'FL',
    label: 'Facility Location',
    shortLabel: 'FL',
    course: 'OPMA',
    solverRoute: '/solver/om/facility-location',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'LY',
    label: 'Facility Layout & Line Balancing',
    shortLabel: 'LY',
    course: 'OPMA',
    solverRoute: '/solver/om/facility-layout',
    visualModule: 'facility-layout',
    supportsVisual: true,
  },
  {
    id: 'FC',
    label: 'Forecasting & Aggregate Planning',
    shortLabel: 'FC',
    course: 'OPMA',
    solverRoute: '/solver/om/forecasting',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'CB',
    label: 'Cost-Benefit Analysis',
    shortLabel: 'CB',
    course: 'OPMA',
    solverRoute: '/solver/om/cost-benefit',
    visualModule: null,
    supportsVisual: false,
  },
  {
    id: 'LQ',
    label: 'Lean, TPM & Quality',
    shortLabel: 'LQ',
    course: 'OPMA',
    solverRoute: '/solver/om/lean-quality',
    visualModule: 'tpm-oee',
    supportsVisual: true,
  },
  {
    id: 'SS',
    label: 'Six Sigma',
    shortLabel: 'SS',
    course: 'OPMA',
    solverRoute: '/solver/om/six-sigma',
    visualModule: null,
    supportsVisual: false,
  },

  // ── ERGO (5) ──
  {
    id: 'PE',
    label: 'Physical Ergonomics (NIOSH, CLI, L5/S1, RULA & Anthro)',
    shortLabel: 'PE',
    course: 'ERGO',
    solverRoute: '/solver/ergo/physical',
    visualModule: 'niosh-lifting',
    supportsVisual: true,
  },
  {
    id: 'CE',
    label: 'Cognitive Ergonomics (Fitts, Hick, SDT, TLX & THERP)',
    shortLabel: 'CE',
    course: 'ERGO',
    solverRoute: '/solver/ergo/cognitive',
    visualModule: 'cognitive-curve',
    supportsVisual: true,
  },
  {
    id: 'MS',
    label: 'Motion Study (MTM-1, 2-Hand & Worker–Machine)',
    shortLabel: 'MS',
    course: 'ERGO',
    solverRoute: '/solver/ergo/motion-study',
    visualModule: 'work-study-chart',
    supportsVisual: true,
  },
  {
    id: 'TS',
    label: 'Time Study, Westinghouse & Learning Curve',
    shortLabel: 'TS',
    course: 'ERGO',
    solverRoute: '/solver/ergo/time-study',
    visualModule: 'work-study-chart',
    supportsVisual: true,
  },
  {
    id: 'BE',
    label: 'Environmental Ergonomics & BOSH / ISO',
    shortLabel: 'BE',
    course: 'ERGO',
    solverRoute: '/solver/ergo/bosh-env',
    visualModule: 'bosh-env',
    supportsVisual: true,
  },
];

export const QUIZ_TOPIC_MAP = Object.fromEntries(QUIZ_TOPICS.map((t) => [t.id, t]));

export function getTopicsByCourse(courseId) {
  return QUIZ_TOPICS.filter((t) => t.course === courseId);
}

/**
 * Builds a compatible visual navigation payload matching DiagramCanvas.jsx's
 * location.state.visualRecord contract, or returns null when no visual applies.
 */
export function buildVisualPayload(topicId, model, itemId = 'quiz') {
  if (!model || typeof model !== 'object') return null;

  const makePayload = (moduleId, config) => ({
    route: `/visuals/${moduleId}`,
    moduleId,
    state: {
      visualRecord: {
        id: `quiz-${itemId}-${Date.now()}`,
        moduleId,
        config,
      },
    },
  });

  if (topicId === 'LP' || topicId === 'IP' || topicId === 'SA') {
    const obj = model.objective || [];
    const numVars = Number(model.numVars || obj.length || 0);
    if (numVars !== 2 || obj.length < 2) return null;
    const constraints = (model.constraints || []).map((c, idx) => ({
      id: `c_${idx + 1}`,
      a1: Number(c.coefficients?.[0] ?? 0),
      a2: Number(c.coefficients?.[1] ?? 0),
      rel: c.relation || '<=',
      rhs: Number(c.rhs ?? 0),
    }));
    return makePayload('optimization-2d', {
      mode: topicId === 'IP' ? 'IP' : 'LP',
      isMax: Boolean(model.isMax),
      c1: Number(obj[0] ?? 0),
      c2: Number(obj[1] ?? 0),
      constraints,
    });
  }

  if (topicId === 'SR' || topicId === 'NF') {
    if (!Array.isArray(model.edges) || model.edges.length === 0) return null;
    const isFlow = topicId === 'NF';
    const edges = model.edges.map((e) => ({
      from: String(e.from),
      to: String(e.to),
      weight: Number(isFlow ? e.capacity ?? e.weight ?? 1 : e.cost ?? e.weight ?? e.distance ?? 1),
      capacity: Number(e.capacity ?? e.weight ?? 1),
    }));
    return makePayload('network-flow', {
      mode: isFlow ? 'MAX_FLOW' : 'SHORTEST_ROUTE',
      sourceNode: String(model.sourceNode || model.startNode || edges[0].from),
      sinkNode: String(model.sinkNode || model.targetNode || edges[edges.length - 1].to),
      edges,
    });
  }

  if (topicId === 'PS') {
    if (!Array.isArray(model.tasks) || model.tasks.length === 0) return null;
    const tasks = model.tasks.map((t, idx) => {
      const hasPert =
        t.optTime !== undefined &&
        t.likelyTime !== undefined &&
        t.pessTime !== undefined;
      const duration = hasPert
        ? Number(((Number(t.optTime) + 4 * Number(t.likelyTime) + Number(t.pessTime)) / 6).toFixed(2))
        : Number(t.duration ?? t.normalTime ?? t.expected ?? 1);
      const rawPred = t.predecessors ?? t.predecessor ?? '';
      const predecessors = Array.isArray(rawPred)
        ? rawPred.map((s) => String(s).trim()).filter((s) => s && s !== '-')
        : String(rawPred)
            .split(',')
            .map((s) => s.trim())
            .filter((s) => s && s !== '-');
      return {
        id: String(t.task || t.id || t.activity || t.name || idx + 1),
        duration: Number.isFinite(duration) && duration > 0 ? duration : 1,
        predecessors,
      };
    });
    return makePayload('pert-cpm', { tasks });
  }

  if (topicId === 'QT') {
    if (model.arrivalRate === undefined || model.serviceRate === undefined) return null;
    return makePayload('queueing-sim', {
      modelKey: model.model || 'M/M/1',
      lambda: Number(model.arrivalRate),
      mu: Number(model.serviceRate),
      servers: Number(model.servers || 1),
      capacity: Number(model.capacity || 6),
    });
  }

  if (topicId === 'MC') {
    if (!Array.isArray(model.matrix) || !Array.isArray(model.states)) return null;
    const parseFrac = (v) => {
      const s = String(v ?? '').trim();
      const m = s.match(/^([+-]?\d*\.?\d+)\/([+-]?\d*\.?\d+)$/);
      if (m) return Number(m[2]) !== 0 ? Number(m[1]) / Number(m[2]) : 0;
      const n = Number(s);
      return Number.isFinite(n) ? n : 0;
    };
    const matrix = model.matrix.map((row) => row.map(parseFrac));
    const rawInit = model.initialDistribution || model.initialVector;
    const initDist = Array.isArray(rawInit)
      ? rawInit.map(parseFrac)
      : model.states.map((_, i) => (i === 0 ? 1 : 0));
    return makePayload('markov-chain', {
      mode: model.method === 'N_STEP' ? 'N_STEP' : 'STEADY_STATE',
      states: model.states.map(String),
      matrix,
      initDist,
      nSteps: Number(model.steps || 2),
    });
  }

  if (topicId === 'DA') {
    const stateList = model.states || model.stateLabels;
    const altList = model.alternatives || model.altLabels;
    if (!Array.isArray(model.payoffMatrix) || !Array.isArray(stateList)) return null;
    const nStates = stateList.length;
    const probs = Array.isArray(model.probabilities)
      ? model.probabilities.map((p) => Number(p) || 0)
      : Array.from({ length: nStates }, () => Number((1 / Math.max(1, nStates)).toFixed(3)));
    const states = stateList.map((name, i) => ({
      name: String(name),
      prob: probs[i] ?? 0,
    }));
    const alternatives = (Array.isArray(altList) ? altList : []).map((name, i) => ({
      name: String(name),
      payoffs: (model.payoffMatrix[i] || []).map((v) => Number(v) || 0),
    }));
    return makePayload('decision-tree', {
      mode: 'EMV',
      alpha: Number(model.alpha ?? model.hurwiczAlpha ?? 0.5),
      states,
      alternatives,
    });
  }

  if (topicId === 'LY') {
    if (!Array.isArray(model.flowMatrix) || !Array.isArray(model.departments)) return null;
    return makePayload('facility-layout', {
      rows: Number(model.rows || 2),
      cols: Number(model.cols || Math.ceil(model.departments.length / 2)),
      departments: model.departments.map(String),
      flowMatrix: model.flowMatrix.map((row) => row.map((v) => Number(v) || 0)),
      assignment: Array.isArray(model.initialLayout)
        ? model.initialLayout.map((v) => Number(v))
        : model.departments.map((_, i) => i),
    });
  }

  if (topicId === 'LQ' && String(model.mode || '').toUpperCase() === 'OEE_TEEP') {
    const cal = Number(model.calendarTime ?? model.totalCalendarTime ?? 480);
    const planned =
      model.plannedProductionTime !== undefined
        ? Number(model.plannedProductionTime)
        : Math.max(1, cal - Number(model.plannedDowntime ?? 0));
    const downtime =
      model.downtime !== undefined
        ? Number(model.downtime)
        : Number(model.unplannedBreakdowns ?? 0) + Number(model.setupChangeover ?? 0);
    const totalCount = Number(model.totalCount ?? model.totalUnitsProduced ?? 700);
    const goodCount =
      model.goodCount !== undefined
        ? Number(model.goodCount)
        : Math.max(
            0,
            totalCount - Number(model.defectReworkUnits ?? 0) - Number(model.startupRejectUnits ?? 0)
          );
    return makePayload('tpm-oee', {
      mode: 'OEE_WATERFALL',
      problem: 'Quizzer OEE/TEEP Snapshot',
      oee: {
        totalCalendarTime: cal,
        plannedProductionTime: planned,
        downtime,
        idealCycleTime: Number(model.idealCycleTime ?? 0.5),
        totalCount,
        goodCount,
      },
    });
  }

  if (topicId === 'PE') {
    const mode = String(model.mode || 'NIOSH').toUpperCase();
    if (mode === 'ANTHROPOMETRY') return makePayload('nasa-tlx', { ...model, mode: 'ANTHROPOMETRY' });
    if (mode === 'NIOSH') return makePayload('niosh-lifting', { ...model });
  }

  if (topicId === 'CE') {
    const mode = String(model.mode || 'FITTS').toUpperCase();
    if (mode === 'NASA_TLX') return makePayload('nasa-tlx', { ...model, mode: 'NASA_TLX' });
    if (mode !== 'SDT' && mode !== 'THERP' && mode !== 'PSYCHOPHYSICS') {
      return makePayload('cognitive-curve', { ...model });
    }
  }

  if (topicId === 'MS' && String(model.mode || '').toUpperCase() === 'TWO_HAND') {
    return makePayload('work-study-chart', { mode: 'TWO_HAND', elements: model.elements || [] });
  }

  if (topicId === 'TS' && String(model.mode || '').toUpperCase() === 'LEARNING_CURVE') {
    return makePayload('work-study-chart', { ...model, mode: 'LEARNING_CURVE' });
  }

  if (topicId === 'BE') {
    const mode = String(model.mode || 'NOISE').toUpperCase();
    if (mode === 'NOISE' || mode === 'WBGT') return makePayload('bosh-env', { ...model, mode });
  }

  return null;
}
