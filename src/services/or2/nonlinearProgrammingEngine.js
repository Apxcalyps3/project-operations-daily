/**
 * Nonlinear & Parabolic Programming Engine (OR II — Taha / Hillier & Lieberman)
 * Supports 3 modes / 7 pure-OR methods:
 * 1D Line Search:
 *   - GOLDEN_SECTION: 1D Golden-Section Search on c3 x^3 + c2 x^2 + c1 x + c0 over [a, b]
 *   - NEWTON_1D: Newton's Method for 1D optimization (x_{k+1} = x_k - f'(x_k)/f''(x_k))
 *   - PARABOLIC_1D: f(x) = a x^2 + b x + c over optional bounds [L, U]
 * Multivariable Unconstrained:
 *   - UNCONSTRAINED_HESSIAN: Stationary points (∇f = 0) & Hessian determinant test
 *   - STEEPEST_DESCENT: Steepest Ascent/Descent with exact quadratic line search
 * Constrained Optimization:
 *   - PARABOLIC_2D_KKT: f(x1, x2) quadratic with linear inequality constraints (KKT)
 *   - LAGRANGE: Quadratic f(x1, x2) subject to linear equality p x1 + q x2 = r
 */

import { Fraction, toFraction } from '../fractionUtils.js';

const round = (v, dp = 6) => (Number.isFinite(v) ? Number(v.toFixed(dp)) : v);

function formatQuad2DObj(A, B, C, D, E, K) {
  const terms = [
    [A, 'x₁²'],
    [B, 'x₂²'],
    [C, 'x₁x₂'],
    [D, 'x₁'],
    [E, 'x₂'],
    [K, ''],
  ];
  let out = '';
  for (const [val, sym] of terms) {
    if (val === 0 && sym !== '') continue;
    if (val === 0 && sym === '' && out !== '') continue;
    const absVal = Math.abs(val);
    const magStr = sym ? (absVal === 1 ? sym : `${absVal}${sym}`) : `${absVal}`;
    if (out === '') {
      out = val < 0 ? `-${magStr}` : magStr;
    } else {
      out += val < 0 ? ` - ${magStr}` : ` + ${magStr}`;
    }
  }
  return out || '0';
}

function solve2x2Linear(m11, m12, rhs1, m21, m22, rhs2) {
  const det = m11 * m22 - m12 * m21;
  if (Math.abs(det) < 1e-10) return null;
  const x1 = (rhs1 * m22 - m12 * rhs2) / det;
  const x2 = (m11 * rhs2 - rhs1 * m21) / det;
  return [x1, x2];
}

function solve3x3Linear(M, rhs) {
  const aug = M.map((r, i) => [...r, rhs[i]]);
  for (let col = 0; col < 3; col++) {
    let piv = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[piv][col])) piv = r;
    }
    if (Math.abs(aug[piv][col]) < 1e-10) return null;
    [aug[col], aug[piv]] = [aug[piv], aug[col]];
    const d = aug[col][col];
    for (let j = col; j < 4; j++) aug[col][j] /= d;
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const f = aug[r][col];
      for (let j = col; j < 4; j++) aug[r][j] -= f * aug[col][j];
    }
  }
  return [aug[0][3], aug[1][3], aug[2][3]];
}

/**
 * 1. 1D Parabolic Optimization: f(x) = ax^2 + bx + c
 */
