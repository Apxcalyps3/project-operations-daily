import React from 'react';
import OR2ResultsShell from './OR2ResultsShell';
import { FractionValue } from '../SimplexTableau';
import { exportModelToJSON, exportNLPToCSV } from '../../../services/exportService';
import MathText from '../../common/MathText';
import MathFormula from '../../common/MathFormula';

const METHOD_LABELS = {
  GOLDEN_SECTION: 'Golden Section Search (1D Line Search)',
  NEWTON_1D: "Newton's Method (1D Optimization)",
  PARABOLIC_1D: '1D Parabolic Vertex Optimization',
  UNCONSTRAINED_HESSIAN: 'Stationary Points & Hessian Determinant Test',
  STEEPEST_DESCENT: 'Steepest Ascent / Descent (Exact Line Search)',
  PARABOLIC_2D_KKT: '2D Quadratic KKT (Inequality Constraints)',
  LAGRANGE: 'Lagrange Multipliers (Equality Constraint)',
};

const NonlinearProgrammingResults = ({ results, onReset }) => {
  return (
    <OR2ResultsShell
      results={results}
      onReset={onReset}
      onExportJSON={() => exportModelToJSON(results, 'nlp_solution')}
      onExportCSV={() => exportNLPToCSV(results, 'nlp_solution')}
      renderStep={(step) => {
        if (step.type === 'GIVEN') {
          return (
            <div className="solver-info-box">
              <div><strong>METHOD:</strong> {METHOD_LABELS[step.method] || step.method} ({step.isMax ? 'MAXIMIZE' : 'MINIMIZE'})</div>
              <div><MathText text={step.description} /></div>
              {step.constraints && step.constraints.length > 0 && (
                <div>
                  <strong>CONSTRAINTS:</strong>{' '}
                  {step.constraints.map((c) => `${c.coefficients[0]}x₁ + ${c.coefficients[1]}x₂ ${c.relation} ${c.rhs}`).join(' · ')}
                </div>
              )}
            </div>
          );
        }

        if (step.type === 'CALCULUS_STATIONARY') {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="solver-info-box">
                <div><strong>VERTEX:</strong> x = <FractionValue value={step.vertexX} />, f(x) = <FractionValue value={step.vertexF} /></div>
                <div><strong>CURVATURE TEST:</strong> f&apos;&apos;(x) = <FractionValue value={step.secondDeriv} /> → {step.concavity}</div>
              </div>
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  <thead><tr><th>CANDIDATE POINT</th><th>x</th><th>f(x)</th></tr></thead>
                  <tbody>
                    {step.candidates.map((cd, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 700 }}>{cd.point}</td>
                        <td><FractionValue value={cd.x} /></td>
                        <td><FractionValue value={cd.fx} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (step.type === 'NEWTON_ITERATIONS') {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="solver-info-box">
                <div><strong>UPDATE RULE:</strong> <MathFormula text="x_{k+1} = x_k − \frac{f'(x_k)}{f''(x_k)}" /></div>
                <div><strong>2ND-ORDER CHECK:</strong> f&apos;&apos;(x*) = <FractionValue value={step.secondDerivAtOpt} /> → {step.classification}</div>
                <div style={{ fontSize: '0.82rem', color: step.matchesGoal ? 'var(--neon)' : 'var(--text-dim)' }}>
                  {step.concavityNote}
                </div>
              </div>
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  <thead>
                    <tr>
                      <th>k</th>
                      <th>xₖ</th>
                      <th>f(xₖ)</th>
                      <th>f&apos;(xₖ)</th>
                      <th>f&apos;&apos;(xₖ)</th>
                      <th>xₖ₊₁</th>
                      <th>|Δx|</th>
                    </tr>
                  </thead>
                  <tbody>
                    {step.iterations.map((it) => (
                      <tr key={it.iter}>
                        <td>{it.iter}</td>
                        <td><FractionValue value={it.x} /></td>
                        <td><FractionValue value={it.fx} /></td>
                        <td><FractionValue value={it.dfx} /></td>
                        <td><FractionValue value={it.d2fx} /></td>
                        <td><FractionValue value={it.xNext} /></td>
                        <td><FractionValue value={it.stepDiff} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (step.type === 'GRADIENT_STATIONARY') {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="solver-info-box">
                <div><strong>FIRST-ORDER CONDITION:</strong> <MathFormula text="∇f(x_1, x_2) = 0" /></div>
                <div><MathText text={step.gradEq1} /></div>
                <div><MathText text={step.gradEq2} /></div>
              </div>
              <div className="solver-card-elevated" style={{ padding: '12px 16px' }}>
                <strong>STATIONARY POINT:</strong> (x₁*, x₂*) = (<FractionValue value={step.optimalX1} />, <FractionValue value={step.optimalX2} />) · f(x₁*, x₂*) = <FractionValue value={step.optimalZ} />
              </div>
            </div>
          );
        }

        if (step.type === 'HESSIAN_CLASSIFICATION') {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="solver-info-box">
                <div><strong>CURVATURE CLASSIFICATION:</strong> {step.classification || step.curvature}</div>
                {step.d1 !== undefined && (
                  <div><strong>LEADING MINOR D₁ = H₁₁:</strong> <FractionValue value={step.d1} /></div>
                )}
                <div><strong>HESSIAN DETERMINANT D₂ = det(H):</strong> <FractionValue value={step.detH} /></div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                  <MathFormula text="det(H) = H_{11}·H_{22} − (H_{12})^{2}  ;  D_2 > 0, D_1 > 0 ⇒ Min  ;  D_2 > 0, D_1 < 0 ⇒ Max  ;  D_2 < 0 ⇒ Saddle" />
                </div>
              </div>
              {Array.isArray(step.hessian) && (
                <div className="solver-table-wrapper">
                  <table className="solver-table-full">
                    <thead>
                      <tr><th>H(x₁, x₂)</th><th>∂/∂x₁</th><th>∂/∂x₂</th></tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ fontWeight: 700 }}>∂f/∂x₁</td>
                        <td><FractionValue value={step.hessian[0][0]} /></td>
                        <td><FractionValue value={step.hessian[0][1]} /></td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 700 }}>∂f/∂x₂</td>
                        <td><FractionValue value={step.hessian[1][0]} /></td>
                        <td><FractionValue value={step.hessian[1][1]} /></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        }

        if (step.type === 'STEEPEST_ITERATIONS') {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="solver-info-box">
                <div><strong>STEP RULE:</strong> <MathFormula text="x^{(k+1)} = x^{(k)} ± t_k^{*} ∇f(x^{(k)})  ;  t_k^{*} = −\frac{g_k · d_k}{d_k^{T} H d_k}" /></div>
                <div><strong>DIRECTION:</strong> {step.directionLabel} · <strong>FINAL ‖∇f‖:</strong> <FractionValue value={step.finalGradNorm} /></div>
              </div>
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  <thead>
                    <tr>
                      <th>k</th>
                      <th>x₁</th>
                      <th>x₂</th>
                      <th>f(x)</th>
                      <th>∇f = (g₁, g₂)</th>
                      <th>‖∇f‖</th>
                      <th>tₖ*</th>
                      <th>x_next</th>
                    </tr>
                  </thead>
                  <tbody>
                    {step.iterations.map((it) => (
                      <tr key={it.iter}>
                        <td>{it.iter}</td>
                        <td><FractionValue value={it.x1} /></td>
                        <td><FractionValue value={it.x2} /></td>
                        <td><FractionValue value={it.fx} /></td>
                        <td>(<FractionValue value={it.g1} />, <FractionValue value={it.g2} />)</td>
                        <td><FractionValue value={it.gradNorm} /></td>
                        <td><FractionValue value={it.stepSize} /></td>
                        <td>(<FractionValue value={it.nextX1} />, <FractionValue value={it.nextX2} />)</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (step.type === 'KKT_ENUMERATION') {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {step.slacknessSummary && (
                <div className="solver-info-box">
                  <MathFormula text="∇f(x*) = ∑ λ_i ∇g_i(x*)  ;  g_i(x*) ≤ r_i  ;  λ_i ≥ 0  ;  λ_i (g_i(x*) − r_i) = 0" />
                </div>
              )}
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  <thead>
                    <tr><th>ACTIVE SET</th><th>x₁</th><th>x₂</th><th>f(x₁, x₂)</th><th>MULTIPLIERS</th><th>PRIMAL</th><th>KKT</th></tr>
                  </thead>
                  <tbody>
                    {step.kktCandidates.map((pt, idx) => (
                      <tr key={idx} style={pt.kktValid ? { background: 'var(--surface-highlight)', fontWeight: 700 } : undefined}>
                        <td>{pt.activeSet}</td>
                        <td><FractionValue value={pt.x1} /></td>
                        <td><FractionValue value={pt.x2} /></td>
                        <td><FractionValue value={pt.fx} /></td>
                        <td>{pt.lambdas?.join(', ') || '—'}</td>
                        <td>{pt.primalFeasible ? 'YES' : 'NO'}</td>
                        <td>{pt.kktValid ? '✔ VALID' : 'NO'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (step.type === 'LAGRANGE_KKT') {
          return (
            <div className="solver-info-box" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {step.eq1 && <div><MathText text={step.eq1} /></div>}
              {step.eq2 && <div><MathText text={step.eq2} /></div>}
              {step.eq3 && <div><MathText text={step.eq3} /></div>}
              <div><strong>STATIONARY POINT:</strong> (x₁*, x₂*) = (<FractionValue value={step.optimalX1} />, <FractionValue value={step.optimalX2} />)</div>
              <div><strong>LAGRANGE MULTIPLIER (λ*):</strong> <FractionValue value={step.lambda} /></div>
              <div><strong>BORDERED HESSIAN |H̄|:</strong> <FractionValue value={step.borderedDet} /> → {step.nature}</div>
            </div>
          );
        }

        if (step.type === 'GOLDEN_ITERATIONS') {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="solver-info-box">
                <MathFormula text="φ = \frac{\sqrt{5} − 1}{2} ≈ 0.61803  ;  x_1 = b − φ(b − a),  x_2 = a + φ(b − a)" />
              </div>
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  <thead>
                    <tr><th>ITER</th><th>a</th><th>b</th><th>x₁</th><th>x₂</th><th>f(x₁)</th><th>f(x₂)</th><th>WIDTH</th><th>DECISION</th></tr>
                  </thead>
                  <tbody>
                    {step.iterations.map((it) => (
                      <tr key={it.iter}>
                        <td>{it.iter}</td>
                        <td><FractionValue value={it.a} /></td>
                        <td><FractionValue value={it.b} /></td>
                        <td><FractionValue value={it.x1} /></td>
                        <td><FractionValue value={it.x2} /></td>
                        <td><FractionValue value={it.f1} /></td>
                        <td><FractionValue value={it.f2} /></td>
                        <td><FractionValue value={it.width} /></td>
                        <td style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{it.decision || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        // FINAL_ANSWER
        return (
          <div className="solver-card-elevated" style={{ padding: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '12px' }}>
            {step.optimalX !== undefined && <div><strong>OPTIMAL x*:</strong> <FractionValue value={step.optimalX} /></div>}
            {step.optimalX1 !== undefined && <div><strong>OPTIMAL x₁*:</strong> <FractionValue value={step.optimalX1} /></div>}
            {step.optimalX2 !== undefined && <div><strong>OPTIMAL x₂*:</strong> <FractionValue value={step.optimalX2} /></div>}
            {step.lambda !== undefined && <div><strong>MULTIPLIER λ*:</strong> <FractionValue value={step.lambda} /></div>}
            <div><strong>OPTIMAL f*:</strong> <FractionValue value={step.optimalZ} /></div>
            {step.detH !== undefined && <div><strong>det(H):</strong> <FractionValue value={step.detH} /></div>}
            {step.classification && <div><strong>CLASSIFICATION:</strong> {step.classification}</div>}
            {step.activeSet && <div><strong>ACTIVE SET:</strong> {step.activeSet}</div>}
            {step.iterationCount !== undefined && <div><strong>ITERATIONS:</strong> {step.iterationCount}</div>}
          </div>
        );
      }}
    />
  );
};

export default NonlinearProgrammingResults;
