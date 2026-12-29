/**
 * visualDailyLockout.js
 * Centralized adapter mapping interactive Visuals `configData` into the candidate
 * model shapes expected by `checkMatchesCurrentDailyProblem()` so users cannot
 * type today's active Daily Challenge inputs into Visuals to read off answers.
 */

import {
  checkMatchesCurrentDailyProblem,
  getDayKey,
  isPastDailyDate,
} from '../dailyChallengesService';
import { getOR2ChallengeModelForDate } from '../or2DailyChallengesService';
import { getOMChallengeModelForDate } from '../omDailyChallengesService';
import { toFraction } from '../fractionUtils';

const NO_MATCH = { isMatch: false };

function toNum(val) {
  if (val === null || val === undefined || val === '') return NaN;
  if (typeof val === 'number') return val;
  try {
    return toFraction(String(val).trim()).toNumber();
  } catch {
    const n = Number(val);
    return Number.isFinite(n) ? n : NaN;
  }
}

function eqNum(a, b, eps = 1e-4) {
  const na = toNum(a);
  const nb = toNum(b);
  return Number.isFinite(na) && Number.isFinite(nb) && Math.abs(na - nb) <= eps;
}

function normNumericMatrixEqual(matA, matB) {
  if (!Array.isArray(matA) || !Array.isArray(matB)) return false;
  if (matA.length === 0 || matA.length !== matB.length) return false;
  return matA.every((rowA, r) => {
    const rowB = matB[r];
    if (!Array.isArray(rowA) || !Array.isArray(rowB) || rowA.length !== rowB.length) return false;
    return rowA.every((cellA, c) => eqNum(cellA, rowB[c]));
  });
}

function normalizeConstraints(rawConstraints) {
  if (!Array.isArray(rawConstraints)) return [];
  return rawConstraints.map((c) => {
    const coeffs = Array.isArray(c?.coefficients)
      ? c.coefficients.map(toNum)
      : [toNum(c?.a1), toNum(c?.a2), ...(c?.a3 !== undefined ? [toNum(c.a3)] : [])];
    return {
      coefficients: coeffs,
      relation: c?.relation || '<=',
      rhs: toNum(c?.rhs),
    };
  });
}

function buildLockResponse(track, message) {
  return {
    isMatch: true,
    track,
    message,
  };
}

function checkMarkovNumericFallback(configData, options) {
  const todayKey = getDayKey();
  const archiveDateKey = options?.verifiedArchiveDateKey;
  const matrix = configData?.matrix;
  if (!Array.isArray(matrix) || matrix.length === 0) return NO_MATCH;

  if (archiveDateKey && isPastDailyDate(archiveDateKey)) {
    const archModel = getOR2ChallengeModelForDate('OR2_ST', archiveDateKey);
    if (
      archModel?.solverCode === 'MC' &&
      normNumericMatrixEqual(matrix, archModel.solverModel?.matrix)
    ) {
      return { isMatch: false, allowedAsArchive: true };
    }
  }

  const todayModel = getOR2ChallengeModelForDate('OR2_ST', todayKey);
  if (
    todayModel?.solverCode === 'MC' &&
    normNumericMatrixEqual(matrix, todayModel.solverModel?.matrix)
  ) {
    return buildLockResponse(
      todayModel.title,
      `CHALLENGE INTEGRITY LOCKOUT: This transition matrix matches today's active ${todayModel.title}. Current daily challenge problems cannot be previewed in Visuals. Please solve it in the Daily Challenge section.`
    );
  }

  return NO_MATCH;
}

function matchesTpmOeeChallenge(oee, model) {
  if (!oee || !model || model.subType !== 'LQ_OEE' || !model.solverModel) return false;
  const m = model.solverModel;
  const breakdowns = oee.unplannedBreakdowns ?? oee.breakdowns;
  return (
    eqNum(oee.calendarTime, m.calendarTime) &&
    eqNum(oee.plannedDowntime, m.plannedDowntime) &&
    eqNum(breakdowns, m.unplannedBreakdowns) &&
    eqNum(oee.setupChangeover, m.setupChangeover)
  );
}