export function solveParabolic1D({
  a = -1,
  b = 6,
  c = 2,
  isMax = true,
  lowerBound = '',
  upperBound = '',
}) {
  const A = toFraction(a);
  const B = toFraction(b);
  const C = toFraction(c);

  if (A.isZero()) {
    return { error: 'Coefficient "a" of x² must be non-zero for a parabolic objective.' };
  }

  const hasL = String(lowerBound ?? '').trim() !== '';
  const hasU = String(upperBound ?? '').trim() !== '';
  const L = hasL ? toFraction(lowerBound) : null;
  const U = hasU ? toFraction(upperBound) : null;

  if (L && U && L.toNumber() > U.toNumber()) {
    return { error: 'Lower bound cannot exceed upper bound.' };
  }

  const evalF = (xFrac) => A.mul(xFrac).mul(xFrac).add(B.mul(xFrac)).add(C);

  // Vertex: f'(x) = 2ax + b = 0 -> x* = -b / (2a)
  const vertexX = B.neg().div(A.mul(new Fraction(2, 1)));
  const vertexF = evalF(vertexX);
  const secondDeriv = A.mul(new Fraction(2, 1));
  const concavity = secondDeriv.isPositive() ? 'CONVEX (f"(x) > 0 — GLOBAL MINIMUM AT VERTEX)' : 'CONCAVE (f"(x) < 0 — GLOBAL MAXIMUM AT VERTEX)';

  const vertexInBounds =
    (!L || vertexX.toNumber() >= L.toNumber() - 1e-9) &&
    (!U || vertexX.toNumber() <= U.toNumber() + 1e-9);

  if (!hasL || !hasU) {
    if ((isMax && secondDeriv.isPositive()) || (!isMax && secondDeriv.isNegative())) {
      const domainStr = !hasL && !hasU ? '(-∞, +∞)' : hasL ? `[${L.toDisplayString()}, +∞)` : `(-∞, ${U.toDisplayString()}]`;
      return {
        error: `Unbounded Optimum: f''(x) = ${secondDeriv.toDisplayString()} implies f(x) is ${secondDeriv.isPositive() ? 'convex (no finite maximum)' : 'concave (no finite minimum)'} on ${domainStr}. Specify closed interval bounds [L, U] to bound the domain.`,
      };
    }
  }

  const candidates = [];
  if (vertexInBounds) {
    candidates.push({ point: 'VERTEX (f\'(x)=0)', x: vertexX, fx: vertexF });
  }
  if (L) candidates.push({ point: 'LOWER BOUND (L)', x: L, fx: evalF(L) });
  if (U) candidates.push({ point: 'UPPER BOUND (U)', x: U, fx: evalF(U) });

  let best = candidates[0];
  for (const cand of candidates) {
    if (isMax ? cand.fx.toNumber() > best.fx.toNumber() : cand.fx.toNumber() < best.fx.toNumber()) {
      best = cand;
    }
  }

  const summary = {
    method: 'PARABOLIC_1D',
    isMax,
    optimalX: best.x.toDisplayString(),
    optimalXNumeric: round(best.x.toNumber(), 6),
    optimalZ: best.fx.toDisplayString(),
    optimalZNumeric: round(best.fx.toNumber(), 6),
    vertexX: vertexX.toDisplayString(),
    vertexF: vertexF.toDisplayString(),
    secondDeriv: secondDeriv.toDisplayString(),
    concavity,
    winningSource: best.point,
  };

  const steps = [
    {
      stepIndex: 1,
      type: 'GIVEN',
      title: '1D Parabolic Objective & Domain',
      description: `${isMax ? 'MAXIMIZE' : 'MINIMIZE'} f(x) = ${A.toDisplayString()}x² + (${B.toDisplayString()})x + (${C.toDisplayString()})`,
      method: 'PARABOLIC_1D',
      isMax,
      a: A.toDisplayString(),
      b: B.toDisplayString(),
      c: C.toDisplayString(),
      lowerBound: L ? L.toDisplayString() : '-∞',
      upperBound: U ? U.toDisplayString() : '+∞',
    },
    {
      stepIndex: 2,
      type: 'CALCULUS_STATIONARY',
      title: 'First & Second Derivative Calculus Test',
      description: `f'(x) = ${secondDeriv.toDisplayString()}x + (${B.toDisplayString()}) = 0  ⇒  x_vertex = ${vertexX.toDisplayString()}`,
      vertexX: vertexX.toDisplayString(),
      vertexF: vertexF.toDisplayString(),
      secondDeriv: secondDeriv.toDisplayString(),
      concavity,
      vertexInBounds,
      candidates: candidates.map((cd) => ({
        point: cd.point,
        x: cd.x.toDisplayString(),
        fx: cd.fx.toDisplayString(),
      })),
    },
    {
      stepIndex: 3,
      type: 'FINAL_ANSWER',
      title: 'Optimal Parabolic Solution',
      description: `OPTIMUM AT x* = ${summary.optimalX} WITH f(x*) = ${summary.optimalZ}`,
      ...summary,
    },
  ];

  return { ...summary, steps };
}

/**
 * 2. 2D Parabolic / Quadratic Programming with Linear Constraints (KKT Active-Set)
 * f(x1, x2) = a x1^2 + b x2^2 + c x1 x2 + d x1 + e x2 + k
 */
