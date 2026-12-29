import React, { useState, useMemo } from 'react';
import VisualEditorLayout from '../VisualEditorLayout';
import DiagramCanvas from '../DiagramCanvas';
import { RetroChip } from '../../common/ui';
import { solveFittsLaw, solveHickHyman } from '../../../services/ergo/cognitiveErgoEngine';

const CognitiveCurveVisual = () => {
  const [mode, setMode] = useState('FITTS');
  const [aMs, setAMs] = useState(100);
  const [bMs, setBMs] = useState(150);
  const [distanceD, setDistanceD] = useState(320);
  const [targetWidthW, setTargetWidthW] = useState(40);
  const [numChoices, setNumChoices] = useState(8);
  const [importError, setImportError] = useState('');

  const res = useMemo(
    () =>
      mode === 'HICK'
        ? solveHickHyman({ aMs, bMs, numChoices })
        : solveFittsLaw({ aMs, bMs, distanceD, targetWidthW }),
    [mode, aMs, bMs, distanceD, targetWidthW, numChoices]
  );

  const cfg = { mode, aMs, bMs, distanceD, targetWidthW, numChoices };

  const handleImportConfig = (imported) => {
    setImportError('');
    const c = imported?.kind === 'VISUAL_CONFIG' ? imported.config : imported?.payload;
    if (!c || typeof c !== 'object') {
      setImportError('Invalid Cognitive Curve config.');
      return;
    }
    if (c.mode === 'HICK' || c.mode === 'FITTS') setMode(c.mode);
    if (c.aMs !== undefined) setAMs(Number(c.aMs));
    if (c.bMs !== undefined) setBMs(Number(c.bMs));
    if (c.distanceD !== undefined) setDistanceD(Number(c.distanceD));
    if (c.targetWidthW !== undefined) setTargetWidthW(Number(c.targetWidthW));
    if (c.numChoices !== undefined) setNumChoices(Number(c.numChoices));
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

    const maxX = mode === 'HICK' ? Math.max(16, numChoices + 4) : 8;
    const points = [];
    if (mode === 'HICK') {
      for (let n = 1; n <= maxX; n += 1) {
        points.push({ x: n, y: Number(aMs) + Number(bMs) * Math.log2(n) });
      }
    } else {
      for (let id = 0; id <= maxX; id += 0.25) {
        points.push({ x: id, y: Number(aMs) + Number(bMs) * id });
      }
    }
    const maxY = Math.max(400, ...points.map((p) => p.y)) * 1.1;
    const sx = (x) => padL + (x / maxX) * plotW;
    const sy = (y) => padT + plotH - (y / maxY) * plotH;
    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');

    const curX = mode === 'HICK' ? numChoices : Math.min(maxX, res.idBits || 0);
    const curY = mode === 'HICK' ? res.rtMs || 0 : res.mtMs || 0;

    return (
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <text x={padL} y={34} fill="var(--viz-axis)" fontSize="18" fontWeight="800">
          {mode === 'HICK' ? "Hick–Hyman Law: RT = a + b · log₂(n)" : "Fitts's Law: MT = a + b · ID"}
        </text>
        <text x={padL} y={54} fill="var(--text-dim)" fontSize="13">
          {mode === 'HICK'
            ? `n = ${numChoices} · H = ${res.entropyBits} bits · RT = ${res.rtMs} ms`
            : `D = ${distanceD}, W = ${targetWidthW} · ID = ${res.idBits} bits · MT = ${res.mtMs} ms`}
        </text>

        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="var(--viz-axis)" strokeWidth="2" />
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="var(--viz-axis)" strokeWidth="2" />

        <path d={pathD} fill="none" stroke="var(--viz-series-1)" strokeWidth="3.5" />
        <line x1={sx(curX)} y1={sy(curY)} x2={sx(curX)} y2={padT + plotH} stroke="var(--viz-optimal)" strokeDasharray="5 5" />
        <line x1={padL} y1={sy(curY)} x2={sx(curX)} y2={sy(curY)} stroke="var(--viz-optimal)" strokeDasharray="5 5" />
        <circle cx={sx(curX)} cy={sy(curY)} r="8" fill="var(--viz-optimal)" stroke="var(--viz-bg)" strokeWidth="2" />
        <text x={sx(curX) + 12} y={sy(curY) - 8} fill="var(--viz-optimal)" fontSize="13" fontWeight="800">
          ({curX}, {Math.round(curY)} ms)
        </text>

        <text x={padL + plotW / 2} y={H - 16} textAnchor="middle" fill="var(--viz-axis)" fontSize="13" fontWeight="700">
          {mode === 'HICK' ? 'Number of Choices (n)' : 'Index of Difficulty ID (bits)'}
        </text>
        <text x={22} y={padT + plotH / 2} textAnchor="middle" transform={`rotate(-90 22 ${padT + plotH / 2})`} fill="var(--viz-axis)" fontSize="13" fontWeight="700">
          Time (ms)
        </text>
      </svg>
    );
  };

  return (
    <VisualEditorLayout
      controlsTitle="RESPONSE CURVE PARAMS"
      errorMsg={importError}
      controlsContent={
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <RetroChip active={mode === 'FITTS'} onClick={() => setMode('FITTS')}>FITTS</RetroChip>
            <RetroChip active={mode === 'HICK'} onClick={() => setMode('HICK')}>HICK</RetroChip>
          </div>
          <label>Intercept a (ms)<input type="number" className="pill-input" style={{ width: '100%' }} value={aMs} onChange={(e) => setAMs(Number(e.target.value))} /></label>
          <label>Slope b (ms/bit)<input type="number" className="pill-input" style={{ width: '100%' }} value={bMs} onChange={(e) => setBMs(Number(e.target.value))} /></label>
          {mode === 'FITTS' ? (
            <>
              <label>Distance D<input type="number" className="pill-input" style={{ width: '100%' }} value={distanceD} onChange={(e) => setDistanceD(Number(e.target.value))} /></label>
              <label>Target Width W<input type="number" min="1" className="pill-input" style={{ width: '100%' }} value={targetWidthW} onChange={(e) => setTargetWidthW(Number(e.target.value))} /></label>
            </>
          ) : (
            <label>Choices (n)<input type="number" min="1" max="64" className="pill-input" style={{ width: '100%' }} value={numChoices} onChange={(e) => setNumChoices(Number(e.target.value))} /></label>
          )}
        </div>
      }
      canvasContent={
        <DiagramCanvas
          moduleId="cognitive-curve"
          title="FITTS'S & HICK–HYMAN RESPONSE CURVE"
          exportPrefix="cognitive_curve"
          viewBoxWidth={820}
          viewBoxHeight={400}
          configData={cfg}
          metrics={
            mode === 'HICK'
              ? [
                  { label: 'H', value: `${res.entropyBits} bits` },
                  { label: 'RT', value: `${res.rtMs} ms` },
                ]
              : [
                  { label: 'ID', value: `${res.idBits} bits` },
                  { label: 'MT', value: `${res.mtMs} ms` },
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

export default CognitiveCurveVisual;
