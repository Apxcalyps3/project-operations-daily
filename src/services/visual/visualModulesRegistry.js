/**
 * visualModulesRegistry.js
 * Single source of truth for all 25 Visuals modules, mode-aware course resolution
 * (OR I, OR II, OM, ERGO), and concise auto-description generation for Visuals History.
 */

export const VALID_VISUAL_MODULES = new Set([
  'optimization-2d',
  'optimization-3d',
  'pert-cpm',
  'network-flow',
  'decision-tree',
  'markov-chain',
  'queueing-sim',
  'fishbone',
  'why-why',
  'rel-chart',
  'facility-layout',
  'vsm',
  'spc-chart',
  'pareto-chart',
  'qc-stats-plot',
  'affinity-relations',
  'tree-pdpc',
  'matrix-prioritization',
  'sipoc-ctq',
  'tpm-oee',
  'niosh-lifting',
  'cognitive-curve',
  'work-study-chart',
  'nasa-tlx',
  'bosh-env',
  'statistical-analysis',
]);

export const VALID_VISUAL_COURSES = new Set(['OPRE', 'OPMA', 'ERGO', 'STAN', 'OR1', 'OR2', 'OM']);

export const VALID_VISUAL_SOURCES = new Set([
  'SAVE',
  'EXPORT_SVG',
  'EXPORT_PNG',
  'EXPORT_JSON',
]);

export const VISUAL_MODULE_META = {
  'optimization-2d': {
    slug: 'optimization-2d',
    title: '2D OPTIMIZATION GRAPH',
    shortLabel: '2D OPTIMIZATION',
    hubCategory: 'OR',
  },
  'optimization-3d': {
    slug: 'optimization-3d',
    title: '3D OPTIMIZATION GRAPH',
    shortLabel: '3D OPTIMIZATION',
    hubCategory: 'OR',
  },
  'pert-cpm': {
    slug: 'pert-cpm',
    title: 'PERT / CPM FLOWCHART',
    shortLabel: 'PERT / CPM',
    hubCategory: 'OR',
  },
  'network-flow': {
    slug: 'network-flow',
    title: 'NETWORK FLOW DIAGRAM',
    shortLabel: 'NETWORK FLOW',
    hubCategory: 'OR',
  },
  'decision-tree': {
    slug: 'decision-tree',
    title: 'DECISION TREE',
    shortLabel: 'DECISION TREE',
    hubCategory: 'STOCHASTIC',
  },
  'markov-chain': {
    slug: 'markov-chain',
    title: 'MARKOV CHAIN DIAGRAM',
    shortLabel: 'MARKOV CHAIN',
    hubCategory: 'STOCHASTIC',
  },
  'queueing-sim': {
    slug: 'queueing-sim',
    title: 'QUEUEING SIMULATION',
    shortLabel: 'QUEUEING SIM',
    hubCategory: 'STOCHASTIC',
  },
  'fishbone': {
    slug: 'fishbone',
    title: 'FISHBONE DIAGRAM',
    shortLabel: 'FISHBONE',
    hubCategory: 'OM & IE',
  },
  'why-why': {
    slug: 'why-why',
    title: 'WHY–WHY DIAGRAM',
    shortLabel: 'WHY–WHY',
    hubCategory: 'OM & IE',
  },
  'rel-chart': {
    slug: 'rel-chart',
    title: 'ACTIVITY REL CHART',
    shortLabel: 'REL CHART',
    hubCategory: 'OM & IE',
  },
  'facility-layout': {
    slug: 'facility-layout',
    title: 'FACILITY BLOCK DIAGRAM',
    shortLabel: 'FACILITY LAYOUT',
    hubCategory: 'OM & IE',
  },
  'vsm': {
    slug: 'vsm',
    title: 'VALUE STREAM MAPPING',
    shortLabel: 'VSM',
    hubCategory: 'OM & IE',
  },
  'spc-chart': {
    slug: 'spc-chart',
    title: 'SPC CONTROL CHARTS',
    shortLabel: 'SPC CHARTS',
    hubCategory: 'OM & IE',
  },
  'pareto-chart': {
    slug: 'pareto-chart',
    title: 'PARETO & CHECK SHEET',
    shortLabel: 'PARETO',
    hubCategory: 'OM & IE',
  },
  'qc-stats-plot': {
    slug: 'qc-stats-plot',
    title: 'HISTOGRAM & SCATTER PLOT',
    shortLabel: 'HIST & SCATTER',
    hubCategory: 'OM & IE',
  },
  'affinity-relations': {
    slug: 'affinity-relations',
    title: 'AFFINITY & RELATIONS',
    shortLabel: 'AFFINITY / REL',
    hubCategory: 'OM & IE',
  },
  'tree-pdpc': {
    slug: 'tree-pdpc',
    title: 'TREE & PDPC DIAGRAM',
    shortLabel: 'TREE / PDPC',
    hubCategory: 'OM & IE',
  },
  'matrix-prioritization': {
    slug: 'matrix-prioritization',
    title: 'MATRIX & PRIORITIZATION',
    shortLabel: 'MATRIX / PRIO',
    hubCategory: 'OM & IE',
  },
  'sipoc-ctq': {
    slug: 'sipoc-ctq',
    title: 'SIPOC & CTQ TREE',
    shortLabel: 'SIPOC / CTQ',
    hubCategory: 'OM & IE',
  },
  'tpm-oee': {
    slug: 'tpm-oee',
    title: 'TPM OEE & 5S / SMED',
    shortLabel: 'TPM / OEE',
    hubCategory: 'OM & IE',
  },
  'niosh-lifting': {
    slug: 'niosh-lifting',
    title: 'NIOSH LIFTING RISK',
    shortLabel: 'NIOSH RWL/LI',
    hubCategory: 'ERGO',
  },
  'cognitive-curve': {
    slug: 'cognitive-curve',
    title: 'FITTS & HICK CURVE',
    shortLabel: 'FITTS / HICK',
    hubCategory: 'ERGO',
  },
  'work-study-chart': {
    slug: 'work-study-chart',
    title: 'MOTION & LEARNING CURVE',
    shortLabel: 'MOTION / LEARN',
    hubCategory: 'ERGO',
  },
  'nasa-tlx': {
    slug: 'nasa-tlx',
    title: 'NASA-TLX & ANTHROPOMETRY',
    shortLabel: 'NASA-TLX / P5–P95',
    hubCategory: 'ERGO',
  },
  'bosh-env': {
    slug: 'bosh-env',
    title: 'BOSH / ISO NOISE & WBGT',
    shortLabel: 'NOISE / WBGT',
    hubCategory: 'ERGO',
  },
};

