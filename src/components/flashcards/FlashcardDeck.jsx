import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MathFormula from '../common/MathFormula';
import CourseFilterBar from '../common/CourseFilterBar';
import {
  buildFlashcardDeck,
  filterCardsByCourse,
  filterCardsByKind,
  filterCardsBySubtopic,
  getAvailableSubtopics,
  getDeckStats,
  isCardDue,
  loadSrsState,
  rateCard,
  resetSrsState,
  shuffleCards,
  sortDueFirst,
} from '../../services/flashcardEngine';
import {
  computeQuizDiagnostics,
  getWeakSubtopicsForFlashcards,
} from '../../services/quiz/quizDiagnosticsService';
import { downloadCramSheetHtml, printCramSheet } from '../../utils/cramSheetExport';

const FLASHCARD_FRONT_MODE_KEY = 'pod_flashcards_front_mode';

const COURSE_OPTIONS = [
  { id: 'ALL', label: 'ALL' },
  { id: 'OPRE', label: 'OPRE' },
  { id: 'OPMA', label: 'OPMA' },
  { id: 'ERGO', label: 'ERGO' },
];

const FlashcardDeck = () => {
  const navigate = useNavigate();
  const baseDeck = useMemo(() => buildFlashcardDeck(), []);
  const [course, setCourse] = useState('ALL');
  const [cardType, setCardType] = useState('ALL');
  const [subtopic, setSubtopic] = useState('ALL');
  const [frontMode, setFrontMode] = useState(() => {
    try {
      return localStorage.getItem(FLASHCARD_FRONT_MODE_KEY) === 'desc' ? 'desc' : 'term';
    } catch {
      return 'term';
    }
  });
  const [dueFirst, setDueFirst] = useState(true);
  const [srsState, setSrsState] = useState(() => loadSrsState());
  const [orderOverride, setOrderOverride] = useState(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [slideDir, setSlideDir] = useState(''); // 'next' | 'prev' | 'shuffle' | ''
  const [slideSeq, setSlideSeq] = useState(0);
  const [rateFlash, setRateFlash] = useState(''); // 'again' | 'good' | 'easy' | ''
  const [cramOpen, setCramOpen] = useState(false);
  const [cramScope, setCramScope] = useState('DUE'); // 'DUE' | 'FILTER' | 'WEAK'
  const rateTimerRef = useRef(null);

  useEffect(() => () => {
    if (rateTimerRef.current) clearTimeout(rateTimerRef.current);
  }, []);

  const availableSubtopics = useMemo(
    () => getAvailableSubtopics(filterCardsByKind(baseDeck, cardType), course),
    [baseDeck, course, cardType]
  );

  const effectiveSubtopic =
    subtopic === 'ALL' || availableSubtopics.includes(subtopic) ? subtopic : 'ALL';

  const filteredCards = useMemo(
    () =>
      filterCardsBySubtopic(
        filterCardsByKind(filterCardsByCourse(baseDeck, course), cardType),
        effectiveSubtopic
      ),
    [baseDeck, course, cardType, effectiveSubtopic]
  );

  const deck = useMemo(() => {
    if (orderOverride) {
      const byId = new Map(filteredCards.map((c) => [c.id, c]));
      const ordered = orderOverride.map((id) => byId.get(id)).filter(Boolean);
      const missing = filteredCards.filter((c) => !orderOverride.includes(c.id));
      return [...ordered, ...missing];
    }
    return dueFirst ? sortDueFirst(filteredCards, srsState) : filteredCards;
  }, [filteredCards, dueFirst, orderOverride, srsState]);

  const stats = useMemo(
    () => getDeckStats(filteredCards, srsState),
    [filteredCards, srsState]
  );

  const cramCards = useMemo(() => {
    if (cramScope === 'FILTER') return filteredCards;
    if (cramScope === 'WEAK') {
      const diag = computeQuizDiagnostics();
      const weakSubs = getWeakSubtopicsForFlashcards(diag);
      if (weakSubs.length === 0) return [];
      return baseDeck.filter((c) => weakSubs.includes(c.subtopic));
    }
    return filteredCards.filter((c) => isCardDue(c.id, srsState));
  }, [cramScope, filteredCards, baseDeck, srsState]);

  const cramTitle =
    cramScope === 'FILTER'
      ? `Filtered Cram Sheet (${course}${effectiveSubtopic !== 'ALL' ? ` · ${effectiveSubtopic}` : ''})`
      : cramScope === 'WEAK'
        ? 'Weak-Topic CIE Cram Sheet'
        : 'DUE-Only CIE Cram Sheet';

  const safeIndex = deck.length > 0 ? Math.min(index, deck.length - 1) : 0;
  const current = deck[safeIndex] || null;
  const currentDue = current ? isCardDue(current.id, srsState) : false;
  const masteredPct = stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;

  const triggerSlide = useCallback((dir) => {
    setSlideDir(dir);
    setSlideSeq((s) => s + 1);
  }, []);

  const handleFlip = useCallback(() => {
    if (!current) return;
    setFlipped((f) => !f);
  }, [current]);

  const handlePrev = useCallback(() => {
    if (deck.length === 0) return;
    setFlipped(false);
    triggerSlide('prev');
    setIndex((i) => (i - 1 + deck.length) % deck.length);
  }, [deck.length, triggerSlide]);

  const handleNext = useCallback(() => {
    if (deck.length === 0) return;
    setFlipped(false);
    triggerSlide('next');
    setIndex((i) => (i + 1) % deck.length);
  }, [deck.length, triggerSlide]);

  const blurActive = () => {
    if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    setTimeout(() => {
      if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }, 0);
  };

  const handleCourseChange = (nextCourse) => {
    blurActive();
    setCourse(nextCourse);
    setSubtopic('ALL');
    setOrderOverride(null);
    setIndex(0);
    setFlipped(false);
    triggerSlide('shuffle');
  };

  const handleCardTypeChange = (e) => {
    const nextType = e.target.value;
    e.currentTarget.blur();
    blurActive();
    setCardType(nextType);
    setSubtopic('ALL');
    setOrderOverride(null);
    setIndex(0);
    setFlipped(false);
    triggerSlide('shuffle');
  };

  const handleSubtopicChange = (e) => {
    const nextTopic = e.target.value;
    e.currentTarget.blur();
    blurActive();
    setSubtopic(nextTopic);
    setOrderOverride(null);
    setIndex(0);
    setFlipped(false);
    triggerSlide('shuffle');
  };

  const handleShuffle = () => {
    blurActive();
    const shuffled = shuffleCards(deck);
    setOrderOverride(shuffled.map((c) => c.id));
    setIndex(0);
    setFlipped(false);
    triggerSlide('shuffle');
  };

  const handleRate = useCallback(
    (rating) => {
      if (!current) return;
      if (rateTimerRef.current) clearTimeout(rateTimerRef.current);
      setRateFlash(rating);
      // Reset to PROMPT immediately so DUE FIRST re-sorting never reveals the next card's answer
      setFlipped(false);
      rateTimerRef.current = setTimeout(() => {
        setRateFlash('');
        setSrsState((prev) => rateCard(prev, current.id, rating));
        triggerSlide('next');
        setIndex((i) => (deck.length > 0 ? (i + 1) % deck.length : 0));
      }, 150);
    },
    [current, deck.length, triggerSlide]
  );

  const handleFrontModeToggle = (e) => {
    e.currentTarget.blur();
    blurActive();
    setFrontMode((prev) => {
      const next = prev === 'term' ? 'desc' : 'term';
      try {
        localStorage.setItem(FLASHCARD_FRONT_MODE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
    setFlipped(false);
    triggerSlide('shuffle');
  };

  const handleReset = () => {
    blurActive();
    setSrsState(resetSrsState());
    setOrderOverride(null);
    setIndex(0);
    setFlipped(false);
    triggerSlide('shuffle');
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.repeat) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = e.target;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      const isSpace = e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar';
      const isEnter = e.key === 'Enter';
      if (isSpace || (isEnter && tag !== 'BUTTON' && tag !== 'A')) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpace && tag === 'BUTTON') {
          target.blur?.();
        }
        handleFlip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (flipped && e.key === '1') {
        e.preventDefault();
        handleRate('again');
      } else if (flipped && e.key === '2') {
        e.preventDefault();
        handleRate('good');
      } else if (flipped && e.key === '3') {
        e.preventDefault();
        handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [flipped, handleFlip, handleNext, handlePrev, handleRate]);

  const slideClass =
    slideDir === 'next'
      ? 'fc-slide-next'
      : slideDir === 'prev'
        ? 'fc-slide-prev'
        : slideDir === 'shuffle'
          ? 'fc-fade-shuffle'
          : '';

  return (
    <div className="flashcard-shell">
      <div className="flashcard-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <CourseFilterBar
            value={course}
            onChange={handleCourseChange}
            options={COURSE_OPTIONS}
            ariaLabel="Flashcard course filter"
            compact
          />
          <select
            value={cardType}
            onChange={handleCardTypeChange}
            aria-label="Filter flashcards by card type"
            className="pill-select"
            style={{ fontSize: '0.72rem', padding: '4px 28px 4px 10px', minHeight: '30px' }}
          >
            <option value="ALL">ALL TYPES</option>
            <option value="FORMULA">FORMULAS</option>
            <option value="CONCEPT">TERMINOLOGIES</option>
          </select>
          <select
            value={effectiveSubtopic}
            onChange={handleSubtopicChange}
            aria-label="Filter flashcards by subtopic"
            className="pill-select"
            style={{ fontSize: '0.72rem', padding: '4px 28px 4px 10px', minHeight: '30px' }}
          >
            <option value="ALL">ALL TOPICS</option>
            {availableSubtopics.map((topic) => (
              <option key={topic} value={topic}>{topic.toUpperCase()}</option>
            ))}
          </select>
        </div>

        <div className="flashcard-actions">
          <button
            type="button"
            className="pill-btn"
            onClick={handleShuffle}
            aria-label="Shuffle flashcards"
            style={{ fontSize: '0.7rem', padding: '4px 10px' }}
          >
            SHUFFLE
          </button>
          <button
            type="button"
            className={`pill-btn ${frontMode === 'desc' ? 'active' : ''}`}
            aria-pressed={frontMode === 'desc'}
            aria-label="Toggle flashcard front side between term and description"
            onClick={handleFrontModeToggle}
            style={{
              fontSize: '0.7rem',
              padding: '4px 10px',
              background: frontMode === 'desc' ? 'var(--neon)' : 'transparent',
              color: frontMode === 'desc' ? 'var(--on-neon)' : 'var(--text-main)',
            }}
          >
            FRONT: {frontMode === 'term' ? 'TERM' : 'DESC'}
          </button>
          <button
            type="button"
            className={`pill-btn ${dueFirst ? 'active' : ''}`}
            aria-pressed={dueFirst}
            onClick={() => {
              blurActive();
              setOrderOverride(null);
              setDueFirst((v) => !v);
              setIndex(0);
              setFlipped(false);
              triggerSlide('shuffle');
            }}
            style={{
              fontSize: '0.7rem',
              padding: '4px 10px',
              background: dueFirst ? 'var(--neon)' : 'transparent',
              color: dueFirst ? 'var(--on-neon)' : 'var(--text-main)',
            }}
          >
            DUE FIRST: {dueFirst ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`pill-btn ${cramOpen ? 'active' : ''}`}
            onClick={(e) => {
              e.currentTarget.blur();
              blurActive();
              setCramOpen((v) => !v);
            }}
            aria-expanded={cramOpen}
            aria-label="Open printable cram sheet export options"
            style={{
              fontSize: '0.7rem',
              padding: '4px 10px',
              background: cramOpen ? 'var(--neon)' : 'transparent',
              color: cramOpen ? 'var(--on-neon)' : 'var(--text-main)',
            }}
          >
            CRAM SHEET
          </button>
          <button
            type="button"
            className="pill-btn"
            onClick={handleReset}
            aria-label="Reset flashcard spaced-repetition progress"
            style={{ fontSize: '0.7rem', padding: '4px 10px' }}
          >
            RESET
          </button>
        </div>
      </div>

      {cramOpen && (
        <div className="cram-sheet-popover" role="region" aria-label="Cram Sheet Export">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              {[
                { id: 'DUE', label: 'DUE ONLY' },
                { id: 'FILTER', label: 'CURRENT FILTER' },
                { id: 'WEAK', label: 'WEAK TOPICS' },
              ].map((opt) => {
                const active = cramScope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCramScope(opt.id)}
                    className="pill-btn"
                    style={{
                      fontSize: '0.68rem',
                      padding: '4px 10px',
                      background: active ? 'var(--neon)' : 'transparent',
                      color: active ? 'var(--on-neon)' : 'var(--text-main)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 700 }}>
                {cramCards.length} CARD{cramCards.length === 1 ? '' : 'S'}
              </span>
              <button
                type="button"
                className="pill-btn"
                disabled={cramCards.length === 0}
                onClick={() =>
                  printCramSheet({
                    cards: cramCards,
                    scope: cramScope,
                    title: cramTitle,
                    subtitle: 'Ink-friendly black-on-white print layout',
                  })
                }
                style={{ fontSize: '0.7rem', padding: '4px 10px', opacity: cramCards.length === 0 ? 0.5 : 1 }}
              >
                PRINT
              </button>
              <button
                type="button"
                className="pill-btn"
                disabled={cramCards.length === 0}
                onClick={() =>
                  downloadCramSheetHtml({
                    cards: cramCards,
                    scope: cramScope,
                    title: cramTitle,
                    subtitle: 'Ink-friendly offline HTML cram sheet',
                  })
                }
                style={{
                  fontSize: '0.7rem',
                  padding: '4px 10px',
                  background: cramCards.length > 0 ? 'var(--neon)' : 'transparent',
                  color: cramCards.length > 0 ? 'var(--on-neon)' : 'var(--text-dim)',
                  opacity: cramCards.length === 0 ? 0.5 : 1,
                }}
              >
                DOWNLOAD .HTML
              </button>
            </div>
          </div>
          {cramCards.length === 0 && (
            <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)', marginTop: '6px' }}>
              {cramScope === 'WEAK'
                ? 'Complete at least one Quizzer session to unlock weak-topic cram sheets.'
                : 'No cards match this selection.'}
            </div>
          )}
        </div>
      )}

      <div className="flashcard-stats-bar" aria-live="polite">
        <div className="flashcard-stats">
          <span>
            CARD {deck.length ? safeIndex + 1 : 0} / {deck.length}
          </span>
          <span>DUE: {stats.due}</span>
          <span>MASTERED: {stats.mastered} ({masteredPct}%)</span>
        </div>
        <div className="flashcard-progress" role="progressbar" aria-valuenow={masteredPct} aria-valuemin={0} aria-valuemax={100} aria-label="Flashcard mastery progress">
          <div className="flashcard-progress-fill" style={{ width: `${masteredPct}%` }} />
        </div>
      </div>

      {current ? (
        <div
          key={`${current.id}-${slideSeq}`}
          className={`flashcard-scene ${slideClass} ${rateFlash ? `is-rating-${rateFlash}` : ''}`}
        >
          <div
            role="button"
            tabIndex={0}
            aria-label={flipped ? 'Flashcard answer side. Press Space to flip back.' : 'Flashcard question side. Press Space to reveal answer.'}
            onClick={handleFlip}
            className={`flashcard-inner ${flipped ? 'is-flipped' : ''}`}
          >
            {/* Front Face */}
            <div className="retro-window flashcard-face flashcard-face-front">
              <div className="retro-window-header" style={{ justifyContent: 'space-between', gap: '10px' }}>
                <div className="window-title">
                  {current.course} · {current.kind} · PROMPT
                </div>
                <span className="flashcard-due-pill">
                  {currentDue ? 'DUE' : 'SCHEDULED'}
                </span>
              </div>
              <div className="flashcard-body">
                {frontMode === 'term' ? (
                  <div className="flashcard-prompt">
                    <MathFormula text={current.front} />
                  </div>
                ) : (
                  <>
                    <div className="flashcard-answer">
                      <MathFormula text={current.back} />
                    </div>
                    {current.note && (
                      <p className="flashcard-note">
                        <MathFormula text={current.note} />
                      </p>
                    )}
                  </>
                )}
                <div className="flashcard-hint">
                  CLICK OR PRESS SPACE / ENTER TO FLIP
                </div>
              </div>
            </div>

            {/* Back Face */}
            <div className="retro-window flashcard-face flashcard-face-back">
              <div className="retro-window-header" style={{ justifyContent: 'space-between', gap: '10px' }}>
                <div className="window-title">
                  {current.course} · {current.kind} · ANSWER
                </div>
                <span className="flashcard-due-pill">
                  {currentDue ? 'DUE' : 'SCHEDULED'}
                </span>
              </div>
              <div className="flashcard-body">
                {frontMode === 'term' ? (
                  <>
                    <div className="flashcard-answer">
                      <MathFormula text={current.back} />
                    </div>
                    {current.note && (
                      <p className="flashcard-note">
                        <MathFormula text={current.note} />
                      </p>
                    )}
                  </>
                ) : (
                  <div className="flashcard-prompt">
                    <MathFormula text={current.front} />
                  </div>
                )}
                {current.solverRoute && (
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(current.solverRoute);
                    }}
                    style={{ fontSize: '0.7rem', padding: '4px 10px', marginTop: '4px' }}
                  >
                    OPEN SOLVER →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="retro-window flashcard-stage">
          <div className="flashcard-body">NO CARDS FOR THIS FILTER.</div>
        </div>
      )}

      <div className="flashcard-controls">
        <button
          type="button"
          className="pill-btn"
          onClick={handlePrev}
          aria-label="Previous flashcard"
          style={{ padding: '6px 14px', fontSize: '0.74rem' }}
        >
          ← PREV
        </button>

        <button
          type="button"
          className="pill-btn"
          onClick={handleFlip}
          aria-label="Flip flashcard"
          style={{
            padding: '6px 18px',
            fontSize: '0.74rem',
            fontWeight: 800,
            background: 'var(--neon)',
            color: 'var(--on-neon)',
          }}
        >
          {flipped ? 'SHOW PROMPT' : 'FLIP CARD'}
        </button>

        <button
          type="button"
          className="pill-btn"
          onClick={handleNext}
          aria-label="Next flashcard"
          style={{ padding: '6px 14px', fontSize: '0.74rem' }}
        >
          NEXT →
        </button>
      </div>

      <div className={`flashcard-srs-row ${flipped && current ? 'is-visible' : 'is-hidden'}`} role="group" aria-label="Rate your recall">
        <button
          type="button"
          disabled={!flipped || !current}
          className="pill-btn flashcard-srs-btn is-again"
          onClick={() => handleRate('again')}
        >
          [1] AGAIN
        </button>
        <button
          type="button"
          disabled={!flipped || !current}
          className="pill-btn flashcard-srs-btn is-good"
          onClick={() => handleRate('good')}
        >
          [2] GOOD
        </button>
        <button
          type="button"
          disabled={!flipped || !current}
          className="pill-btn flashcard-srs-btn is-easy"
          onClick={() => handleRate('easy')}
        >
          [3] EASY
        </button>
      </div>

      <div className="flashcard-shortcuts">
        SHORTCUTS: SPACE/ENTER FLIP · ←/→ NAVIGATE · 1/2/3 RATE RECALL
      </div>
    </div>
  );
};

export default FlashcardDeck;