export function solveParabolic2DKKT({
  a = -1,
  b = -1,
  c = 0,
  d = 6,
  e = 8,
  k = 0,
  isMax = true,
  constraints = [],
  nonNegative = true,
}) {
  const A = Number(a);
  const B = Number(b);
  const C = Number(c);
  const D = Number(d);
  const E = Number(e);
  const K = Number(k) || 0;

  if (![A, B, C, D, E, K].every(Number.isFinite)) {
    return { error: 'All quadratic objective coefficients must be valid finite numbers.' };
  }

  const evalObj = (x1, x2) => A * x1 * x1 + B * x2 * x2 + C * x1 * x2 + D * x1 + E * x2 + K;
  const grad = (x1, x2) => [2 * A * x1 + C * x2 + D, 2 * B * x2 + C * x1 + E];

  // Hessian H = [[2A, C], [C, 2B]]
  const h11 = 2 * A;
  const h22 = 2 * B;
  const detH = h11 * h22 - C * C;
  let curvature = 'INDEFINITE (SADDLE)';
  if (detH > 1e-9 && h11 > 0) curvature = 'STRICTLY CONVEX (H POSITIVE DEFINITE)';
  else if (detH > 1e-9 && h11 < 0) curvature = 'STRICTLY CONCAVE (H NEGATIVE DEFINITE)';
  else if (Math.abs(detH) <= 1e-9 && h11 >= 0 && h22 >= 0) curvature = 'CONVEX SEMIDEFINITE';
  else if (Math.abs(detH) <= 1e-9 && h11 <= 0 && h22 <= 0) curvature = 'CONCAVE SEMIDEFINITE';

  // Normalize constraints into g(x1, x2) = p*x1 + q*x2 <= r
  const ineqList = [];
  (constraints || []).forEach((con, idx) => {
    const p = Number(con.p ?? con.coefficients?.[0] ?? 0);
    const q = Number(con.q ?? con.coefficients?.[1] ?? 0);
    const r = Number(con.rhs ?? 0);
    const rel = con.relation || '<=';
    if (!Number.isFinite(p) || !Number.isFinite(q) || !Number.isFinite(r)) return;
    if (rel === '<=') ineqList.push({ label: `C${idx + 1}`, p, q, r });
    else if (rel === '>=') ineqList.push({ label: `C${idx + 1}`, p: -p, q: -q, r: -r });
    else {
      ineqList.push({ label: `C${idx + 1}(≤)`, p, q, r });
      ineqList.push({ label: `C${idx + 1}(≥)`, p: -p, q: -q, r: -r });
    }
  });

  if (nonNegative) {
    ineqList.push({ label: 'x₁ ≥ 0', p: -1, q: 0, r: 0 });
    ineqList.push({ label: 'x₂ ≥ 0', p: 0, q: -1, r: 0 });
  }

  const isFeasible = (x1, x2) =>
    ineqList.every((cItem) => cItem.p * x1 + cItem.q * x2 <= cItem.r + 1e-7);

  const kktCandidates = [];

  const isConcave = h11 <= 1e-9 && h22 <= 1e-9 && detH >= -1e-9;
  const isConvex = h11 >= -1e-9 && h22 >= -1e-9 && detH >= -1e-9;
  const secondOrderInteriorOk = isMax ? isConcave : isConvex;

  // Active Set 0: Unconstrained stationary point
  const unc = solve2x2Linear(2 * A, C, -D, C, 2 * B, -E);
  if (unc) {
    const [ux1, ux2] = unc;
    const feas = isFeasible(ux1, ux2);
    kktCandidates.push({
      activeSet: 'NONE (INTERIOR)',
      x1: round(ux1),
      x2: round(ux2),
      fx: round(evalObj(ux1, ux2)),
      lambdas: [],
      primalFeasible: feas,
      kktValid: feas && secondOrderInteriorOk,
    });
  }

  // Active Set 1: Single active constraint i
  for (let i = 0; i < ineqList.length; i++) {
    const { label, p, q, r } = ineqList[i];
    // For Max: grad(f) = lambda * [p, q] -> 2Ax1 + Cx2 - p*lambda = -D; Cx1 + 2Bx2 - q*lambda = -E; px1 + qx2 = r
    // For Min: grad(f) = -lambda * [p, q] -> flip sign on lambda interpretation
    const sol = solve3x3Linear(
      [
        [2 * A, C, -p],
        [C, 2 * B, -q],
        [p, q, 0],
      ],
      [-D, -E, r]
    );
    if (!sol) continue;
    const [x1, x2, rawLam] = sol;
    const lambda = isMax ? rawLam : -rawLam;
    const feas = isFeasible(x1, x2);
    const dualOk = lambda >= -1e-7;
    kktCandidates.push({
      activeSet: label,
      x1: round(x1),
      x2: round(x2),
      fx: round(evalObj(x1, x2)),
      lambdas: [`λ(${label}) = ${round(lambda, 4)}`],
      primalFeasible: feas,
      kktValid: feas && dualOk,
    });
  }

  // Active Set 2: Pairwise intersections of active constraints
  for (let i = 0; i < ineqList.length; i++) {
    for (let j = i + 1; j < ineqList.length; j++) {
      const c1 = ineqList[i];
      const c2 = ineqList[j];
      const pt = solve2x2Linear(c1.p, c1.q, c1.r, c2.p, c2.q, c2.r);
      if (!pt) continue;
      const [x1, x2] = pt;
      if (!isFeasible(x1, x2)) continue;
      const [g1, g2] = grad(x1, x2);
      const lams = solve2x2Linear(c1.p, c2.p, g1, c1.q, c2.q, g2);
      let dualOk = false;
      let lamDesc = [];
      if (lams) {
        const l1 = isMax ? lams[0] : -lams[0];
        const l2 = isMax ? lams[1] : -lams[1];
        dualOk = l1 >= -1e-7 && l2 >= -1e-7;
        lamDesc = [`λ(${c1.label})=${round(l1, 3)}`, `λ(${c2.label})=${round(l2, 3)}`];
      }
      kktCandidates.push({
        activeSet: `${c1.label} ∩ ${c2.label}`,
        x1: round(x1),
        x2: round(x2),
        fx: round(evalObj(x1, x2)),
        lambdas: lamDesc,
        primalFeasible: true,
        kktValid: dualOk,
      });
    }
  }

  const feasiblePool = kktCandidates.filter((pt) => pt.primalFeasible);
  const seedPt = feasiblePool[0]
    ? [feasiblePool[0].x1, feasiblePool[0].x2]
    : ineqList.length === 0 || isFeasible(0, 0)
      ? [0, 0]
      : null;

  if (seedPt) {
    const [sx, sy] = seedPt;
    const rayDirs = [
      [1, 0], [0, 1], [1, 1], [-1, 0],
      [0, -1], [-1, -1], [1, -1], [-1, 1],
    ];
    for (const [dx, dy] of rayDirs) {
      const rayFeasible = ineqList.every((cItem) => cItem.p * dx + cItem.q * dy <= 1e-9);
      if (!rayFeasible) continue;
      const qDir = A * dx * dx + B * dy * dy + C * dx * dy;
      const linDir = (2 * A * sx + C * sy + D) * dx + (2 * B * sy + C * sx + E) * dy;
      const isUnboundedRay = isMax
        ? qDir > 1e-9 || (Math.abs(qDir) <= 1e-9 && linDir > 1e-9)
        : qDir < -1e-9 || (Math.abs(qDir) <= 1e-9 && linDir < -1e-9);
      if (isUnboundedRay) {
        return {
          error: 'Unbounded Optimum: The objective grows without bound along a feasible direction. Add bounding constraints.',
        };
      }
    }
  }

  if (feasiblePool.length === 0) {
    return { error: 'No primal-feasible KKT stationary or boundary vertex found. Check constraint consistency.' };
  }

  const kktPool = feasiblePool.filter((pt) => pt.kktValid);
  if (kktPool.length === 0) {
    return { error: 'No valid KKT optimum found on the given feasible region.' };
  }

  const best = kktPool.reduce((acc, cur) =>
    isMax ? (cur.fx > acc.fx ? cur : acc) : (cur.fx < acc.fx ? cur : acc)
  );

  const summary = {
    method: 'PARABOLIC_2D_KKT',
    isMax,
    optimalX1: best.x1,
    optimalX2: best.x2,
    optimalZ: best.fx,
    activeSet: best.activeSet,
    curvature,
    detH: round(detH, 4),
    kktCandidates,
  };

  const steps = [
    {
      stepIndex: 1,
      type: 'GIVEN',
      title: '2D Parabolic / Quadratic Program',
      description: `${isMax ? 'MAXIMIZE' : 'MINIMIZE'} f(x₁,x₂) = ${formatQuad2DObj(A, B, C, D, E, K)}`,
      method: 'PARABOLIC_2D_KKT',
      isMax,
      coeffs: { a: A, b: B, c: C, d: D, e: E, k: K },
      constraints: constraints || [],
      nonNegative,
    },
    {
      stepIndex: 2,
      type: 'HESSIAN_CLASSIFICATION',
      title: 'Hessian Matrix & Curvature Analysis',
      description: `det(H) = ${round(detH, 4)} · ${curvature}`,
      hessian: [
        [round(h11, 4), round(C, 4)],
        [round(C, 4), round(h22, 4)],
      ],
      detH: round(detH, 4),
      curvature,
    },
    {
      stepIndex: 3,
      type: 'KKT_ENUMERATION',
      title: 'Karush-Kuhn-Tucker (KKT) Active-Set Candidates',
      description: 'EVALUATE STATIONARY POINTS, PRIMAL FEASIBILITY, DUAL MULTIPLIERS (λ ≥ 0), AND COMPLEMENTARY SLACKNESS',
      kktCandidates,
      slacknessSummary:
        'KKT Conditions: (1) Stationarity ∇f(x*) = ∑ λᵢ∇gᵢ(x*), (2) Primal Feasibility gᵢ(x*) ≤ rᵢ, (3) Dual Feasibility λᵢ ≥ 0, (4) Complementary Slackness λᵢ(gᵢ(x*) − rᵢ) = 0.',
    },
    {
      stepIndex: 4,
      type: 'FINAL_ANSWER',
      title: 'Optimal Quadratic Programming Solution',
      description: `OPTIMUM (x₁*, x₂*) = (${best.x1}, ${best.x2}) · f* = ${best.fx}`,
      ...summary,
    },
  ];

  return { ...summary, steps };
}

