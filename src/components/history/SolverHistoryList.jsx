import { DownloadIcon } from '../common/PodIcons';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getSolveHistory,
  fetchSolveHistoryFromCloud,
  deleteSolveRecord,
  clearSolveHistory,
} from '../../services/api';
import { checkMatchesCurrentDailyProblem } from '../../services/dailyChallengesService';
import { exportHistoryToJSON } from '../../services/exportService';
import { TrashIcon } from '../common/RetroIcons';
import { matchesSearchQuery } from '../../services/searchMatcher';
import CourseFilterBar, { useCourseFilter } from '../common/CourseFilterBar';
import ShareModal from '../share/ShareModal';
import {
  ORDERED_SOLVER_TYPES,
  OPRE_SOLVER_TYPES as OPRE_TYPES,
  OPMA_SOLVER_TYPES as OPMA_TYPES,
  ERGO_SOLVER_TYPES as ERGO_TYPES,
  SOLVER_LABEL_MAP as TYPE_DISPLAY_LABELS,
  getSolverRoute,
} from '../../services/solverRoutes';

const HISTORY_COURSE_OPTIONS = [
  { id: 'ALL', label: 'ALL' },
  { id: 'OPRE', label: 'OPRE' },
  { id: 'OPMA', label: 'OPMA' },
  { id: 'ERGO', label: 'ERGO' },
];

const getMethodLabel = (item) => {
  const d = item?.details || {};
  const m = d.method || d.model?.method || d.model?.mode || d.mode || '';
  return typeof m === 'string' ? m.replace(/_/g, ' ').slice(0, 40) : '';
};