const COURSE_MODULE_MAP = {
  OPRE: ['optimization-2d', 'optimization-3d', 'pert-cpm', 'network-flow', 'decision-tree', 'markov-chain', 'queueing-sim', 'matrix-prioritization'],
  OPMA: ['fishbone', 'why-why', 'rel-chart', 'facility-layout', 'vsm', 'spc-chart', 'pareto-chart', 'qc-stats-plot', 'affinity-relations', 'tree-pdpc', 'matrix-prioritization', 'sipoc-ctq', 'tpm-oee'],
  ERGO: ['niosh-lifting', 'cognitive-curve', 'work-study-chart', 'nasa-tlx', 'bosh-env'],
  STAN: ['qc-stats-plot'],
};

/**
 * Mode-aware course resolver so matrix-prioritization maps to OPRE when in AHP mode
 * and OPMA otherwise, while optimization/stochastic modules map to OPRE.
 */
export function resolveVisualCourse(moduleId, config = {}) {
  const slug = String(moduleId || '').trim();
  const mode = String(config?.mode || '').toUpperCase();
  if (slug === 'qc-stats-plot' && config?.course === 'STAN') return 'STAN';
  if (slug === 'qc-stats-plot' && config?.course === 'STAN') return 'STAN';

  if (
    slug === 'optimization-2d' ||
    slug === 'optimization-3d' ||
    slug === 'pert-cpm' ||
    slug === 'network-flow' ||
    slug === 'decision-tree' ||
    slug === 'markov-chain' ||
    slug === 'queueing-sim'
  ) {
    return 'OPRE';
  }
  if (slug === 'matrix-prioritization') {
    return mode === 'AHP_PAIRWISE' ? 'OPRE' : 'OPMA';
  }
  if (
    slug === 'fishbone' ||
    slug === 'why-why' ||
    slug === 'rel-chart' ||
    slug === 'facility-layout' ||
    slug === 'vsm' ||
    slug === 'spc-chart' ||
    slug === 'pareto-chart' ||
    slug === 'qc-stats-plot' ||
    slug === 'affinity-relations' ||
    slug === 'tree-pdpc' ||
    slug === 'sipoc-ctq' ||
    slug === 'tpm-oee'
  ) {
    return 'OPMA';
  }
  if (slug === 'niosh-lifting' || slug === 'cognitive-curve' || slug === 'work-study-chart' || slug === 'nasa-tlx' || slug === 'bosh-env') {
    return 'ERGO';
  }
  return 'OPRE';
}

export function getModulesForCourse(course = 'OPRE') {
  const key = String(course || 'OPRE').toUpperCase();
  if (key === 'OR1' || key === 'OR2') return COURSE_MODULE_MAP.OPRE;
  if (key === 'OM') return COURSE_MODULE_MAP.OPMA;
  return COURSE_MODULE_MAP[key] || COURSE_MODULE_MAP.OPRE;
}

/**
 * Builds a concise human-readable description capped at 180 characters
 * for Visuals History records.
 */
export function buildVisualAutoDescription({
  moduleId,
  title = '',
  config = {},
  statusBadge = '',
  metrics = [],
  timestamp = '',
} = {}) {
  const meta = VISUAL_MODULE_META[moduleId];
  const baseTitle = String(meta?.title || title || moduleId || 'VISUAL').trim();
  const modeStr = config?.mode ? ` (${String(config.mode).replace(/_/g, ' ')})` : '';
  const head = `${baseTitle}${modeStr}`;

  const detailParts = [];
  if (config?.problem && typeof config.problem === 'string' && config.problem.trim()) {
    detailParts.push(config.problem.trim());
  } else if (statusBadge && typeof statusBadge === 'string' && statusBadge.trim()) {
    detailParts.push(statusBadge.trim());
  } else if (Array.isArray(metrics) && metrics.length > 0 && metrics[0]?.label && metrics[0]?.value !== undefined) {
    detailParts.push(`${metrics[0].label}: ${metrics[0].value}`);
  }

  if (timestamp && typeof timestamp === 'string' && timestamp.trim()) {
    detailParts.push(timestamp.trim());
  }

  const raw = [head, ...detailParts].filter(Boolean).join(' · ');
  if (raw.length <= 180) return raw;
  return `${raw.slice(0, 177).trimEnd()}...`;
}