/**
 * 3. Lagrange Multipliers for Equality-Constrained Parabolic / Quadratic f(x1, x2)
 * Subject to p x1 + q x2 = r
 */
export function solveLagrangeQuadratic({
  a = 1,
  b = 1,
  c = 0,
  d = 0,
  e = 0,
  k = 0,
  p = 1,
  q = 1,
  r = 10,
  isMax = false,
}) {
  const A = toFraction(a);
  const B = toFraction(b);
  const C = toFraction(c);
  const D = toFraction(d);
  const E = toFraction(e);
  const K = toFraction(k);
  const P = toFraction(p);
  const Q = toFraction(q);
  const R = toFraction(r);

  if (P.isZero() && Q.isZero()) {
    return { error: 'Constraint coefficients p and q cannot both be zero.' };
  }

  // 3x3 exact system:
  // 2A x1 + C x2 - P lambda = -D
  // C x1 + 2B x2 - Q lambda = -E
  // P x1 + Q x2 + 0 lambda = R
  const M = [
    [A.mul(2), C, P.neg()],
    [C, B.mul(2), Q.neg()],
    [P, Q, new Fraction(0, 1)],
  ];
  const rhs = [D.neg(), E.neg(), R];

  // Exact Fraction Gaussian elimination
  const aug = M.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < 3; col++) {
    let piv = col;
    while (piv < 3 && aug[piv][col].isZero()) piv++;
    if (piv === 3) {
      return { error: 'Lagrangian KKT system is singular (no unique stationary point).' };
    }
    [aug[col], aug[piv]] = [aug[piv], aug[col]];
    const dVal = aug[col][col];
    for (let j = col; j < 4; j++) aug[col][j] = aug[col][j].div(dVal);
    for (let row = 0; row < 3; row++) {
      if (row === col || aug[row][col].isZero()) continue;
      const fac = aug[row][col];
      for (let j = col; j < 4; j++) aug[row][j] = aug[row][j].sub(fac.mul(aug[col][j]));
    }
  }

  const x1 = aug[0][3];
  const x2 = aug[1][3];
  const lambda = aug[2][3];
  const fx = A.mul(x1).mul(x1).add(B.mul(x2).mul(x2)).add(C.mul(x1).mul(x2)).add(D.mul(x1)).add(E.mul(x2)).add(K);

  // Bordered Hessian determinant: |0, P, Q; P, 2A, C; Q, C, 2B|
  // = -P*(P*2B - C*Q) + Q*(P*C - 2A*Q) = 2*P*Q*C - 2*B*P^2 - 2*A*Q^2
  const borderedDet = new Fraction(2, 1)
    .mul(P)
    .mul(Q)
    .mul(C)
    .sub(new Fraction(2, 1).mul(B).mul(P).mul(P))
    .sub(new Fraction(2, 1).mul(A).mul(Q).mul(Q));

  const nature = borderedDet.isPositive()
    ? 'CONSTRAINED LOCAL MAXIMUM (|H̄| > 0)'
    : borderedDet.isNegative()
    ? 'CONSTRAINED LOCAL MINIMUM (|H̄| < 0)'
    : 'BORDERED HESSIAN INCONCLUSIVE (|H̄| = 0)';

  const summary = {
    method: 'LAGRANGE',
    isMax,
    optimalX1: x1.toDisplayString(),
    optimalX2: x2.toDisplayString(),
    lambda: lambda.toDisplayString(),
    optimalZ: fx.toDisplayString(),
    borderedDet: borderedDet.toDisplayString(),
    nature,
  };

  const eq1 = `∂L/∂x₁ = ${A.mul(2).toDisplayString()}x₁ + (${C.toDisplayString()})x₂ − (${P.toDisplayString()})λ + (${D.toDisplayString()}) = 0`;
  const eq2 = `∂L/∂x₂ = (${C.toDisplayString()})x₁ + ${B.mul(2).toDisplayString()}x₂ − (${Q.toDisplayString()})λ + (${E.toDisplayString()}) = 0`;
  const eq3 = `∂L/∂λ = −(${P.toDisplayString()}x₁ + ${Q.toDisplayString()}x₂ − ${R.toDisplayString()}) = 0`;

  const steps = [
    {
      stepIndex: 1,
      type: 'GIVEN',
      title: 'Lagrangian Function L(x₁, x₂, λ)',
      description: `L = f(x₁,x₂) − λ(${P.toDisplayString()}x₁ + ${Q.toDisplayString()}x₂ − ${R.toDisplayString()})`,
      method: 'LAGRANGE',
      isMax,
      coeffs: { a: A.toDisplayString(), b: B.toDisplayString(), c: C.toDisplayString(), d: D.toDisplayString(), e: E.toDisplayString(), k: K.toDisplayString() },
      constraint: { p: P.toDisplayString(), q: Q.toDisplayString(), r: R.toDisplayString() },
    },
    {
      stepIndex: 2,
      type: 'LAGRANGE_KKT',
      title: 'First-Order Stationary System & Bordered Hessian',
      description: `∇L = 0 SOLVED EXACTLY · |H̄| = ${borderedDet.toDisplayString()} (${nature})`,
      eq1,
      eq2,
      eq3,
      ...summary,
    },
    {
      stepIndex: 3,
      type: 'FINAL_ANSWER',
      title: 'Final Constrained Optimum',
      description: `(x₁*, x₂*) = (${summary.optimalX1}, ${summary.optimalX2}), λ* = ${summary.lambda}, f* = ${summary.optimalZ}`,
      ...summary,
    },
  ];

  return { ...summary, steps };
}