const SolverHistoryList = () => {
  const navigate = useNavigate();
  const [course, setCourse] = useCourseFilter({ includeAll: true });
  const [history, setHistory] = useState([]);
  const [selectedType, setSelectedType] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [shareItem, setShareItem] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [pinnedIds, setPinnedIds] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('pod_pinned_solver_history') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const togglePin = (e, id) => {
    e.stopPropagation();
    const key = String(id);
    setPinnedIds((prev) => {
      const next = prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key];
      try {
        localStorage.setItem('pod_pinned_solver_history', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleSelect = (e, id) => {
    e.stopPropagation();
    const key = String(id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleBulkExport = () => {
    const items = history.filter((item) => selectedIds.has(String(item.id)));
    if (!items.length) return;
    exportHistoryToJSON(items, `solver_history_selected_${items.length}`);
  };

  const handleBulkDelete = () => {
    let latest = history;
    for (const id of selectedIds) {
      latest = deleteSolveRecord(id);
    }
    setHistory(latest);
    setSelectedIds(new Set());
  };

  useEffect(() => {
    setSelectedType('ALL');
    setConfirmClear(false);
  }, [course]);

  useEffect(() => {
    let active = true;
    setHistory(getSolveHistory());
    fetchSolveHistoryFromCloud().then((records) => {
      if (active && records && Array.isArray(records)) {
        setHistory(records);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleReload = (item) => {
    if (!item.details) {
      navigate('/solver');
      return;
    }

    const rawModel = item.details.model || item.details;
    const normType = String(item.type || 'LP').toUpperCase();
    const trackForCheck = normType === 'SENSITIVITY' ? 'SA' : normType;

    // Defensively strip any cached results if the reloaded model happens to match today's active daily challenge
    const lockout = checkMatchesCurrentDailyProblem(trackForCheck, rawModel);
    const modelToLoad =
      lockout.isMatch && rawModel && typeof rawModel === 'object'
        ? { ...rawModel, results: undefined }
        : rawModel;

    navigate(getSolverRoute(normType), { state: { model: modelToLoad } });
  };

  const handleDeleteItem = (e, item) => {
    e.stopPropagation();
    const updated = deleteSolveRecord(item.id);
    setHistory(updated);
  };

  const isOPMA = course === 'OPMA';
  const isERGO = course === 'ERGO';
  const allowedSet = course === 'ALL' ? null : isERGO ? ERGO_TYPES : isOPMA ? OPMA_TYPES : OPRE_TYPES;

  const handleClearAll = () => {
    const remaining = clearSolveHistory(allowedSet);
    setHistory(remaining);
    setConfirmClear(false);
  };

  const filterTabs = useMemo(() => {
    if (isERGO) return ['ALL', 'PE', 'CE', 'MS', 'TS', 'BE'];
    if (isOPMA) return ['ALL', 'ST', 'FL', 'LY', 'FC', 'CB', 'EE', 'LQ', 'SS'];
    if (course === 'OPRE') return ['ALL', 'LP', 'IP', 'SA', 'TP', 'AS', 'SR', 'NF', 'PS', 'DP', 'QT', 'MC', 'IC', 'DT', 'GT', 'GP', 'NLP', 'AHP', 'STAT'];

    const present = new Set();
    history.forEach((item) => {
      let norm = String(item?.type || 'LP').toUpperCase();
      if (norm === 'SENSITIVITY') norm = 'SA';
      if (norm === 'DA') norm = 'DT';
      present.add(norm);
    });
    return ['ALL', ...ORDERED_SOLVER_TYPES.filter((t) => present.has(t))];
  }, [course, isERGO, isOPMA, history]);

  const courseHistory = useMemo(() => {
    if (!allowedSet) return history;
    return history.filter((item) => allowedSet.has(String(item.type || 'LP').toUpperCase()));
  }, [history, allowedSet]);

  const filteredHistory = useMemo(() => {
    return courseHistory.filter((item) => {
      const normType = String(item.type || '').toUpperCase();
      const matchesType =
        selectedType === 'ALL' ||
        normType === selectedType ||
        (selectedType === 'SA' && normType === 'SENSITIVITY') ||
        (selectedType === 'DT' && normType === 'DA');

      if (!matchesType) return false;

      if (dateFilter) {
        const ts = String(item.timestamp || item.createdAt || '');
        if (!ts.includes(dateFilter)) return false;
      }

      if (!searchQuery.trim()) return true;

      return matchesSearchQuery(
        [
          item.description,
          item.timestamp,
          item.details?.method,
          normType,
          TYPE_DISPLAY_LABELS[normType] || '',
        ],
        searchQuery
      );
    });
  }, [courseHistory, selectedType, searchQuery, dateFilter]);

  return (
    <div className="retro-window" style={{ maxWidth: '850px', width: '100%' }}>
      <div className="retro-window-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div className="window-title" style={{ minWidth: 0, flex: '1 1 auto' }}>
          {course === 'ALL'
            ? 'ALL SOLVER HISTORY'
            : isERGO
            ? 'ERGONOMICS & MOTION STUDY SOLVER HISTORY'
            : isOPMA
            ? 'OPERATIONS MANAGEMENT SOLVER HISTORY'
            : 'OPERATIONS RESEARCH SOLVER HISTORY'}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', letterSpacing: '0.1em', fontWeight: 700, flexShrink: 0 }}>
          {courseHistory.length} {courseHistory.length === 1 ? 'RECORD' : 'RECORDS'}
        </div>
      </div>

      <div className="retro-window-body" style={{ minHeight: '340px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Controls Bar: Course Chips, Type Tabs & Search */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <CourseFilterBar
            compact
            value={course}
            onChange={setCourse}
            options={HISTORY_COURSE_OPTIONS}
            ariaLabel="Solver history course filter"
          />

          {/* Type Filter Buttons */}
          {(course !== 'ALL' || filterTabs.length > 2) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', marginRight: '4px' }}>
                FILTER:
              </span>
              {filterTabs.map((t) => {
                const active = selectedType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedType(t)}
                    style={{
                      backgroundColor: active ? 'var(--neon)' : 'var(--btn-bg)',
                      color: active ? 'var(--bg-panel)' : 'var(--text-main)',
                      border: '1px solid var(--btn-border)',
                      borderRadius: '4px',
                      fontSize: '0.80rem',
                      fontWeight: 700,
                      padding: '4px 10px',
                      cursor: 'pointer',
                      letterSpacing: '0.08em',
                      fontFamily: 'inherit',
                    }}
                  >
                    {TYPE_DISPLAY_LABELS[t] || t}
                  </button>
                );
              })}
            </div>
          )}

          {/* Search Box & Clear Button Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <input
              type="text"
              placeholder="SEARCH BY DATE, SOLVER, OR METHOD..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="retro-input"
              style={{
                flex: '1 1 240px',
                fontSize: '0.85rem',
                padding: '6px 10px',
                backgroundColor: 'var(--input-bg)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-panel)',
                borderRadius: '4px',
                fontFamily: 'inherit',
                letterSpacing: '0.08em',
                outline: 'none',
              }}
            />

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter solver history by date"
              className="retro-input"
              style={{
                fontSize: '0.80rem',
                padding: '6px 8px',
                backgroundColor: 'var(--input-bg)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-panel)',
                borderRadius: '4px',
                fontFamily: 'inherit',
              }}
            />

            {courseHistory.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                {selectedIds.size > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleBulkExport}
                      className="retro-btn"
                      style={{
                        fontSize: '0.76rem',
                        padding: '5px 10px',
                        color: 'var(--btn-text)',
                        border: '1px solid var(--neon)',
                        backgroundColor: 'var(--surface-highlight)',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        fontWeight: 700,
                      }}
                    >
                      EXPORT SELECTED ({selectedIds.size})
                    </button>
                    <button
                      type="button"
                      onClick={handleBulkDelete}
                      className="retro-btn"
                      style={{
                        fontSize: '0.76rem',
                        padding: '5px 10px',
                        color: 'var(--error-text)',
                        border: '1px solid var(--error-border)',
                        backgroundColor: 'var(--error-bg)',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        fontWeight: 700,
                      }}
                    >
                      DELETE SELECTED ({selectedIds.size})
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => exportHistoryToJSON(courseHistory, `solver_history_${course.toLowerCase()}`)}
                  className="retro-btn"
                  title="Export course solve history records to a JSON file"
                  style={{
                    fontSize: '0.80rem',
                    padding: '5px 12px',
                    color: 'var(--btn-text)',
                    border: '1px solid var(--btn-border)',
                    backgroundColor: 'var(--surface-highlight)',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    letterSpacing: '0.08em',
                    fontWeight: 700,
                  }}
                >
                  EXPORT LOGS (JSON) <DownloadIcon />
                </button>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="retro-btn"
                    style={{
                      fontSize: '0.80rem',
                      padding: '5px 12px',
                      color: 'var(--error-text)',
                      border: '1px solid var(--error-border)',
                      backgroundColor: 'var(--error-bg)',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      letterSpacing: '0.08em',
                      fontWeight: 700,
                    }}
                  >
                    CLEAR HISTORY
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--error-text)', fontWeight: 700 }}>
                      CONFIRM?
                    </span>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      style={{
                        fontSize: '0.78rem',
                        padding: '3px 8px',
                        color: '#ffffff',
                        backgroundColor: 'var(--error-border)',
                        border: '1px solid var(--error-border)',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontWeight: 700,
                        fontFamily: 'inherit',
                      }}
                    >
                      YES, CLEAR
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      style={{
                        fontSize: '0.78rem',
                        padding: '3px 8px',
                        color: 'var(--text-main)',
                        backgroundColor: 'transparent',
                        border: '1px solid var(--border-panel)',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        fontWeight: 700,
                      }}
                    >
                      CANCEL
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* List of Records */}
        <div style={{ flex: 1 }}>
          {filteredHistory.length === 0 ? (
            <div
              style={{
                opacity: 0.88,
                color: 'var(--text-dim)',
                fontSize: '0.85rem',
                letterSpacing: '0.1em',
                padding: '28px 0',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span>
                {courseHistory.length === 0
                  ? 'NO SOLVE RECORDS FOUND. RUN AN ANALYSIS TO BEGIN.'
                  : 'NO RECORDS MATCH THE APPLIED FILTER.'}
              </span>
              <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter solver history by date"
              className="retro-input"
              style={{
                fontSize: '0.80rem',
                padding: '6px 8px',
                backgroundColor: 'var(--input-bg)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-panel)',
                borderRadius: '4px',
                fontFamily: 'inherit',
              }}
            />

            {courseHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedType('ALL');
                    setSearchQuery('');
                  }}
                  className="retro-btn"
                  style={{
                    fontSize: '0.78rem',
                    padding: '4px 12px',
                    color: 'var(--btn-text)',
                    backgroundColor: 'var(--surface-highlight)',
                    border: '1px solid var(--btn-border)',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    letterSpacing: '0.08em',
                    fontWeight: 700,
                  }}
                >
                  RESET FILTER
                </button>
              )}
            </div>
          ) : (
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              {[...filteredHistory]
                .sort((a, b) => Number(pinnedIds.includes(String(b.id))) - Number(pinnedIds.includes(String(a.id))))
                .map((item) => {
                  const isPinned = pinnedIds.includes(String(item.id));
                  const isChecked = selectedIds.has(String(item.id));
                  return (
                <li
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Reload ${item.description || item.type || 'saved solve'} into solver`}
                  onClick={() => handleReload(item)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleReload(item);
                    }
                  }}
                  title="Click to reload this model into solver"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px 12px',
                    fontSize: '0.86rem',
                    letterSpacing: '0.08em',
                    cursor: 'pointer',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: `1px solid ${isPinned ? 'var(--neon)' : 'var(--border-subtle)'}`,
                    backgroundColor: 'var(--surface-subtle)',
                    color: 'var(--text-main)',
                    transition: 'all 0.15s ease',
                  }}
                  className="history-item"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onClick={(e) => toggleSelect(e, item.id)}
                    onChange={() => {}}
                    aria-label={`Select ${item.description || item.type || 'record'} for bulk action`}
                    style={{ cursor: 'pointer', accentColor: 'var(--neon)', flexShrink: 0 }}
                  />
                  <button
                    type="button"
                    onClick={(e) => togglePin(e, item.id)}
                    aria-label={isPinned ? 'Unpin history record' : 'Pin history record to top'}
                    aria-pressed={isPinned}
                    title={isPinned ? 'Unpin record' : 'Pin record to top'}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: isPinned ? 'var(--neon)' : 'var(--text-dim)',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      padding: '0 2px',
                      lineHeight: 1,
                      flexShrink: 0,
                    }}
                  >
                    {isPinned ? '★' : '☆'}
                  </button>
                  <span
                    style={{
                      display: 'inline-block',
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: 'var(--neon)',
                      boxShadow: 'var(--glow-shadow)',
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      color: 'var(--bg-panel)',
                      backgroundColor: 'var(--neon)',
                      padding: '2px 7px',
                      borderRadius: '3px',
                      flexShrink: 0,
                    }}
                  >
                    {TYPE_DISPLAY_LABELS[String(item.type || '').toUpperCase()] || item.type}
                  </span>
                  <span
                    style={{
                      flex: '1 1 180px',
                      minWidth: 0,
                      textTransform: 'uppercase',
                      overflowWrap: 'break-word',
                    }}
                  >
                    {item.description || `SOLVED ${TYPE_DISPLAY_LABELS[String(item.type || '').toUpperCase()] || item.type} PROBLEM ${item.timestamp}`}
                  </span>
                  {getMethodLabel(item) ? (
                    <span
                      style={{
                        fontSize: '0.68rem',
                        border: '1px solid var(--neon)',
                        padding: '1px 6px',
                        borderRadius: '3px',
                        textTransform: 'uppercase',
                        flexShrink: 0,
                      }}
                    >
                      {getMethodLabel(item)}
                    </span>
                  ) : null}
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShareItem(item);
                      }}
                      title="Share this solver problem"
                      className="retro-btn retro-btn--sm"
                      style={{ padding: '2px 8px', fontSize: '0.72rem' }}
                    >
                      SHARE ↗
                    </button>
                    <span
                      style={{
                        fontSize: '0.76rem',
                        border: '1px solid var(--badge-border)',
                        backgroundColor: 'var(--badge-bg)',
                        color: 'var(--badge-text)',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        textTransform: 'uppercase',
                        fontWeight: 700,
                      }}
                    >
                      RELOAD ↗
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteItem(e, item)}
                      title="Delete this record"
                      className="row-del-btn"
                      style={{
                        background: 'transparent',
                        padding: '3px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>
                </li>
                  );
                })}
            </ul>
          )}
        </div>
      </div>
      <ShareModal
        isOpen={Boolean(shareItem)}
        onClose={() => setShareItem(null)}
        kind="SOLVER"
        sourceData={
          shareItem
            ? {
                solverType: shareItem.type || 'LP',
                model: shareItem.details?.model || shareItem.details || {},
                title: shareItem.description || TYPE_DISPLAY_LABELS[String(shareItem.type || '').toUpperCase()] || shareItem.type,
              }
            : null
        }
      />
    </div>
  );
};

export default SolverHistoryList;
