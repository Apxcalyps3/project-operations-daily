import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import ActionLimitModal from '../components/common/ActionLimitModal';
import { TrashIcon } from '../components/common/RetroIcons';
import { solveAssignment } from '../services/specialSolversEngine';
import { saveSolveRecord } from '../services/api';
import { generateRandomAssignmentProblem } from '../services/problemGenerators';
import { checkMatchesCurrentDailyProblem, isPastDailyDate } from '../services/dailyChallengesService';
import AssignmentResults from '../components/solver/AssignmentResults';
import CsvPasteButton from '../components/common/CsvPasteModal';
import { buildSolverShareUrl, copyShareUrl, readSolverStateFromSearch } from '../utils/solverUrlState';

const AssignmentSolverPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const verifiedArchiveDateKeyRef = useRef(null);
  const [method, setMethod] = useState('HUNGARIAN METHOD');
  const [isMax, setIsMax] = useState(false);

  // Rows (Y) and Columns (X)
  const [workers, setWorkers] = useState(['Y₁', 'Y₂', 'Y₃']);
  const [tasks, setTasks] = useState(['X₁', 'X₂', 'X₃']);

  const [costMatrix, setCostMatrix] = useState([
    ['', '', ''],
    ['', '', ''],
    ['', '', ''],
  ]);

  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [shareHint, setShareHint] = useState('');

  useEffect(() => {
    const urlState = !location.state?.model ? readSolverStateFromSearch(location.search) : null;
    if (!urlState) return;
    if (Array.isArray(urlState.costMatrix) && urlState.costMatrix.length >= 2) {
      setCostMatrix(urlState.costMatrix);
      const r = urlState.costMatrix.length;
      const c = urlState.costMatrix[0]?.length || 2;
      setWorkers(Array.from({ length: r }, (_, i) => `Y${i < 9 ? '₁₂₃₄₅₆₇₈₉'[i] : i + 1}`));
      setTasks(Array.from({ length: c }, (_, j) => `X${j < 9 ? '₁₂₃₄₅₆₇₈₉'[j] : j + 1}`));
    }
    if (typeof urlState.isMax === 'boolean') setIsMax(urlState.isMax);
  }, [location.search, location.state]);

  const handlePasteCsv = (_raw, rows) => {
    if (!rows || rows.length < 2) return;
    const nRows = Math.min(8, Math.max(2, rows.length));
    const nCols = Math.min(8, Math.max(2, rows[0].length));
    setWorkers(Array.from({ length: nRows }, (_, i) => `Y${i < 9 ? '₁₂₃₄₅₆₇₈₉'[i] : i + 1}`));
    setTasks(Array.from({ length: nCols }, (_, j) => `X${j < 9 ? '₁₂₃₄₅₆₇₈₉'[j] : j + 1}`));
    setCostMatrix(Array.from({ length: nRows }, (_, r) => Array.from({ length: nCols }, (_, c) => rows[r]?.[c] ?? '')));
    setShareHint(`Pasted ${nRows}×${nCols} matrix from CSV.`);
    setTimeout(() => setShareHint(''), 2500);
  };

  const handleCopyShareLink = async () => {
    const url = buildSolverShareUrl('/solver/special/assignment', { isMax, costMatrix });
    const ok = await copyShareUrl(url);
    setShareHint(ok ? 'Share link copied!' : 'Could not copy link.');
    setTimeout(() => setShareHint(''), 2500);
  };

  // Boundary limitation modal state
  const [limitModal, setLimitModal] = useState({
    isOpen: false,
    title: '',
    actionType: '',
    limitType: 'MAX',
    currentValue: 0,
    boundaryValue: 0,
    message: '',
    explanation: '',
  });

  // Add Variable (Column Task)
  const handleAddTask = () => {
    if (tasks.length >= 8) {
      setLimitModal({
        isOpen: true,
        title: 'TASK COLUMN CAPACITY REACHED',
        actionType: 'COLUMN EXPANSION',
        limitType: 'MAX',
        currentValue: tasks.length,
        boundaryValue: 8,
        message: 'Cannot add more task columns. Maximum assignment dimension is 8 tasks.',
        explanation: 'Hungarian method matrix supports up to 8 destination task columns (X₁–X₈) for visual clarity and computational efficiency.',
      });
      return;
    }
    const nextIdx = tasks.length + 1;
    const sub = nextIdx <= 9 ? '₁₂₃₄₅₆₇₈₉'[nextIdx - 1] : nextIdx;
    setTasks(prev => [...prev, `X${sub}`]);
    setCostMatrix(prev => prev.map(row => [...row, '']));
  };

  // Reduce Variable (Column Task)
  const handleRemoveTask = (indexToRemove) => {
    if (tasks.length <= 2) {
      setLimitModal({
        isOpen: true,
        title: 'MINIMUM TASK COLUMN THRESHOLD',
        actionType: 'COLUMN REDUCTION',
        limitType: 'MIN',
        currentValue: tasks.length,
        boundaryValue: 2,
        message: 'Cannot remove task column. A minimum of 2 task columns is required.',
        explanation: 'An assignment problem requires at least two distinct tasks to perform bipartite matching reductions.',
      });
      return;
    }
    const targetIdx = typeof indexToRemove === 'number' ? indexToRemove : tasks.length - 1;
    setTasks(prev => prev.filter((_, idx) => idx !== targetIdx));
    setCostMatrix(prev => prev.map(row => row.filter((_, idx) => idx !== targetIdx)));
  };

  // Add Variable (Row Worker)
  const handleAddWorker = () => {
    if (workers.length >= 8) {
      setLimitModal({
        isOpen: true,
        title: 'WORKER ROW CAPACITY REACHED',
        actionType: 'ROW EXPANSION',
        limitType: 'MAX',
        currentValue: workers.length,
        boundaryValue: 8,
        message: 'Cannot add more worker rows. Maximum assignment dimension is 8 workers.',
        explanation: 'Hungarian method matrix supports up to 8 agent rows (Y₁–Y₈) to maintain clear row reduction steps.',
      });
      return;
    }
    const nextIdx = workers.length + 1;
    const sub = nextIdx <= 9 ? '₁₂₃₄₅₆₇₈₉'[nextIdx - 1] : nextIdx;
    setWorkers(prev => [...prev, `Y${sub}`]);
    setCostMatrix(prev => [...prev, new Array(tasks.length).fill('')]);
  };

  // Reduce Variable (Row Worker)
  const handleRemoveWorker = (indexToRemove) => {
    if (workers.length <= 2) {
      setLimitModal({
        isOpen: true,
        title: 'MINIMUM WORKER ROW THRESHOLD',
        actionType: 'ROW REDUCTION',
        limitType: 'MIN',
        currentValue: workers.length,
        boundaryValue: 2,
        message: 'Cannot remove worker row. A minimum of 2 worker rows is required.',
        explanation: 'An assignment problem requires at least two worker candidates to construct a valid cost matrix.',
      });
      return;
    }
    const targetIdx = typeof indexToRemove === 'number' ? indexToRemove : workers.length - 1;
    setWorkers(prev => prev.filter((_, idx) => idx !== targetIdx));
    setCostMatrix(prev => prev.filter((_, idx) => idx !== targetIdx));
  };

  const handleCostChange = (r, c, val) => {
    const updated = costMatrix.map((row, ri) =>
      ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : [...row]
    );
    setCostMatrix(updated);
  };

  const executeAssignmentSolve = ({
    workersVal,
    tasksVal,
    costMatrixVal,
    methodVal,
    isMaxVal,
    archiveDateKey,
  }) => {
    setErrorMsg(null);
    setResults(null);
    try {
      const hasEmptyCell = costMatrixVal.some((row) =>
        row.some((v) => String(v ?? '').trim() === '' || !Number.isFinite(Number(v)))
      );
      if (hasEmptyCell) {
        setErrorMsg('Please complete every cost matrix cell with a valid finite numeric value.');
        return;
      }

      const parsedCosts = costMatrixVal.map((row) => row.map(Number));

      const lockoutCheck = checkMatchesCurrentDailyProblem(
        'AS',
        { costMatrix: parsedCosts },
        { verifiedArchiveDateKey: archiveDateKey }
      );
      if (lockoutCheck.isMatch) {
        setErrorMsg(lockoutCheck.message);
        return;
      }

      const res = solveAssignment({
        costMatrix: parsedCosts,
        isMax: isMaxVal,
      });

      if (res.error) {
        setErrorMsg(res.error);
        return;
      }

      setResults(res);

      const modelSnapshot = {
        workers: workersVal,
        tasks: tasksVal,
        costMatrix: parsedCosts,
        method: methodVal,
        isMax: isMaxVal,
      };
      saveSolveRecord('AS', {
        title: 'ASSIGNMENT PROBLEM',
        method: methodVal,
        isMax: isMaxVal,
        totalCost: res.totalCost,
        assignments: res.assignments,
        model: modelSnapshot,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to compute assignment analysis.');
    }
  };

  // Preload model from navigation state (History reload or Archive Direct Run)
  useEffect(() => {
    if (location.state?.model) {
      const m = location.state.model;
      const shouldAutoRun = Boolean(location.state.autoRun);
      const validArchiveKey = isPastDailyDate(location.state.archiveDateKey)
        ? location.state.archiveDateKey
        : null;
      verifiedArchiveDateKeyRef.current = validArchiveKey;

      const nextWorkers = m.workers || workers;
      const nextTasks = m.tasks || tasks;
      const nextCosts = m.costMatrix ? m.costMatrix.map((row) => row.map(String)) : costMatrix;
      const nextMethod = m.method || method;
      const nextIsMax = typeof m.isMax === 'boolean' ? m.isMax : false;

      setWorkers(nextWorkers);
      setTasks(nextTasks);
      setCostMatrix(nextCosts);
      setMethod(nextMethod);
      setIsMax(nextIsMax);

      if (shouldAutoRun && validArchiveKey) {
        executeAssignmentSolve({
          workersVal: nextWorkers,
          tasksVal: nextTasks,
          costMatrixVal: nextCosts,
          methodVal: nextMethod,
          isMaxVal: nextIsMax,
          archiveDateKey: validArchiveKey,
        });
      }

      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRunAnalysis = () => {
    executeAssignmentSolve({
      workersVal: workers,
      tasksVal: tasks,
      costMatrixVal: costMatrix,
      methodVal: method,
      isMaxVal: isMax,
      archiveDateKey: verifiedArchiveDateKeyRef.current,
    });
  };

  /* ── Random Problem Generator ── */
  const handleRandomProblem = () => {
    verifiedArchiveDateKeyRef.current = null;
    setErrorMsg(null);
    setResults(null);
    const prob = generateRandomAssignmentProblem();
    setWorkers(prob.workers);
    setTasks(prob.tasks);
    setCostMatrix(prob.costMatrix);
    setIsMax(prob.isMax);
  };

  /* ── Reset Form ── */
  const handleReset = () => {
    verifiedArchiveDateKeyRef.current = null;
    setErrorMsg(null);
    setResults(null);
    setMethod('HUNGARIAN METHOD');
    setIsMax(false);
    setWorkers(['Y₁', 'Y₂', 'Y₃']);
    setTasks(['X₁', 'X₂', 'X₃']);
    setCostMatrix([
      ['', '', ''],
      ['', '', ''],
      ['', '', ''],
    ]);
  };

  return (
    <div className="w-full flex flex-col items-center">
      <Navbar
        backTo={results ? () => setResults(null) : "/solver"}
        label={results ? "RETURN TO INPUT FORM" : "RETURN TO SOLVER SELECTION"}
      />

      {/* Main Retro Window matching Assignment Solver.png */}
      <div className="retro-window">
        {/* Header */}
        <div className="retro-window-header">
          <div className="window-title">ASSIGNMENT SOLVER</div>
        </div>

        {/* Body */}
        <div className="retro-window-body" style={{ gap: '20px' }}>
          {results ? (
            <AssignmentResults
              results={results}
              workers={workers}
              tasks={tasks}
              isMax={isMax}
            />
          ) : (
            <>
          {/* Standardized Top Controls: METHOD [] [-] WORKERS [+] [-] TASKS [+] OBJECTIVE [] */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '20px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '14px' }}>
            {/* Method Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.12em', color: 'var(--text-main)' }}>METHOD</span>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="pill-select"
                style={{ minWidth: '180px' }}
              >
                <option value="HUNGARIAN METHOD">HUNGARIAN METHOD</option>
              </select>
            </div>

            {/* Workers +/- */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="pill-button"
                onClick={() => handleRemoveWorker()}
                style={{ fontSize: '0.85rem', padding: '3px 10px', minWidth: '28px', lineHeight: 1 }}
                title="Remove Worker (-)"
              >
                -
              </button>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '0.08em' }}>
                WORKERS
              </span>
              <button
                type="button"
                className="pill-button"
                onClick={handleAddWorker}
                style={{ fontSize: '0.85rem', padding: '3px 10px', minWidth: '28px', lineHeight: 1 }}
                title="Add Worker (+)"
              >
                +
              </button>
            </div>

            {/* Tasks +/- */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="pill-button"
                onClick={() => handleRemoveTask()}
                style={{ fontSize: '0.85rem', padding: '3px 10px', minWidth: '28px', lineHeight: 1 }}
                title="Remove Task (-)"
              >
                -
              </button>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '0.08em' }}>
                TASKS
              </span>
              <button
                type="button"
                className="pill-button"
                onClick={handleAddTask}
                style={{ fontSize: '0.85rem', padding: '3px 10px', minWidth: '28px', lineHeight: 1 }}
                title="Add Task (+)"
              >
                +
              </button>
            </div>

            {/* Objective Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '0.08em' }}>OBJECTIVE</span>
              <select
                value={isMax ? 'MAX' : 'MIN'}
                onChange={(e) => setIsMax(e.target.value === 'MAX')}
                className="pill-select"
                style={{ minWidth: '130px' }}
              >
                <option value="MIN">MIN (COST)</option>
                <option value="MAX">MAX (PROFIT)</option>
              </select>
            </div>
          </div>

              {/* Matrix Grid matching Assignment Solver */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '16px' }}>
                <div style={{ overflowX: 'auto', paddingBottom: '10px', width: '100%' }}>
                  <table style={{ width: '100%', minWidth: '460px' }}>
                    <thead>
                      <tr>
                        <th style={{ letterSpacing: '0.1em', fontSize: '0.85rem', textTransform: 'uppercase' }}>
                          FROM / TO
                        </th>
                        {tasks.map((task, ci) => (
                          <th key={ci} style={{ minWidth: '85px', textTransform: 'uppercase', textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                              <span>{task}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveTask(ci)}
                                className="row-del-btn"
                                style={{
                                  width: '22px',
                                  height: '22px',
                                  opacity: tasks.length <= 2 ? 0.3 : 1,
                                }}
                                title={`Remove task ${task}`}
                                disabled={tasks.length <= 2}
                              >
                                <TrashIcon className="w-3 h-3" />
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {workers.map((worker, ri) => (
                        <tr key={ri}>
                          <td style={{ fontWeight: 700, padding: '8px', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              <span>{worker}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveWorker(ri)}
                                className="row-del-btn"
                                style={{
                                  width: '22px',
                                  height: '22px',
                                  opacity: workers.length <= 2 ? 0.3 : 1,
                                }}
                                title={`Remove worker ${worker}`}
                                disabled={workers.length <= 2}
                              >
                                <TrashIcon className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                      {tasks.map((_, ci) => (
                        <td key={ci} style={{ padding: '6px', textAlign: 'center' }}>
                          <input
                            type="number"
                            value={costMatrix[ri]?.[ci] ?? ''}
                            onChange={(e) => handleCostChange(ri, ci, e.target.value)}
                            className="pill-input"
                            style={{ width: '64px', textAlign: 'center', padding: '4px' }}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {workers.length !== tasks.length && (
              <div className="status-banner-info">
                ℹ Unbalanced {workers.length}×{tasks.length} matrix detected: the Hungarian engine will automatically append{' '}
                {Math.abs(workers.length - tasks.length)} zero-cost dummy{' '}
                {workers.length < tasks.length ? 'worker row(s)' : 'task column(s)'} to form a square matrix.
              </div>
            )}
          </div>

          {/* ── Action Bar: RUN ANALYSIS (Left) & RESET / RANDOMIZE (Right) ── */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', width: '100%', marginTop: '6px' }}>
            <button
              type="button"
              onClick={handleRunAnalysis}
              className="run-analysis-btn"
            >
              RUN ANALYSIS
            </button>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {shareHint && <span role="status" style={{ fontSize: '0.75rem', color: 'var(--neon)', fontWeight: 700 }}>✓ {shareHint}</span>}
              <CsvPasteButton
                onApply={handlePasteCsv}
                modalTitle="PASTE ASSIGNMENT CSV"
                placeholder={'Rows of worker-task costs:\n9, 2, 7, 8\n6, 4, 3, 7\n5, 8, 1, 8\n7, 6, 9, 4'}
                className="pill-button"
                style={{ fontSize: '0.78rem', padding: '8px 14px', whiteSpace: 'nowrap' }}
              />
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="pill-button"
                style={{ fontSize: '0.78rem', padding: '8px 14px', whiteSpace: 'nowrap' }}
              >
                COPY SHARE LINK
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="pill-button"
                style={{
                  fontSize: '0.78rem',
                  padding: '8px 16px',
                  whiteSpace: 'nowrap',
                }}
                title="Reset Assignment Form"
              >
                RESET
              </button>

              <button
                type="button"
                onClick={handleRandomProblem}
                className="pill-button"
                style={{
                  fontSize: '0.78rem',
                  padding: '8px 18px',
                  whiteSpace: 'nowrap',
                }}
                title="Randomize Assignment Problem"
              >
                RANDOMIZE
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="status-banner-error" role="alert">
              ⚠ {errorMsg}
            </div>
          )}
            </>
          )}
        </div>
      </div>

      {/* Operational Boundary Pop-Up Modal */}
      <ActionLimitModal
        isOpen={limitModal.isOpen}
        onClose={() => setLimitModal((prev) => ({ ...prev, isOpen: false }))}
        title={limitModal.title}
        actionType={limitModal.actionType}
        limitType={limitModal.limitType}
        currentValue={limitModal.currentValue}
        boundaryValue={limitModal.boundaryValue}
        message={limitModal.message}
        explanation={limitModal.explanation}
      />
    </div>
  );
};

export default AssignmentSolverPage;
