import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Window from '../components/layout/Window';
import { FlashcardsIcon } from '../components/common/PodIcons';
import { useChallengeStreaks } from '../hooks/useChallengeStreaks';
import { hasOngoingQuiz, ACTIVE_QUIZ_EVENT } from '../services/quiz/quizSessionStore';

import iconSimplex from '../assets/icons/icon-simplex.svg';
import iconChallenge from '../assets/icons/icon-challenge.svg';
import iconHistory from '../assets/icons/icon-history.svg';
import iconVisual from '../assets/icons/icon-visual.svg';
import iconQuizzer from '../assets/icons/icon-quizzer.svg';

/**
 * HomePage — Main System Hub
 * 5 scripted retro window cards in a single horizontal row on desktop/landscape:
 * [SOLVER] [DAILY CHALLENGE] [QUIZZER] [HISTORY] [VISUALS]
 */
const HomePage = () => {
  const navigate = useNavigate();
  const streaks = useChallengeStreaks();
  const overall = streaks?.overall;
  const [quizOngoing, setQuizOngoing] = useState(() => hasOngoingQuiz());

  useEffect(() => {
    const sync = () => setQuizOngoing(hasOngoingQuiz());
    sync();
    window.addEventListener(ACTIVE_QUIZ_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ACTIVE_QUIZ_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const challengeBadge =
    overall && overall.currentStreak > 0
      ? {
          label: overall.solvedToday ? `✓ ${overall.currentStreak}D` : `⚠ ${overall.currentStreak}D`,
          tone: overall.solvedToday ? 'done' : 'at-risk',
        }
      : {
          label: (
            <>
              <svg
                viewBox="0 0 24 24"
                width="11"
                height="11"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2c.5 4-3 6-3 10a5 5 0 0 0 10 0c0-3.5-2.5-5.5-3-9-1 2-2 2.5-4-1Z" />
              </svg>
              <span>0D</span>
            </>
          ),
          tone: 'idle',
        };

  const quizBadge = quizOngoing ? { label: 'ONGOING', tone: 'at-risk' } : null;
  const quizLockedBadge = quizOngoing
    ? {
        label: (
          <>
            <svg
              viewBox="0 0 24 24"
              width="12"
              height="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span>LOCKED</span>
          </>
        ),
        tone: 'at-risk',
      }
    : null;

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div className="home-grid">
        <Window
          title="SOLVER"
          iconSrc={iconSimplex}
          onClick={() => navigate('/solver')}
          altText="Solver"
          badge={quizLockedBadge}
        />
        <Window
          title="DAILY CHALLENGE"
          iconSrc={iconChallenge}
          onClick={() => navigate('/challenge')}
          altText="Daily Challenge"
          badge={challengeBadge}
        />
        <Window
          title="QUIZZER"
          iconSrc={iconQuizzer}
          onClick={() => navigate('/quizzer')}
          altText="Built-In Quizzer"
          badge={quizBadge}
        />
        <Window
          title="HISTORY"
          iconSrc={iconHistory}
          onClick={() => navigate('/history')}
          altText="History"
        />
        <Window
          title="VISUALS"
          iconSrc={iconVisual}
          onClick={() => navigate('/visuals')}
          altText="Visuals — Interactive Diagrams & Simulations"
          badge={quizLockedBadge}
        />
        <Window
          title="FLASHCARDS"
          svgIcon={<FlashcardsIcon style={{ width: '74%', height: '74%' }} />}
          onClick={() => navigate('/flashcards')}
          altText="Flashcards — Spaced Repetition Review"
          badge={quizLockedBadge}
        />
      </div>
    </div>
  );
};

export default HomePage;