/**
 * 4. 1D Golden-Section Search on c3 x^3 + c2 x^2 + c1 x + c0 over [a, b]
 */
export function solveGoldenSection({
  coeffs = [0, -1, 6, 0], // [c3, c2, c1, c0]
  lowerBound = 0,
  upperBound = 5,
  isMax = true,
  tolerance = 0.01,
  maxIterations = 25,
}) {
  const [c3, c2, c1, c0] = [0, 1, 2, 3].map((i) => Number(coeffs[i] ?? 0));
  let a = Number(lowerBound);
  let b = Number(upperBound);
  const tol = Math.max(1e-5, Number(tolerance) || 0.01);
  const maxIter = Math.min(40, Math.max(1, Math.floor(Number(maxIterations) || 25)));

  if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) {
    return { error: 'Lower bound (a) must be strictly less than upper bound (b).' };
  }

  const evalF = (x) => c3 * x * x * x + c2 * x * x + c1 * x + c0;
  const phi = (Math.sqrt(5) - 1) / 2; // 0.6180339887...

  let x1 = b - phi * (b - a);
  let x2 = a + phi * (b - a);
  let f1 = evalF(x1);
  let f2 = evalF(x2);

  const iterations = [];
  for (let iter = 1; iter <= maxIter; iter++) {
    const intervalLen = b - a;
    const isConverged = intervalLen <= tol;
    const keepRight = isMax ? f2 > f1 : f2 < f1;
    const decision = isConverged
      ? 'CONVERGED (b − a ≤ ε)'
      : isMax
        ? (keepRight ? 'f(x₂) > f(x₁) → [x₁, b]' : 'f(x₁) ≥ f(x₂) → [a, x₂]')
        : (keepRight ? 'f(x₂) < f(x₁) → [x₁, b]' : 'f(x₁) ≤ f(x₂) → [a, x₂]');

    iterations.push({
      iter,
      a: round(a, 5),
      b: round(b, 5),
      x1: round(x1, 5),
      x2: round(x2, 5),
      f1: round(f1, 5),
      f2: round(f2, 5),
      width: round(intervalLen, 5),
      decision,
    });

    if (isConverged) break;

    if (keepRight) {
      a = x1;
      x1 = x2;
      f1 = f2;
      x2 = a + phi * (b - a);
      f2 = evalF(x2);
    } else {
      b = x2;
      x2 = x1;
      f2 = f1;
      x1 = b - phi * (b - a);
      f1 = evalF(x1);
    }
  }

  const xOpt = (a + b) / 2;
  const fOpt = evalF(xOpt);

  const summary = {
    method: 'GOLDEN_SECTION',
    isMax,
    optimalX: round(xOpt, 5),
    optimalZ: round(fOpt, 5),
    finalInterval: [round(a, 5), round(b, 5)],
    iterationCount: iterations.length,
    iterations,
  };

  const steps = [
    {
      stepIndex: 1,
      type: 'GIVEN',
      title: 'Golden-Section Search Setup',
      description: `${isMax ? 'MAXIMIZE' : 'MINIMIZE'} f(x) = ${c3}x³ + ${c2}x² + ${c1}x + ${c0} ON [${lowerBound}, ${upperBound}] (ε = ${tol})`,
      method: 'GOLDEN_SECTION',
      isMax,
      coeffs: [c3, c2, c1, c0],
      lowerBound,
      upperBound,
      tolerance: tol,
    },
    {
      stepIndex: 2,
      type: 'GOLDEN_ITERATIONS',
      title: 'Interval Reduction Trace (φ = 0.61803)',
      description: `CONVERGED IN ${iterations.length} ITERATIONS TO INTERVAL WIDTH ≤ ${tol}`,
      iterations,
    },
    {
      stepIndex: 3,
      type: 'FINAL_ANSWER',
      title: 'Final Numerical Optimum',
      description: `x* ≈ ${summary.optimalX} · f(x*) ≈ ${summary.optimalZ}`,
      ...summary,
    },
  ];

  return { ...summary, steps };
}

/**
 * 5. Newton's Method for 1D Optimization (Taha / Hillier & Lieberman)
 * f(x) = c4 x^4 + c3 x^3 + c2 x^2 + c1 x + c0
 * x_{k+1} = x_k - f'(x_k) / f''(x_k)
 */
