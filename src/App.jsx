import React, { Suspense, lazy, useEffect, useState } from 'react';
import CommandPalette from './components/layout/CommandPalette';
import { HashRouter as Router, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom';

import HomePage from './pages/HomePage';
import Header from './components/layout/Header';
import TopSettingsButton from './components/layout/TopSettingsButton';
import TopAchievementsButton from './components/layout/TopAchievementsButton';
import NotificationBell from './components/layout/NotificationBell';
import TutorialButton from './components/layout/TutorialButton';
import FormulaSheetButton from './components/layout/FormulaSheetButton';
import GlobalErrorBoundary from './components/common/GlobalErrorBoundary';
import ActiveQuizBanner from './components/quiz/ActiveQuizBanner';
import SolverLockedModal from './components/quiz/SolverLockedModal';
import { getActiveOngoingQuiz, ACTIVE_QUIZ_EVENT } from './services/quiz/quizSessionStore';
import AchievementToast from './components/achievements/AchievementToast';
import PwaInstallBanner from './components/common/PwaInstallBanner';
import PwaUpdateBanner from './components/common/PwaUpdateBanner';
import { runRetroactiveBackfill } from './services/achievements/achievementEngine';

import retroGridBg from './assets/icons/icon-bg.svg';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { NumberFormatProvider } from './context/NumberFormatContext';

const SolverPage = lazy(() => import('./pages/SolverPage'));
const LPSolverPage = lazy(() => import('./pages/LPSolverPage'));
const IPSolverPage = lazy(() => import('./pages/IPSolverPage'));
const SensitivitySolverPage = lazy(() => import('./pages/SensitivitySolverPage'));
const TransportationSolverPage = lazy(() => import('./pages/TransportationSolverPage'));
const AssignmentSolverPage = lazy(() => import('./pages/AssignmentSolverPage'));
const ShortestRouteSolverPage = lazy(() => import('./pages/ShortestRouteSolverPage'));
const NetworkFlowSolverPage = lazy(() => import('./pages/NetworkFlowSolverPage'));
const ProjectSchedulingSolverPage = lazy(() => import('./pages/ProjectSchedulingSolverPage'));
const DynamicProgrammingSolverPage = lazy(() => import('./pages/or2/DynamicProgrammingSolverPage'));
const QueueingSolverPage = lazy(() => import('./pages/or2/QueueingSolverPage'));
const MarkovChainSolverPage = lazy(() => import('./pages/or2/MarkovChainSolverPage'));
const InventorySolverPage = lazy(() => import('./pages/or2/InventorySolverPage'));
const DecisionAnalysisSolverPage = lazy(() => import('./pages/or2/DecisionAnalysisSolverPage'));
const GameTheorySolverPage = lazy(() => import('./pages/or2/GameTheorySolverPage'));
const GoalProgrammingSolverPage = lazy(() => import('./pages/or2/GoalProgrammingSolverPage'));
const NonlinearProgrammingSolverPage = lazy(() => import('./pages/or2/NonlinearProgrammingSolverPage'));
const AhpSolverPage = lazy(() => import('./pages/or2/AhpSolverPage'));
const StatisticalAnalysisSolverPage = lazy(() => import('./pages/or2/StatisticalAnalysisSolverPage'));
const SchedulingTheorySolverPage = lazy(() => import('./pages/om/SchedulingTheorySolverPage'));
const FacilityLocationSolverPage = lazy(() => import('./pages/om/FacilityLocationSolverPage'));
const FacilityLayoutSolverPage = lazy(() => import('./pages/om/FacilityLayoutSolverPage'));
const ForecastingSolverPage = lazy(() => import('./pages/om/ForecastingSolverPage'));
const CostBenefitSolverPage = lazy(() => import('./pages/om/CostBenefitSolverPage'));
const EngineeringEconomySolverPage = lazy(() => import('./pages/om/EngineeringEconomySolverPage'));
const LeanQualitySolverPage = lazy(() => import('./pages/om/LeanQualitySolverPage'));
const ReliabilitySamplingSolverPage = lazy(() => import('./pages/om/ReliabilitySamplingSolverPage'));
const SixSigmaSolverPage = lazy(() => import('./pages/om/SixSigmaSolverPage'));
const PhysicalErgoSolverPage = lazy(() => import('./pages/ergo/PhysicalErgoSolverPage'));
const CognitiveErgoSolverPage = lazy(() => import('./pages/ergo/CognitiveErgoSolverPage'));
const MotionStudySolverPage = lazy(() => import('./pages/ergo/MotionStudySolverPage'));
const TimeStudySolverPage = lazy(() => import('./pages/ergo/TimeStudySolverPage'));
const BoshEnvSolverPage = lazy(() => import('./pages/ergo/BoshEnvSolverPage'));
const DailyChallengePage = lazy(() => import('./pages/DailyChallengePage'));
const QuizzerPage = lazy(() => import('./pages/QuizzerPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const VisualHubPage = lazy(() => import('./pages/visual/VisualHubPage'));
const VisualWorkspacePage = lazy(() => import('./pages/visual/VisualWorkspacePage'));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage'));
const ShareLandingPage = lazy(() => import('./pages/ShareLandingPage'));
const FlashcardsPage = lazy(() => import('./pages/FlashcardsPage'));
const QaPreviewPage = lazy(() => import('./pages/QaPreviewPage'));

const RouteLoadingFallback = () => (
  <div
    style={{
      width: '100%',
      minHeight: '320px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 16px',
    }}
  >
    <div
      className="retro-window-compact"
      style={{ maxWidth: '380px', width: '100%', textAlign: 'center' }}
    >
      <div className="retro-window-header">
        <div className="window-dots">
          <span className="window-dot" />
          <span className="window-dot" />
          <span className="window-dot" />
        </div>
        <div className="window-title">SYSTEM LOADER</div>
      </div>
      <div
        className="retro-window-body"
        style={{
          padding: '28px 20px',
          color: 'var(--text-dim)',
          fontSize: '0.88rem',
          letterSpacing: '0.14em',
          fontWeight: 700,
        }}
      >
        LOADING MODULE...
      </div>
    </div>
  </div>
);

const VisualLegacyRedirect = () => {
  const { module } = useParams();
  const location = useLocation();
  return <Navigate to={`/visuals/${module}`} state={location.state} replace />;
};

const SolverRouteLockGuard = () => {
  const location = useLocation();
  const [ongoingQuiz, setOngoingQuiz] = useState(() => getActiveOngoingQuiz());

  useEffect(() => {
    const sync = () => setOngoingQuiz(getActiveOngoingQuiz());
    sync();
    window.addEventListener(ACTIVE_QUIZ_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ACTIVE_QUIZ_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const normalizedPath = location.pathname.replace(/\/+$/, '');
  const isSolverDetailRoute =
    normalizedPath.startsWith('/solver/') &&
    !['/solver/or-1', '/solver/or-2', '/solver/om', '/solver/ergo', '/solver/special'].includes(
      normalizedPath
    );
  const isVisualDetailRoute = /^\/visuals?\/.+/.test(normalizedPath);
  const isFlashcardsRoute = normalizedPath === '/flashcards' || normalizedPath.startsWith('/flashcards/');

  if (!ongoingQuiz) return null;
  if (isFlashcardsRoute) {
    return <SolverLockedModal open blocking mode="flashcards" ongoingQuiz={ongoingQuiz} />;
  }
  if (isSolverDetailRoute) {
    return <SolverLockedModal open blocking mode="solver" ongoingQuiz={ongoingQuiz} />;
  }
  if (isVisualDetailRoute) {
    return <SolverLockedModal open blocking mode="visual" ongoingQuiz={ongoingQuiz} />;
  }
  return null;
};

function App() {
  useEffect(() => {
    runRetroactiveBackfill();
  }, []);

  return (
    <ThemeProvider>
      <NumberFormatProvider>
        <AuthProvider>
          <Router>
            <div className="top-right-actions">
              <FormulaSheetButton />
              <TutorialButton />
              <TopAchievementsButton />
              <NotificationBell />
              <TopSettingsButton />
            </div>
            <AchievementToast />
            <CommandPalette />
            <PwaInstallBanner />
            <PwaUpdateBanner />
            {/* Retro Perspective Grid Background Image */}
            <div className="perspective-grid-bg">
              <img
                src={retroGridBg}
                alt="Retro Grid Horizon"
                className="grid-bg-image"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Centered Application Shell */}
            <div className="page-shell">
              {/* Global Header with Logo, Subtitle, and Version */}
              <Header />

              {/* Active Ongoing Quiz Warning Banner on Solver & Visuals routes */}
              <ActiveQuizBanner />

              {/* Blocking Modal if user tries to open any /solver/* route directly during an ongoing quiz */}
              <SolverRouteLockGuard />

              {/* Routes — following Flowchart */}
              <GlobalErrorBoundary>
                <Suspense fallback={<RouteLoadingFallback />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/solver" element={<SolverPage />} />
                    <Route path="/solver/or-1" element={<Navigate to="/solver" state={{ initialCourse: 'OPRE' }} replace />} />
                    <Route path="/solver/lp" element={<LPSolverPage />} />
                    <Route path="/solver/ip" element={<IPSolverPage />} />
                    <Route path="/solver/sensitivity" element={<SensitivitySolverPage />} />
                    <Route path="/solver/special" element={<Navigate to="/solver" state={{ initialCourse: 'OPRE' }} replace />} />
                    <Route path="/solver/special/transportation" element={<TransportationSolverPage />} />
                    <Route path="/solver/special/assignment" element={<AssignmentSolverPage />} />
                    <Route path="/solver/special/shortest-route" element={<ShortestRouteSolverPage />} />
                    <Route path="/solver/special/network-flow" element={<NetworkFlowSolverPage />} />
                    <Route path="/solver/special/project-scheduling" element={<ProjectSchedulingSolverPage />} />
                    <Route path="/solver/or-2" element={<Navigate to="/solver" state={{ initialCourse: 'OPRE' }} replace />} />
                    <Route path="/solver/or-2/dynamic-programming" element={<DynamicProgrammingSolverPage />} />
                    <Route path="/solver/or-2/queueing" element={<QueueingSolverPage />} />
                    <Route path="/solver/or-2/markov-chains" element={<MarkovChainSolverPage />} />
                    <Route path="/solver/or-2/inventory" element={<InventorySolverPage />} />
                    <Route path="/solver/or-2/decision-theory" element={<DecisionAnalysisSolverPage />} />
                    <Route path="/solver/or-2/decision-analysis" element={<DecisionAnalysisSolverPage />} />
                    <Route path="/solver/or-2/game-theory" element={<GameTheorySolverPage />} />
                    <Route path="/solver/or-2/goal-programming" element={<GoalProgrammingSolverPage />} />
                    <Route path="/solver/or-2/nonlinear-programming" element={<NonlinearProgrammingSolverPage />} />
                    <Route path="/solver/ahp" element={<AhpSolverPage />} />
                    <Route path="/solver/or-2/ahp" element={<AhpSolverPage />} />
                    <Route path="/solver/or-2/statistical-analysis" element={<StatisticalAnalysisSolverPage />} />
                    <Route path="/solver/or-2/statistical-analysis/descriptive" element={<StatisticalAnalysisSolverPage initialMode="DESCRIPTIVE" />} />
                    <Route path="/solver/or-2/statistical-analysis/distributions" element={<StatisticalAnalysisSolverPage initialMode="DISTRIBUTION" />} />
                    <Route path="/solver/or-2/statistical-analysis/hypothesis" element={<StatisticalAnalysisSolverPage initialMode="HYPOTHESIS" />} />
                    <Route path="/solver/or-2/statistical-analysis/regression" element={<StatisticalAnalysisSolverPage initialMode="CORRELATION" />} />
                    <Route path="/solver/or-2/statistical-analysis/nonparametric" element={<StatisticalAnalysisSolverPage initialMode="NONPARAMETRIC" />} />
                    <Route path="/solver/or-2/statistical-analysis/fitting" element={<StatisticalAnalysisSolverPage initialMode="FITTING" />} />
                    <Route path="/solver/om" element={<Navigate to="/solver" state={{ initialCourse: 'OPMA' }} replace />} />
                    <Route path="/solver/om/scheduling-theory" element={<SchedulingTheorySolverPage />} />
                    <Route path="/solver/om/facility-location" element={<FacilityLocationSolverPage />} />
                    <Route path="/solver/om/facility-layout" element={<FacilityLayoutSolverPage />} />
                    <Route path="/solver/om/forecasting" element={<ForecastingSolverPage />} />
                    <Route path="/solver/om/cost-benefit" element={<CostBenefitSolverPage />} />
                    <Route path="/solver/om/engineering-economy" element={<EngineeringEconomySolverPage />} />
                    <Route path="/solver/om/lean-quality" element={<LeanQualitySolverPage />} />
                    <Route path="/solver/om/reliability-sampling" element={<ReliabilitySamplingSolverPage />} />
                    <Route path="/solver/om/six-sigma" element={<SixSigmaSolverPage />} />
                    <Route path="/solver/ergo" element={<Navigate to="/solver" state={{ initialCourse: 'ERGO' }} replace />} />
                    <Route path="/solver/ergo/physical" element={<PhysicalErgoSolverPage />} />
                    <Route path="/solver/ergo/cognitive" element={<CognitiveErgoSolverPage />} />
                    <Route path="/solver/ergo/motion-study" element={<MotionStudySolverPage />} />
                    <Route path="/solver/ergo/time-study" element={<TimeStudySolverPage />} />
              <Route path="/solver/ergo/bosh-env" element={<BoshEnvSolverPage />} />
                    <Route path="/challenge" element={<DailyChallengePage />} />
                    <Route path="/challenge/stats" element={<DailyChallengePage initialTab="stats" />} />
              <Route path="/challenge/:track" element={<DailyChallengePage />} />
                    <Route path="/challenge/leaderboard" element={<DailyChallengePage initialTab="leaderboard" />} />
                    <Route path="/daily" element={<Navigate to="/challenge" replace />} />
                    <Route path="/quizzer" element={<QuizzerPage />} />
                    <Route path="/history/:section?" element={<HistoryPage />} />
                    <Route path="/settings/acc" element={<Navigate to="/settings/account" replace />} />
              <Route path="/settings/:section?" element={<SettingsPage />} />
                    <Route path="/visuals" element={<VisualHubPage />} />
                    <Route path="/visuals/:module" element={<VisualWorkspacePage />} />
                    <Route path="/visual" element={<Navigate to="/visuals" replace />} />
                    <Route path="/visual/:module" element={<VisualLegacyRedirect />} />
                    <Route path="/achievements" element={<AchievementsPage />} />
                    <Route path="/flashcards" element={<FlashcardsPage />} />
                    <Route path="/qa-preview" element={<QaPreviewPage />} />
                    <Route path="/share/inline/:encoded" element={<ShareLandingPage inline />} />
                    <Route path="/share/:code" element={<ShareLandingPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </GlobalErrorBoundary>
            </div>
          </Router>
        </AuthProvider>
      </NumberFormatProvider>
    </ThemeProvider>
  );
}

export default App;
