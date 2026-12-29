import { randomBytes } from 'node:crypto';

export const MAX_PAYLOAD_BYTES = 180_000;

export const VALID_SHARE_KINDS = new Set(['SOLVER', 'VISUAL', 'QUIZ']);

export const VALID_SHARE_MODES = new Set([
  'TRY_IT',
  'WITH_SOLUTION',
  'VISUAL_SNAPSHOT',
  'CHALLENGE_FRIEND',
  'REVIEW_SNAPSHOT',
]);

export const VALID_SHARE_COURSES = new Set(['OR1', 'OR2', 'OM', 'ERGO', 'MIXED', 'GENERAL']);

export const VALID_SOLVER_TYPES = new Set([
  'LP', 'IP', 'SA', 'SENSITIVITY', 'TP', 'AS', 'SR', 'NF', 'PS',
  'DP', 'QT', 'MC', 'IC', 'DA', 'DT', 'GT', 'GP', 'NLP', 'AHP',
  'ST', 'FL', 'LY', 'FC', 'CB', 'LQ', 'SS',
  'PE', 'CE', 'MS', 'TS', 'BE',
]);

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
]);

const ALLOWED_MODES_BY_KIND = {
  SOLVER: new Set(['TRY_IT', 'WITH_SOLUTION']),
  VISUAL: new Set(['VISUAL_SNAPSHOT']),
  QUIZ: new Set(['CHALLENGE_FRIEND', 'REVIEW_SNAPSHOT']),
};

const CODE_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';

export function generateShareCode(length = 10) {
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

export function isValidShareCode(raw) {
  return typeof raw === 'string' && /^[a-zA-Z0-9_-]{6,32}$/.test(raw.trim());
}

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

/**
 * Validates and sanitizes an incoming share creation or direct-send body.
 * Strips answers/grading server-side for CHALLENGE_FRIEND quizzes and
 * strips results server-side for TRY_IT solvers.
 */
export function validateAndSanitizeShareInput(body) {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'INVALID REQUEST BODY.' };
  }

  const kind = String(body.kind || '').trim().toUpperCase();
  if (!VALID_SHARE_KINDS.has(kind)) {
    return { ok: false, error: 'INVALID SHARE KIND. EXPECTED SOLVER, VISUAL, OR QUIZ.' };
  }

  const mode = String(body.mode || '').trim().toUpperCase();
  if (!VALID_SHARE_MODES.has(mode) || !ALLOWED_MODES_BY_KIND[kind]?.has(mode)) {
    return { ok: false, error: `INVALID SHARE MODE "${mode}" FOR ${kind}.` };
  }

  const rawCourse = String(body.course || 'GENERAL').trim().toUpperCase();
  const course = VALID_SHARE_COURSES.has(rawCourse) ? rawCourse : 'GENERAL';

  const title = String(body.title || '').trim().slice(0, 120);
  const note = String(body.note || '').trim().slice(0, 400);

  if (!isPlainObject(body.payload)) {
    return { ok: false, error: 'SHARE PAYLOAD MUST BE A VALID OBJECT.' };
  }

  let sanitizedPayload;

  if (kind === 'SOLVER') {
    const solverType = String(body.payload.solverType || '').trim().toUpperCase();
    if (!VALID_SOLVER_TYPES.has(solverType)) {
      return { ok: false, error: `UNSUPPORTED SOLVER TYPE: ${solverType || 'UNKNOWN'}.` };
    }
    const rawModel = isPlainObject(body.payload.model) ? { ...body.payload.model } : {};
    if (mode === 'TRY_IT') {
      delete rawModel.results;
      delete rawModel.solution;
    }
    sanitizedPayload = {
      solverType,
      model: rawModel,
      summary: mode === 'WITH_SOLUTION' && typeof body.payload.summary === 'string'
        ? body.payload.summary.slice(0, 400)
        : undefined,
    };
  } else if (kind === 'VISUAL') {
    const moduleId = String(body.payload.moduleId || '').trim();
    if (!VALID_VISUAL_MODULES.has(moduleId)) {
      return { ok: false, error: `UNSUPPORTED VISUAL MODULE: ${moduleId || 'UNKNOWN'}.` };
    }
    sanitizedPayload = {
      moduleId,
      title: String(body.payload.title || title || moduleId).trim().slice(0, 120),
      config: isPlainObject(body.payload.config) ? body.payload.config : {},
    };
  } else {
    const items = body.payload.items;
    if (!Array.isArray(items) || items.length < 1 || items.length > 200) {
      return { ok: false, error: 'QUIZ SHARE MUST CONTAIN BETWEEN 1 AND 200 ITEMS.' };
    }
    const rawConfig = isPlainObject(body.payload.config) ? { ...body.payload.config } : {};
    if (mode === 'CHALLENGE_FRIEND') {
      // Strictly strip answers & grading so solutions remain locked until recipient completes quiz.
      sanitizedPayload = {
        name: String(body.payload.name || title || 'Shared Quiz').trim().slice(0, 80),
        config: rawConfig,
        items,
      };
    } else {
      sanitizedPayload = {
        name: String(body.payload.name || title || 'Shared Quiz Review').trim().slice(0, 80),
        config: rawConfig,
        items,
        userAnswers: isPlainObject(body.payload.userAnswers) ? body.payload.userAnswers : {},
        grading: isPlainObject(body.payload.grading) ? body.payload.grading : null,
        elapsedSeconds: Number.isFinite(Number(body.payload.elapsedSeconds))
          ? Math.max(0, Math.floor(Number(body.payload.elapsedSeconds)))
          : 0,
        completedAt: typeof body.payload.completedAt === 'string'
          ? body.payload.completedAt.slice(0, 40)
          : new Date().toISOString(),
      };
    }
  }

  let serialized;
  try {
    serialized = JSON.stringify(sanitizedPayload);
  } catch {
    return { ok: false, error: 'PAYLOAD COULD NOT BE SERIALIZED AS JSON.' };
  }

  const payloadBytes = Buffer.byteLength(serialized, 'utf8');
  if (payloadBytes > MAX_PAYLOAD_BYTES) {
    return {
      ok: false,
      error: `SHARE PAYLOAD EXCEEDS MAXIMUM ALLOWED SIZE (${Math.round(MAX_PAYLOAD_BYTES / 1024)} KB).`,
    };
  }

  return {
    ok: true,
    payloadBytes,
    sanitized: {
      kind,
      mode,
      course,
      title,
      note,
      payload: sanitizedPayload,
    },
  };
}