export function solveNewton1D({
  coeffs = [0, 0, -1, 6, 2], // [c4, c3, c2, c1, c0]
  x0 = 1,
  isMax = true,
  tolerance = 0.0001,
  maxIterations = 25,
}) {
  const [c4, c3, c2, c1, c0] = [0, 1, 2, 3, 4].map((i) => Number(coeffs?.[i] ?? 0));
  if (![c4, c3, c2, c1, c0].every(Number.isFinite)) {
    return { error: 'All polynomial coefficients must be valid finite numbers.' };
  }
  let x = Number(x0);
  if (!Number.isFinite(x)) {
    return { error: 'Initial point x₀ must be a valid finite number.' };
  }
  const tol = Math.max(1e-8, Number(tolerance) || 0.0001);
  const maxIter = Math.min(40, Math.max(1, Math.floor(Number(maxIterations) || 25)));

  const evalF = (v) => c4 * v ** 4 + c3 * v ** 3 + c2 * v ** 2 + c1 * v + c0;
  const evalD1 = (v) => 4 * c4 * v ** 3 + 3 * c3 * v ** 2 + 2 * c2 * v + c1;
  const evalD2 = (v) => 12 * c4 * v ** 2 + 6 * c3 * v + 2 * c2;

  const formatPoly1D = () => {
    const terms = [
      [c4, 'x⁴'],
      [c3, 'x³'],
      [c2, 'x²'],
      [c1, 'x'],
      [c0, ''],
    ];
    let out = '';
    for (const [val, sym] of terms) {
      if (val === 0 && sym !== '') continue;
      if (val === 0 && sym === '' && out !== '') continue;
      const absVal = Math.abs(val);
      const magStr = sym ? (absVal === 1 ? sym : `${absVal}${sym}`) : `${absVal}`;
      if (out === '') out = val < 0 ? `−${magStr}` : magStr;
      else out += val < 0 ? ` − ${magStr}` : ` + ${magStr}`;
    }
    return out || '0';
  };

  const iterations = [];
  let xOpt = x;
  let converged = false;

  for (let iter = 1; iter <= maxIter; iter++) {
    const fx = evalF(x);
    const dfx = evalD1(x);
    const d2fx = evalD2(x);

    if (Math.abs(d2fx) < 1e-10) {
      return {
        error:
          "Newton's method stalled: f''(x_k) ≈ 0 (inflection or linear region). Choose a different starting point x₀.",
      };
    }

    const xNext = x - dfx / d2fx;
    if (!Number.isFinite(xNext) || Math.abs(xNext) > 1e9) {
      return {
        error:
          "Newton's method diverged from x₀. Choose a starting point closer to the stationary point.",
      };
    }

    const stepDiff = Math.abs(xNext - x);
    iterations.push({
      iter,
      x: round(x, 6),
      fx: round(fx, 6),
      dfx: round(dfx, 6),
      d2fx: round(d2fx, 6),
      xNext: round(xNext, 6),
      stepDiff: round(stepDiff, 6),
    });

    if (Math.abs(dfx) <= tol || stepDiff <= tol) {
      xOpt = Math.abs(evalD1(xNext)) < Math.abs(dfx) ? xNext : x;
      converged = true;
      break;
    }

    x = xNext;
    xOpt = x;
  }

  const fOpt = evalF(xOpt);
  const d2Opt = evalD2(xOpt);
  let classification = "INCONCLUSIVE / INFLECTION (f''(x*) ≈ 0)";
  let matchesGoal = false;
  if (d2Opt < -1e-7) {
    classification = "LOCAL MAXIMUM (f''(x*) < 0)";
    matchesGoal = Boolean(isMax);
  } else if (d2Opt > 1e-7) {
    classification = "LOCAL MINIMUM (f''(x*) > 0)";
    matchesGoal = !isMax;
  }

  const concavityNote = matchesGoal
    ? `Second-order test confirms the converged point matches your ${isMax ? 'MAXIMIZE' : 'MINIMIZE'} objective.`
    : d2Opt < -1e-7
      ? "Note: Converged stationary point is a LOCAL MAXIMUM (f''(x*) < 0), which differs from your MINIMIZE request. Try another starting point x₀ or verify convexity."
      : d2Opt > 1e-7
        ? "Note: Converged stationary point is a LOCAL MINIMUM (f''(x*) > 0), which differs from your MAXIMIZE request. Try another starting point x₀ or verify concavity."
        : "Note: Second derivative is near zero at x*; higher-order derivative inspection is required.";

  const summary = {
    method: 'NEWTON_1D',
    isMax,
    optimalX: round(xOpt, 6),
    optimalZ: round(fOpt, 6),
    secondDerivAtOpt: round(d2Opt, 6),
    classification,
    concavityNote,
    matchesGoal,
    converged,
    iterationCount: iterations.length,
    iterations,
  };

  const steps = [
    {
      stepIndex: 1,
      type: 'GIVEN',
      title: "Newton's Method (1D Optimization) Setup",
      description: `${isMax ? 'MAXIMIZE' : 'MINIMIZE'} f(x) = ${formatPoly1D()} STARTING AT x₀ = ${round(Number(x0), 6)} (ε = ${tol})`,
      method: 'NEWTON_1D',
      isMax,
      coeffs: [c4, c3, c2, c1, c0],
      x0: Number(x0),
      tolerance: tol,
    },
    {
      stepIndex: 2,
      type: 'NEWTON_ITERATIONS',
      title: "Newton's Optimization Iterations (x_{k+1} = x_k − f'(x_k) / f''(x_k))",
      description: converged
        ? `CONVERGED IN ${iterations.length} ITERATION${iterations.length === 1 ? '' : 'S'} · ${classification}`
        : `STOPPED AT MAX ITERATIONS (${iterations.length}) · ${classification}`,
      iterations,
      secondDerivAtOpt: summary.secondDerivAtOpt,
      classification,
      concavityNote,
      matchesGoal,
      optimalX: summary.optimalX,
    },
    {
      stepIndex: 3,
      type: 'FINAL_ANSWER',
      title: "Final Newton's Method Optimum",
      description: `x* ≈ ${summary.optimalX} · f(x*) ≈ ${summary.optimalZ} · ${classification}`,
      ...summary,
    },
  ];

  return { ...summary, steps };
}