function checkTpmOeeFallback(oee, options) {
  if (!oee || typeof oee !== 'object') return NO_MATCH;
  const todayKey = getDayKey();
  const archiveDateKey = options?.verifiedArchiveDateKey;

  if (archiveDateKey && isPastDailyDate(archiveDateKey)) {
    const archModel = getOMChallengeModelForDate('OM_LQ', archiveDateKey);
    if (matchesTpmOeeChallenge(oee, archModel)) {
      return { isMatch: false, allowedAsArchive: true };
    }
  }

  const todayModel = getOMChallengeModelForDate('OM_LQ', todayKey);
  if (matchesTpmOeeChallenge(oee, todayModel)) {
    return buildLockResponse(
      todayModel.title,
      `CHALLENGE INTEGRITY LOCKOUT: These OEE downtime parameters match today's active ${todayModel.title}. Current daily challenge problems cannot be previewed in Visuals. Please solve it in the Daily Challenge section.`
    );
  }

  return NO_MATCH;
}

/**
 * Evaluates whether a Visual module's current `configData` matches today's
 * active Daily Challenge inputs.
 *
 * @param {string} moduleId
 * @param {object} configData
 * @param {{ verifiedArchiveDateKey?: string|null }} [options]
 * @returns {{ isMatch: boolean, track?: string, message?: string, allowedAsArchive?: boolean }}
 */
