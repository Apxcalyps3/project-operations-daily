import React, { useState, useMemo } from 'react';
import VisualEditorLayout from '../VisualEditorLayout';
import DiagramCanvas from '../DiagramCanvas';
import { RetroChip, RetroField, RetroInput } from '../../common/ui';
import { solveNasaTlx, NASA_TLX_DIMENSIONS } from '../../../services/ergo/cognitiveErgoEngine';
import { solveAnthropometry } from '../../../services/ergo/physicalErgoEngine';

const DEFAULT_RATINGS = { mental: 75, physical: 30, temporal: 65, performance: 40, effort: 70, frustration: 50 };
const DEFAULT_WEIGHTS = { mental: 4, physical: 1, temporal: 3, performance: 2, effort: 3, frustration: 2 };

const NasaTlxVisual = () => {
  const [mode, setMode] = useState('NASA_TLX');
  const [ratings, setRatings] = useState(DEFAULT_RATINGS);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [mean, setMean] = useState(170);
  const [stdDev, setStdDev] = useState(7.2);
  const [percentile, setPercentile] = useState(95);
  const [importError, setImportError] = useState('');

  const tlxRes = useMemo(() => solveNasaTlx({ modeType: 'WEIGHTED', ratings, weights }), [ratings, weights]);
  const anthroRes = useMemo(() => solveAnthropometry({ mean, stdDev, percentile, designType: percentile <= 50 ? 'REACH' : 'CLEARANCE' }), [mean, stdDev, percentile]);

  const cfg = mode === 'ANTHROPOMETRY'
    ? { mode: 'ANTHROPOMETRY', mean, stdDev, percentile }
    : { mode: 'NASA_TLX', ratings, weights };

  const handleImportConfig = (imported) => {
    setImportError('');
    const c = imported?.kind === 'VISUAL_CONFIG' ? imported.config : imported?.payload;
    if (!c || typeof c !== 'object') {
      setImportError('Invalid NASA-TLX / Anthropometry config.');
      return;
    }
    if (c.mode === 'ANTHROPOMETRY') {
      setMode('ANTHROPOMETRY');
      if (c.mean !== undefined) setMean(Number(c.mean));
      if (c.stdDev !== undefined) setStdDev(Number(c.stdDev));
      if (c.percentile !== undefined) setPercentile(Number(c.percentile));
    } else {
      setMode('NASA_TLX');
      if (c.ratings) setRatings({ ...DEFAULT_RATINGS, ...Object.fromEntries(Object.entries(c.ratings).map(([k, v]) => [k, Number(v)])) });
      if (c.weights) setWeights({ ...DEFAULT_WEIGHTS, ...Object.fromEntries(Object.entries(c.weights).map(([k, v]) => [k, Number(v)])) });
    }
  };

  const renderSvg = () => {
    const W = 820;
    const H = 420;
    if (mode === 'ANTHROPOMETRY') {
      const padL = 70;
      const padR = 40;
      const padT = 70;
      const padB = 60;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const mu = Number(mean) || 170;
      const sd = Math.max(0.1, Number(stdDev) || 7.2);
      const minX = mu - 3.5 * sd;
      const maxX = mu + 3.5 * sd;
      const sx = (x) => padL + ((x - minX) / (maxX - minX)) * plotW;
      const pdf = (x) => Math.exp(-0.5 * ((x - mu) / sd) ** 2);
      const sy = (y) => padT + plotH - y * (plotH * 0.92);

      const pts = [];
      for (let i = 0; i <= 100; i += 1) {
        const x = minX + (i / 100) * (maxX - minX);
        pts.push({ x, y: pdf(x) });
      }
      const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
      const shadePts = pts.filter((p) => p.x >= anthroRes.p5 && p.x <= anthroRes.p95);
      const shadeD = shadePts.length > 1
        ? `M ${sx(shadePts[0].x).toFixed(1)} ${padT + plotH} ` + shadePts.map((p) => `L ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ') + ` L ${sx(shadePts[shadePts.length - 1].x).toFixed(1)} ${padT + plotH} Z`
        : '';

      return (
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
          <text x={padL} y={36} fill="var(--viz-axis)" fontSize="18" fontWeight="800">
            Anthropometry Normal Distribution (P5–P95 Shaded)
          </text>
          <text x={padL} y={56} fill="var(--text-dim)" fontSize="13">
            μ = {mu} · σ = {sd} · P5 = {anthroRes.p5} · P95 = {anthroRes.p95} · Target P{percentile} = {anthroRes.value}
          </text>
          {shadeD && <path d={shadeD} fill="rgba(74,222,128,0.22)" stroke="none" />}
          <path d={lineD} fill="none" stroke="var(--viz-series-1)" strokeWidth="3.5" />
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="var(--viz-axis)" strokeWidth="2" />
          <line x1={sx(mu)} y1={padT} x2={sx(mu)} y2={padT + plotH} stroke="var(--viz-grid-major)" strokeDasharray="5 5" />
          <line x1={sx(anthroRes.value)} y1={padT + 14} x2={sx(anthroRes.value)} y2={padT + plotH} stroke="var(--viz-optimal)" strokeWidth="2.5" strokeDasharray="6 4" />
          <text x={sx(anthroRes.value)} y={padT + 8} textAnchor="middle" fill="var(--viz-optimal)" fontSize="12" fontWeight="800">
            P{percentile}: {anthroRes.value}
          </text>
          <text x={sx(anthroRes.p5)} y={padT + plotH + 20} textAnchor="middle" fill="var(--text-dim)" fontSize="11" fontWeight="700">P5 ({anthroRes.p5})</text>
          <text x={sx(mu)} y={padT + plotH + 20} textAnchor="middle" fill="var(--viz-axis)" fontSize="11" fontWeight="700">μ ({mu})</text>
          <text x={sx(anthroRes.p95)} y={padT + plotH + 20} textAnchor="middle" fill="var(--text-dim)" fontSize="11" fontWeight="700">P95 ({anthroRes.p95})</text>
        </svg>
      );
    }

    const startX = 64;
    const baseY = 300;
    const chartH = 200;
    const barW = 86;
    const gap = 28;
    const colorFor = (val) => (val >= 75 ? 'var(--viz-critical)' : val >= 50 ? 'var(--viz-warning)' : 'var(--viz-series-1)');

    return (
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <text x={startX} y={36} fill="var(--viz-axis)" fontSize="18" fontWeight="800">
          NASA-TLX 6-Dimension Workload Profile (0 – 100)
        </text>
        <text x={startX} y={56} fill="var(--text-dim)" fontSize="13">
          Weighted TLX = {tlxRes.weightedScore} · Raw TLX = {tlxRes.rawScore} · {tlxRes.band}
        </text>
        <line x1={startX - 10} y1={baseY - chartH} x2={startX + 6 * (barW + gap)} y2={baseY - chartH} stroke="var(--viz-grid-major)" strokeDasharray="6 4" />
        <line x1={startX - 10} y1={baseY - chartH / 2} x2={startX + 6 * (barW + gap)} y2={baseY - chartH / 2} stroke="var(--viz-grid-major)" strokeDasharray="4 6" />
        <line x1={startX - 10} y1={baseY} x2={startX + 6 * (barW + gap)} y2={baseY} stroke="var(--viz-axis)" strokeWidth="2" />

        {tlxRes.dimensions.map((d, i) => {
          const x = startX + i * (barW + gap);
          const h = Math.max(2, (d.rating / 100) * chartH);
          const col = colorFor(d.rating);
          return (
            <g key={d.key}>
              <rect x={x} y={baseY - h} width={barW} height={h} rx="6" fill={col} fillOpacity="0.68" stroke={col} strokeWidth="2" />
              <text x={x + barW / 2} y={baseY - h - 8} textAnchor="middle" fill="var(--viz-axis)" fontSize="13" fontWeight="800">{d.rating}</text>
              <text x={x + barW / 2} y={baseY + 20} textAnchor="middle" fill="var(--viz-axis)" fontSize="11" fontWeight="800">{d.label.split(' ')[0].toUpperCase()}</text>
              <text x={x + barW / 2} y={baseY + 36} textAnchor="middle" fill="var(--text-dim)" fontSize="10">w={d.weight} ({d.pctShare}%)</text>
            </g>
          );
        })}

        <g transform={`translate(${startX}, 362)`}>
          <rect x={0} y={0} width={660} height={20} rx="10" fill="var(--viz-surface)" stroke="var(--viz-grid-major)" />
          <rect x={0} y={0} width={Math.min(660, (tlxRes.weightedScore / 100) * 660)} height={20} rx="10" fill={colorFor(tlxRes.weightedScore)} fillOpacity="0.72" />
          <text x={0} y={-8} fill="var(--viz-axis)" fontSize="12" fontWeight="800">WEIGHTED SCORE: {tlxRes.weightedScore} / 100</text>
          <text x={660} y={-8} textAnchor="end" fill="var(--text-dim)" fontSize="12" fontWeight="700">RAW MEAN: {tlxRes.rawScore}</text>
        </g>
      </svg>
    );
  };

  return (
    <VisualEditorLayout
      controlsTitle={mode === 'ANTHROPOMETRY' ? 'ANTHROPOMETRY PARAMS' : 'NASA-TLX RATINGS'}
      errorMsg={importError}
      controlsContent={
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <RetroChip active={mode === 'NASA_TLX'} onClick={() => setMode('NASA_TLX')}>NASA-TLX</RetroChip>
            <RetroChip active={mode === 'ANTHROPOMETRY'} onClick={() => setMode('ANTHROPOMETRY')}>ANTHROPOMETRY</RetroChip>
          </div>
          {mode === 'NASA_TLX' ? (
            NASA_TLX_DIMENSIONS.map((d) => (
              <div key={d.key} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span className="retro-field-label">{d.label} ({ratings[d.key]} · w={weights[d.key]})</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <RetroInput type="number" min="0" max="100" value={ratings[d.key]} onChange={(e) => setRatings((p) => ({ ...p, [d.key]: Number(e.target.value) }))} />
                  <RetroInput type="number" min="0" max="5" value={weights[d.key]} onChange={(e) => setWeights((p) => ({ ...p, [d.key]: Number(e.target.value) }))} style={{ width: '68px' }} />
                </div>
              </div>
            ))
          ) : (
            <>
              <RetroField label="MEAN μ"><RetroInput type="number" step="0.1" value={mean} onChange={(e) => setMean(Number(e.target.value))} /></RetroField>
              <RetroField label="STD DEV σ"><RetroInput type="number" step="0.1" value={stdDev} onChange={(e) => setStdDev(Number(e.target.value))} /></RetroField>
              <RetroField label="TARGET PERCENTILE"><RetroInput type="number" min="1" max="99" value={percentile} onChange={(e) => setPercentile(Number(e.target.value))} /></RetroField>
            </>
          )}
        </div>
      }
      canvasContent={
        <DiagramCanvas
          moduleId="nasa-tlx"
          title={mode === 'ANTHROPOMETRY' ? 'ANTHROPOMETRY BELL CURVE' : 'NASA-TLX WORKLOAD PROFILE'}
          exportPrefix="nasa_tlx_visual"
          viewBoxWidth={820}
          viewBoxHeight={420}
          configData={cfg}
          metrics={
            mode === 'ANTHROPOMETRY'
              ? [{ label: `P${percentile}`, value: `${anthroRes.value}` }, { label: 'P5–P95', value: `${anthroRes.p5}–${anthroRes.p95}` }]
              : [{ label: 'WEIGHTED', value: `${tlxRes.weightedScore}` }, { label: 'RAW', value: `${tlxRes.rawScore}` }]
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

export default NasaTlxVisual;