/**
 * 6. Multivariable Unconstrained Optimization (2D Stationary Points & Hessian Test)
 * f(x1, x2) = a x1^2 + b x2^2 + c x1 x2 + d x1 + e x2 + k
 */
export function solveUnconstrained2D({
  a = -1,
  b = -2,
  c = 1,
  d = 6,
  e = 8,
  k = 0,
  isMax = true,
}) {
  const A = toFraction(a);
  const B = toFraction(b);
  const C = toFraction(c);
  const D = toFraction(d);
  const E = toFraction(e);
  const K = toFraction(k);

  // Hessian H = [[2A, C], [C, 2B]]
  const h11 = A.mul(2);
  const h12 = C;
  const h22 = B.mul(2);
  const detH = h11.mul(h22).sub(C.mul(C));

  if (detH.isZero()) {
    return {
      error:
        'Singular Hessian (det(H) = 0): stationary system has no unique isolated point (degenerate ridge/valley). Adjust coefficients a, b, or c.',
    };
  }

  // Solve: 2A x1 + C x2 = -D  ;  C x1 + 2B x2 = -E
  const rhs1 = D.neg();
  const rhs2 = E.neg();
  const x1 = rhs1.mul(h22).sub(C.mul(rhs2)).div(detH);
  const x2 = h11.mul(rhs2).sub(rhs1.mul(C)).div(detH);
  const fx = A.mul(x1).mul(x1).add(B.mul(x2).mul(x2)).add(C.mul(x1).mul(x2)).add(D.mul(x1)).add(E.mul(x2)).add(K);

  const d1Num = h11.toNumber();
  const d2Num = detH.toNumber();

  let curvature;
  let classification;
  let isSaddle = false;
  let matchesGoal;

  if (d2Num > 0 && d1Num > 0) {
    curvature = 'STRICTLY CONVEX (H POSITIVE DEFINITE)';
    classification = 'STRICTLY CONVEX — UNIQUE GLOBAL MINIMUM';
    matchesGoal = !isMax;
  } else if (d2Num > 0 && d1Num < 0) {
    curvature = 'STRICTLY CONCAVE (H NEGATIVE DEFINITE)';
    classification = 'STRICTLY CONCAVE — UNIQUE GLOBAL MAXIMUM';
    matchesGoal = Boolean(isMax);
  } else {
    curvature = 'INDEFINITE (SADDLE)';
    classification = 'INDEFINITE — SADDLE POINT (NEITHER MAX NOR MIN)';
    isSaddle = true;
    matchesGoal = false;
  }

  const gradEq1 = `∂f/∂x₁ = ${h11.toDisplayString()}x₁ + (${C.toDisplayString()})x₂ + (${D.toDisplayString()}) = 0`;
  const gradEq2 = `∂f/∂x₂ = (${C.toDisplayString()})x₁ + ${h22.toDisplayString()}x₂ + (${E.toDisplayString()}) = 0`;

  const summary = {
    method: 'UNCONSTRAINED_HESSIAN',
    isMax,
    optimalX1: x1.toDisplayString(),
    optimalX2: x2.toDisplayString(),
    optimalZ: fx.toDisplayString(),
    optimalX1Numeric: round(x1.toNumber(), 6),
    optimalX2Numeric: round(x2.toNumber(), 6),
    optimalZNumeric: round(fx.toNumber(), 6),
    d1: h11.toDisplayString(),
    detH: detH.toDisplayString(),
    d1Numeric: round(d1Num, 4),
    detHNumeric: round(d2Num, 4),
    curvature,
    classification,
    isSaddle,
    matchesGoal,
  };

  const steps = [
    {
      stepIndex: 1,
      type: 'GIVEN',
      title: '2D Unconstrained Objective Function',
      description: `${isMax ? 'MAXIMIZE' : 'MINIMIZE'} f(x₁,x₂) = ${formatQuad2DObj(A.toNumber(), B.toNumber(), C.toNumber(), D.toNumber(), E.toNumber(), K.toNumber())}`,
      method: 'UNCONSTRAINED_HESSIAN',
      isMax,
      coeffs: { a: A.toDisplayString(), b: B.toDisplayString(), c: C.toDisplayString(), d: D.toDisplayString(), e: E.toDisplayString(), k: K.toDisplayString() },
    },
    {
      stepIndex: 2,
      type: 'GRADIENT_STATIONARY',
      title: 'First-Order Necessary Condition (∇f = 0)',
      description: `STATIONARY POINT (x₁*, x₂*) = (${summary.optimalX1}, ${summary.optimalX2})`,
      gradEq1,
      gradEq2,
      optimalX1: summary.optimalX1,
      optimalX2: summary.optimalX2,
      optimalZ: summary.optimalZ,
    },
    {
      stepIndex: 3,
      type: 'HESSIAN_CLASSIFICATION',
      title: 'Hessian Matrix & Second-Order Determinant Test',
      description: `D₁ = ${summary.d1}, D₂ = det(H) = ${summary.detH} · ${classification}`,
      hessian: [
        [h11.toDisplayString(), h12.toDisplayString()],
        [h12.toDisplayString(), h22.toDisplayString()],
      ],
      d1: summary.d1,
      detH: summary.detH,
      curvature,
      classification,
      isSaddle,
      matchesGoal,
    },
    {
      stepIndex: 4,
      type: 'FINAL_ANSWER',
      title: 'Stationary Point Classification & Value',
      description: `(x₁*, x₂*) = (${summary.optimalX1}, ${summary.optimalX2}) · f(x₁*, x₂*) = ${summary.optimalZ}`,
      ...summary,
    },
  ];

  return { ...summary, steps };
}