export function checkMatchesCurrentDailyVisualConfig(moduleId, configData, options = {}) {
  if (!moduleId || !configData || typeof configData !== 'object') {
    return NO_MATCH;
  }

  const id = String(moduleId).trim().toLowerCase();
  const opts =
    options?.verifiedArchiveDateKey !== undefined
      ? { verifiedArchiveDateKey: options.verifiedArchiveDateKey }
      : {};

  switch (id) {
    case 'optimization-2d': {
      const mode = String(configData.mode || 'LP').toUpperCase();
      if (mode === 'NLP_1D') {
        const resParabolic = checkMatchesCurrentDailyProblem(
          'NLP',
          {
            method: 'PARABOLIC_1D',
            isMax: configData.isMax,
            a: configData.a1d,
            b: configData.b1d,
            c: configData.c1d,
            lowerBound: configData.lower1d,
            upperBound: configData.upper1d,
          },
          opts
        );
        if (resParabolic?.isMatch) return resParabolic;
        if (resParabolic?.allowedAsArchive) return resParabolic;

        return checkMatchesCurrentDailyProblem(
          'NLP',
          {
            method: 'GOLDEN_SECTION',
            isMax: configData.isMax,
            coeffs: [configData.c3gs, configData.a1d, configData.b1d, configData.c1d],
            lowerBound: configData.lower1d,
            upperBound: configData.upper1d,
          },
          opts
        );
      }
      if (configData.c1 !== undefined && configData.c2 !== undefined) {
        return checkMatchesCurrentDailyProblem(
          'LP',
          {
            isMax: configData.isMax,
            objective: [toNum(configData.c1), toNum(configData.c2)],
            constraints: normalizeConstraints(configData.constraints),
          },
          opts
        );
      }
      return NO_MATCH;
    }

    case 'optimization-3d': {
      const mode = String(configData.mode || 'LP_3D').toUpperCase();
      if (mode === 'NLP_3D') {
        return checkMatchesCurrentDailyProblem(
          'NLP',
          {
            method: 'PARABOLIC_2D_KKT',
            isMax: configData.isMax,
            a: configData.a,
            b: configData.b,
            c: configData.c,
            d: configData.d,
            e: configData.e,
            k: configData.k,
            nonNegative: true,
            constraints: normalizeConstraints(configData.constraints),
          },
          opts
        );
      }
      if (configData.c1 !== undefined && configData.c2 !== undefined && configData.c3 !== undefined) {
        return checkMatchesCurrentDailyProblem(
          'LP',
          {
            isMax: configData.isMax,
            objective: [toNum(configData.c1), toNum(configData.c2), toNum(configData.c3)],
            constraints: normalizeConstraints(configData.constraints),
          },
          opts
        );
      }
      return NO_MATCH;
    }

    case 'pert-cpm': {
      if (!Array.isArray(configData.tasks)) return NO_MATCH;
      return checkMatchesCurrentDailyProblem('PS', { tasks: configData.tasks }, opts);
    }

    case 'network-flow': {
      if (!Array.isArray(configData.edges)) return NO_MATCH;
      const mode = String(configData.mode || 'MAX_FLOW').toUpperCase();
      if (mode === 'SHORTEST_PATH') {
        return checkMatchesCurrentDailyProblem(
          'SR',
          {
            startNode: configData.sourceNode || configData.source,
            targetNode: configData.sinkNode || configData.sink,
            edges: configData.edges.map((e) => ({
              from: e.from,
              to: e.to,
              weight: e.weight ?? e.capacity,
            })),
          },
          opts
        );
      }
      return checkMatchesCurrentDailyProblem(
        'NF',
        {
          sourceNode: configData.sourceNode || configData.source,
          sinkNode: configData.sinkNode || configData.sink,
          edges: configData.edges,
        },
        opts
      );
    }

    case 'markov-chain': {
      if (!Array.isArray(configData.matrix)) return NO_MATCH;
      const exact = checkMatchesCurrentDailyProblem(
        'MC',
        {
          method: configData.mode || 'STEADY_STATE',
          matrix: configData.matrix,
        },
        opts
      );
      if (exact?.isMatch || exact?.allowedAsArchive) return exact;
      return checkMarkovNumericFallback(configData, opts);
    }

    case 'queueing-sim': {
      if (configData.lambda === undefined || configData.mu === undefined) return NO_MATCH;
      return checkMatchesCurrentDailyProblem(
        'QT',
        {
          model: configData.model,
          arrivalRate: configData.lambda,
          serviceRate: configData.mu,
          servers: configData.servers,
          capacity: configData.capacity,
        },
        opts
      );
    }

    case 'decision-tree': {
      if (!Array.isArray(configData.alternatives)) return NO_MATCH;
      return checkMatchesCurrentDailyProblem(
        'DT',
        {
          payoffMatrix: configData.alternatives.map((a) => a?.payoffs || []),
        },
        opts
      );
    }

    case 'facility-layout': {
      if (!Array.isArray(configData.flowMatrix)) return NO_MATCH;
      return checkMatchesCurrentDailyProblem(
        'LY',
        {
          method: 'PAIRWISE_EXCHANGE',
          rows: configData.rows,
          cols: configData.cols,
          flowMatrix: configData.flowMatrix,
        },
        opts
      );
    }

    case 'tpm-oee': {
      const oee = configData.oee;
      if (!oee || typeof oee !== 'object') return NO_MATCH;
      if (oee.totalUnitsProduced !== undefined) {
        const direct = checkMatchesCurrentDailyProblem(
          'LQ',
          {
            mode: 'OEE_TEEP',
            calendarTime: oee.calendarTime,
            unplannedBreakdowns: oee.unplannedBreakdowns ?? oee.breakdowns,
            totalUnitsProduced: oee.totalUnitsProduced,
          },
          opts
        );
        if (direct?.isMatch || direct?.allowedAsArchive) return direct;
      }
      return checkTpmOeeFallback(oee, opts);
    }

    case 'spc-chart': {
      if (
        configData.usl !== undefined &&
        configData.lsl !== undefined &&
        configData.processMean !== undefined &&
        configData.processStdDev !== undefined
      ) {
        return checkMatchesCurrentDailyProblem(
          'LQ',
          {
            mode: 'CAPABILITY_SPC',
            capSubMode: 'CAPABILITY',
            usl: configData.usl,
            lsl: configData.lsl,
            processMean: configData.processMean,
            processStdDev: configData.processStdDev,
          },
          opts
        );
      }
      return NO_MATCH;
    }

    case 'niosh-lifting': {
      return checkMatchesCurrentDailyProblem('PE', { ...configData, mode: 'NIOSH' }, opts);
    }

    case 'cognitive-curve': {
      return checkMatchesCurrentDailyProblem('CE', { ...configData }, opts);
    }

    case 'work-study-chart': {
      const mode = String(configData.mode || '').toUpperCase();
      if (mode === 'TWO_HAND') {
        return checkMatchesCurrentDailyProblem('MS', { mode: 'TWO_HAND', elements: configData.elements }, opts);
      }
      if (mode === 'LEARNING_CURVE') {
        return checkMatchesCurrentDailyProblem(
          'TS',
          {
            mode: 'LEARNING_CURVE',
            firstUnitTime: configData.firstUnitTime,
            learningRatePct: configData.learningRatePct,
            targetUnit: configData.targetUnit,
          },
          opts
        );
      }
      return NO_MATCH;
    }

    case 'nasa-tlx': {
      const mode = String(configData.mode || '').toUpperCase();
      if (mode === 'NASA_TLX') {
        return checkMatchesCurrentDailyProblem(
          'CE',
          {
            mode: 'NASA_TLX',
            ratings: configData.ratings,
            weights: configData.weights,
          },
          opts
        );
      }
      if (mode === 'ANTHROPOMETRY') {
        return checkMatchesCurrentDailyProblem(
          'PE',
          {
            mode: 'ANTHROPOMETRY',
            mean: configData.mean,
            stdDev: configData.stdDev,
            percentile: configData.percentile,
          },
          opts
        );
      }
      return NO_MATCH;
    }

    case 'bosh-env': {
      return checkMatchesCurrentDailyProblem('BE', { ...configData }, opts);
    }

    default:
      return NO_MATCH;
  }
}
