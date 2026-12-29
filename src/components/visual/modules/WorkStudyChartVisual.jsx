import React, { useState, useMemo } from 'react';
import VisualEditorLayout from '../VisualEditorLayout';
import DiagramCanvas from '../DiagramCanvas';
import { RetroChip } from '../../common/ui';
import { solveLearningCurve } from '../../../services/ergo/timeStudyEngine';
import { solveTwoHandBalance } from '../../../services/ergo/motionStudyEngine';

const DEFAULT_TWO_HAND = [
  { id: '1', leftDesc: 'Reach & grasp', leftTime: 1.8, leftType: 'WORK', rightDesc: 'Wait', rightTime: 1.8, rightType: 'IDLE' },
  { id: '2', leftDesc: 'Hold base', leftTime: 2.2, leftType: 'IDLE', rightDesc: 'Insert bolt', rightTime: 2.2, rightType: 'WORK' },
  { id: '3', leftDesc: 'Move assembly', leftTime: 1.5, leftType: 'WORK', rightDesc: 'Move to bin', rightTime: 1.5, rightType: 'WORK' },
  { id: '4', leftDesc: 'Release', leftTime: 0.5, leftType: 'WORK', rightDesc: 'Grasp bolt', rightTime: 0.5, rightType: 'WORK' },
];