/**
 * 7. Steepest Ascent / Descent with Exact Quadratic Line Search (Taha / Hillier & Lieberman)
 * f(x1, x2) = a x1^2 + b x2^2 + c x1 x2 + d x1 + e x2 + k
 */
export function solveSteepestDescent({
  a = -1,
  b = -2,
  c = 0,
  d = 6,
  e = 8,
  k = 0,
  x1Init = 0,
  x2Init = 0,
  isMax = true,
  tolerance = 0.001,
  maxIterations = 20,
}) {
  const A = Number(a);
  const B = Number(b);
  const C = Number(c);
  const D = Number(d);
  const E = Number(e);
  const K = Number(k) || 0;
  let x1 = Number(x1Init);
  let x2 = Number(x2Init);
  const tol = Math.max(1e-7, Number(tolerance) || 0.001);
  const maxIter = Math.min(40, Math.max(1, Math.floor(Number(maxIterations) || 20)));

  if (![A, B, C, D, E, K, x1, x2].every(Number.isFinite)) {
    return { error: 'All objective coefficients and initial coordinates must be valid finite numbers.' };
  }

  const evalF = (u, v) => A * u * u + B * v * v + C * u * v + D * u + E * v + K;
  const evalGrad = (u, v) => [2 * A * u + C * v + D, 2 * B * v + C * u + E];

  const iterations = [];
  let converged = false;

  for (let iter = 1; iter <= maxIter; iter++) {
    const fx = evalF(x1, x2);
    const [g1, g2] = evalGrad(x1, x2);
    const gradNorm = Math.hypot(g1, g2);

    if (gradNorm <= tol) {
      iterations.push({
        iter,
        x1: round(x1, 5),
        x2: round(x2, 5),
        fx: round(fx, 5),
        g1: round(g1, 5),
        g2: round(g2, 5),
        gradNorm: round(gradNorm, 5),
        stepSize: 0,
        nextX1: round(x1, 5),
        nextX2: round(x2, 5),
      });
      converged = true;
      break;
    }

    const d1 = isMax ? g1 : -g1;
    const d2 = isMax ? g2 : -g2;
    const dHd = 2 * A * d1 * d1 + 2 * C * d1 * d2 + 2 * B * d2 * d2;

    if ((isMax && dHd >= -1e-10) || (!isMax && dHd <= 1e-10)) {
      return {
        error:
          'Unbounded along steepest direction: objective lacks required concavity/convexity along ∇f.',
      };
    }

    const gDotD = g1 * d1 + g2 * d2;
    const tStar = -gDotD / dHd;
    const nextX1 = x1 + tStar * d1;
    const nextX2 = x2 + tStar * d2;

    iterations.push({
      iter,
      x1: round(x1, 5),
      x2: round(x2, 5),
      fx: round(fx, 5),
      g1: round(g1, 5),
      g2: round(g2, 5),
      gradNorm: round(gradNorm, 5),
      stepSize: round(tStar, 5),
      nextX1: round(nextX1, 5),
      nextX2: round(nextX2, 5),
    });

    x1 = nextX1;
    x2 = nextX2;

    const [ng1, ng2] = evalGrad(x1, x2);
    if (Math.hypot(ng1, ng2) <= tol) {
      converged = true;
      break;
    }
  }

  const optimalZ = evalF(x1, x2);
  const [finalG1, finalG2] = evalGrad(x1, x2);
  const finalGradNorm = Math.hypot(finalG1, finalG2);
  const directionLabel = isMax ? 'STEEPEST ASCENT (+∇f)' : 'STEEPEST DESCENT (−∇f)';

  const summary = {
    method: 'STEEPEST_DESCENT',
    isMax,
    directionLabel,
    optimalX1: round(x1, 5),
    optimalX2: round(x2, 5),
    optimalZ: round(optimalZ, 5),
    finalGradNorm: round(finalGradNorm, 6),
    converged,
    iterationCount: iterations.length,
    iterations,
  };

  const steps = [
    {
      stepIndex: 1,
      type: 'GIVEN',
      title: `${isMax ? 'Steepest Ascent' : 'Steepest Descent'} Setup`,
      description: `${isMax ? 'MAXIMIZE' : 'MINIMIZE'} f(x₁,x₂) = ${formatQuad2DObj(A, B, C, D, E, K)} FROM (${round(Number(x1Init), 4)}, ${round(Number(x2Init), 4)})`,
      method: 'STEEPEST_DESCENT',
      isMax,
      coeffs: { a: A, b: B, c: C, d: D, e: E, k: K },
      x1Init: Number(x1Init),
      x2Init: Number(x2Init),
      tolerance: tol,
    },
    {
      stepIndex: 2,
      type: 'STEEPEST_ITERATIONS',
      title: `${directionLabel} Iterations (Exact Quadratic Line Search)`,
      description: converged
        ? `CONVERGED IN ${iterations.length} ITERATION${iterations.length === 1 ? '' : 'S'} (‖∇f‖ = ${round(finalGradNorm, 6)} ≤ ${tol})`
        : `STOPPED AT ${iterations.length} ITERATIONS (‖∇f‖ = ${round(finalGradNorm, 6)})`,
      isMax,
      directionLabel,
      iterations,
      finalGradNorm: summary.finalGradNorm,
    },
    {
      stepIndex: 3,
      type: 'FINAL_ANSWER',
      title: `Final ${isMax ? 'Steepest Ascent' : 'Steepest Descent'} Optimum`,
      description: `(x₁*, x₂*) ≈ (${summary.optimalX1}, ${summary.optimalX2}) · f* ≈ ${summary.optimalZ}`,
      ...summary,
    },
  ];

  return { ...summary, steps };
}
