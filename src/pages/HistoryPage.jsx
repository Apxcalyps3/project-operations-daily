import React, { useEffect } from 'react';
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import Window from '../components/layout/Window';
import Navbar from '../components/layout/Navbar';
import SolverHistoryList from '../components/history/SolverHistoryList';
import ChallengeCalendarView from '../components/history/ChallengeCalendarView';
import VisualsHistoryList from '../components/history/VisualsHistoryList';
import QuizHistoryList from '../components/history/QuizHistoryList';
import SharedInboxList from '../components/history/SharedInboxList';

import iconSolverH from '../assets/icons/icon-hs.svg';
import iconChallengeH from '../assets/icons/icon-hc.svg';
import iconVisualH from '../assets/icons/icon-hv.svg';
import iconQuizH from '../assets/icons/icon-hq.svg';
import iconSharedH from '../assets/icons/icon-hi.svg';

/* ─────────────────────────────────────────────────
   HistoryPage — Direct History Hub & Panel Orchestrator
───────────────────────────────────────────────── */
const HISTORY_SECTIONS = ['solvers', 'challenges', 'visuals', 'quizzes', 'shared'];

const HistoryPage = () => {
  const navigate = useNavigate();
  const { section } = useParams();
  const view = HISTORY_SECTIONS.includes(section) ? section : null;
  const setView = (next) => navigate(next ? `/history/${next}` : '/history');

  // Clear stray focus glow when switching into/between History views (#30)
  useEffect(() => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }, [view]);

  if (section && !HISTORY_SECTIONS.includes(section)) {
    return <Navigate to="/history" replace />;
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Navbar
        backTo={view ? () => setView(null) : '/'}
        label={view ? 'RETURN TO HISTORY SELECTION' : 'RETURN TO MAIN SYSTEM'}
      />

      {!view ? (
        <div className="history-selection-grid px-4">
          <Window
            title="SOLVER HISTORY"
            iconSrc={iconSolverH}
            onClick={() => setView('solvers')}
            altText="Solver History"
            className="course-window-card"
          />
          <Window
            title="CHALLENGE HISTORY"
            iconSrc={iconChallengeH}
            onClick={() => setView('challenges')}
            altText="Challenge History"
            className="course-window-card"
          />
          <Window
            title="VISUALS HISTORY"
            iconSrc={iconVisualH}
            onClick={() => setView('visuals')}
            altText="Visuals History"
            className="course-window-card"
          />
          <Window
            title="QUIZ HISTORY"
            iconSrc={iconQuizH}
            onClick={() => setView('quizzes')}
            altText="Quiz History"
            className="course-window-card"
          />
          <Window
            title="SHARED INBOX"
            iconSrc={iconSharedH}
            onClick={() => setView('shared')}
            altText="Shared Inbox"
            className="course-window-card"
          />
        </div>
      ) : view === 'solvers' ? (
        <SolverHistoryList />
      ) : view === 'visuals' ? (
        <VisualsHistoryList />
      ) : view === 'quizzes' ? (
        <QuizHistoryList />
      ) : view === 'shared' ? (
        <SharedInboxList />
      ) : (
        <ChallengeCalendarView />
      )}
    </div>
  );
};

export default HistoryPage;