const WorkStudyChartVisual = () => {
  const [mode, setMode] = useState('LEARNING_CURVE');
  const [firstUnitTime, setFirstUnitTime] = useState(120);
  const [learningRatePct, setLearningRatePct] = useState(80);
  const [targetUnit, setTargetUnit] = useState(10);
  const [elements, setElements] = useState(DEFAULT_TWO_HAND);
  const [importError, setImportError] = useState('');

  const lcRes = useMemo(
    () => solveLearningCurve({ firstUnitTime, learningRatePct, targetUnit }),
    [firstUnitTime, learningRatePct, targetUnit]
  );
  const thRes = useMemo(() => solveTwoHandBalance({ elements }), [elements]);

  const cfg =
    mode === 'TWO_HAND'
      ? { mode: 'TWO_HAND', elements }
      : { mode: 'LEARNING_CURVE', firstUnitTime, learningRatePct, targetUnit };

  const handleImportConfig = (imported) => {
    setImportError('');
    const c = imported?.kind === 'VISUAL_CONFIG' ? imported.config : imported?.payload;
    if (!c || typeof c !== 'object') {
      setImportError('Invalid Work Study visual config.');
      return;
    }
    if (c.mode === 'TWO_HAND') {
      setMode('TWO_HAND');
      if (Array.isArray(c.elements)) setElements(c.elements);
    } else {
      setMode('LEARNING_CURVE');
      if (c.firstUnitTime !== undefined) setFirstUnitTime(Number(c.firstUnitTime));
      if (c.learningRatePct !== undefined) setLearningRatePct(Number(c.learningRatePct));
      if (c.targetUnit !== undefined) setTargetUnit(Number(c.targetUnit));
    }
  };

  const renderSvg = () => {
    const W = 820;
    const H = 400;
    const padL = 74;
    const padR = 40;
    const padT = 68;
    const padB = 58;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    if (mode === 'TWO_HAND') {
      if (thRes?.error) {
        return <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}><text x={W / 2} y={H / 2} textAnchor="middle" fill="var(--viz-critical)">{thRes.error}</text></svg>;
      }
      const total = Math.max(0.1, thRes.cycleTime);
      let cursor = 0;
      const sx = (t) => padL + (t / total) * plotW;
      return (
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
          <text x={padL} y={34} fill="var(--viz-axis)" fontSize="18" fontWeight="800">
            Two-Handed (Left / Right Hand) Motion Balance Chart
          </text>
          <text x={padL} y={54} fill="var(--text-dim)" fontSize="13">
            Cycle Time = {thRes.cycleTime} s · Balance Efficiency = {thRes.balanceEfficiencyPct}% · Delay = {thRes.balanceDelayPct}%
          </text>
          <text x={padL} y={118} fill="var(--viz-axis)" fontSize="14" fontWeight="800">LEFT HAND ({thRes.leftUtilPct}%)</text>
          <text x={padL} y={238} fill="var(--viz-axis)" fontSize="14" fontWeight="800">RIGHT HAND ({thRes.rightUtilPct}%)</text>
          {thRes.elements.map((el) => {
            const x = sx(cursor);
            const w = Math.max(6, sx(cursor + el.stepDur) - x);
            const lw = Math.max(4, sx(cursor + el.leftTime) - x);
            const rw = Math.max(4, sx(cursor + el.rightTime) - x);
            cursor += el.stepDur;
            return (
              <g key={el.idx}>
                <rect x={x} y={130} width={lw} height={52} rx="4" fill={el.leftType === 'WORK' ? 'rgba(74,222,128,0.45)' : 'rgba(245,158,11,0.32)'} stroke={el.leftType === 'WORK' ? 'var(--viz-series-1)' : 'var(--viz-warning)'} strokeWidth="2" />
                <text x={x + lw / 2} y={160} textAnchor="middle" fill="var(--viz-axis)" fontSize="11" fontWeight="700">{el.leftType === 'WORK' ? el.leftTime + 's' : 'HOLD'}</text>
                <rect x={x} y={250} width={rw} height={52} rx="4" fill={el.rightType === 'WORK' ? 'rgba(74,222,128,0.45)' : 'rgba(245,158,11,0.32)'} stroke={el.rightType === 'WORK' ? 'var(--viz-series-1)' : 'var(--viz-warning)'} strokeWidth="2" />
                <text x={x + rw / 2} y={280} textAnchor="middle" fill="var(--viz-axis)" fontSize="11" fontWeight="700">{el.rightType === 'WORK' ? el.rightTime + 's' : 'IDLE'}</text>
                <line x1={x + w} y1={122} x2={x + w} y2={312} stroke="var(--viz-grid-major)" strokeDasharray="4 4" />
              </g>
            );
          })}
          <text x={padL + plotW / 2} y={356} textAnchor="middle" fill="var(--viz-axis)" fontSize="13" fontWeight="700">
            Elapsed Cycle Time (0 → {thRes.cycleTime} s)
          </text>
        </svg>
      );
    }

    const maxN = Math.max(16, Number(targetUnit) + 4);
    const b = lcRes.b || Math.log(0.8) / Math.log(2);
    const unitPts = [];
    const avgPts = [];
    let cum = 0;
    for (let i = 1; i <= maxN; i += 1) {
      const t = Number(firstUnitTime) * Math.pow(i, b);
      cum += t;
      unitPts.push({ x: i, y: t });
      avgPts.push({ x: i, y: cum / i });
    }
    const maxY = Math.max(1, Number(firstUnitTime)) * 1.1;
    const sx = (x) => padL + ((x - 1) / Math.max(1, maxN - 1)) * plotW;
    const sy = (y) => padT + plotH - (y / maxY) * plotH;
    const unitPath = unitPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
    const avgPath = avgPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');

    return (
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <text x={padL} y={34} fill="var(--viz-axis)" fontSize="18" fontWeight="800">
          Wright&apos;s Learning Curve ({learningRatePct}%) — Tₙ = T₁ · nᵇ
        </text>
        <text x={padL} y={54} fill="var(--text-dim)" fontSize="13">
          b = {lcRes.b} · T{targetUnit} = {lcRes.unitTime} · Cum Avg = {lcRes.cumulativeAvgTime}
        </text>
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="var(--viz-axis)" strokeWidth="2" />
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="var(--viz-axis)" strokeWidth="2" />
        <path d={avgPath} fill="none" stroke="var(--viz-warning)" strokeWidth="2.5" strokeDasharray="6 4" />
        <path d={unitPath} fill="none" stroke="var(--viz-series-1)" strokeWidth="3.5" />
        <circle cx={sx(targetUnit)} cy={sy(lcRes.unitTime || 0)} r="8" fill="var(--viz-optimal)" stroke="var(--viz-bg)" strokeWidth="2" />
        <text x={sx(targetUnit) + 10} y={sy(lcRes.unitTime || 0) - 8} fill="var(--viz-optimal)" fontSize="13" fontWeight="800">
          Unit {targetUnit}: {lcRes.unitTime}
        </text>
        <text x={padL + plotW / 2} y={H - 16} textAnchor="middle" fill="var(--viz-axis)" fontSize="13" fontWeight="700">
          Unit Number (n)
        </text>
        <text x={22} y={padT + plotH / 2} textAnchor="middle" transform={`rotate(-90 22 ${padT + plotH / 2})`} fill="var(--viz-axis)" fontSize="13" fontWeight="700">
          Time per Unit
        </text>
      </svg>
    );
  };

  return (
    <VisualEditorLayout
      controlsTitle="WORK STUDY PARAMS"
      errorMsg={importError}
      controlsContent={
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <RetroChip active={mode === 'LEARNING_CURVE'} onClick={() => setMode('LEARNING_CURVE')}>LEARNING</RetroChip>
            <RetroChip active={mode === 'TWO_HAND'} onClick={() => setMode('TWO_HAND')}>2-HAND</RetroChip>
          </div>
          {mode === 'LEARNING_CURVE' ? (
            <>
              <label>First Unit T₁<input type="number" className="pill-input" style={{ width: '100%' }} value={firstUnitTime} onChange={(e) => setFirstUnitTime(Number(e.target.value))} /></label>
              <label>Learning Rate (%)<input type="number" min="1" max="140" className="pill-input" style={{ width: '100%' }} value={learningRatePct} onChange={(e) => setLearningRatePct(Number(e.target.value))} /></label>
              <label>Target Unit (n)<input type="number" min="1" max="200" className="pill-input" style={{ width: '100%' }} value={targetUnit} onChange={(e) => setTargetUnit(Number(e.target.value))} /></label>
            </>
          ) : (
            <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)' }}>
              Plug any Two-Handed Balance operation from Motion Study Solver or Quizzer to visualize Left vs Right utilization.
            </div>
          )}
        </div>
      }
      canvasContent={
        <DiagramCanvas
          moduleId="work-study-chart"
          title="MOTION BALANCE & LEARNING CURVE"
          exportPrefix="work_study_chart"
          viewBoxWidth={820}
          viewBoxHeight={400}
          configData={cfg}
          metrics={
            mode === 'TWO_HAND'
              ? [
                  { label: 'EFF', value: `${thRes.balanceEfficiencyPct}%` },
                  { label: 'CYCLE', value: `${thRes.cycleTime} s` },
                ]
              : [
                  { label: `T${targetUnit}`, value: `${lcRes.unitTime}` },
                  { label: 'AVG', value: `${lcRes.cumulativeAvgTime}` },
                ]
          }
          onImportConfig={handleImportConfig}
          onImportError={setImportError}
        >
          {renderSvg()}
        </DiagramCanvas>
      }
    />
  );
};

export default WorkStudyChartVisual;
