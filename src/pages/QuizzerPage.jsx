import React, { useState, useCallback } from 'react';
import Navbar from '../components/layout/Navbar';
import QuizSetupPanel from '../components/quiz/QuizSetupPanel';
import QuizRunnerView from '../components/quiz/QuizRunnerView';
import QuizReviewView from '../components/quiz/QuizReviewView';
import { generateQuiz } from '../services/quiz/quizGeneratorService';
import { gradeQuiz } from '../services/quiz/quizGradingService';
import {
  getActiveQuiz,
  saveActiveQuiz,
  clearActiveQuiz,
} from '../services/quiz/quizSessionStore';
import { saveQuizRecord, renameQuizRecord } from '../services/api';

const QuizzerPage = () => {
  const [quiz, setQuiz] = useState(() => getActiveQuiz());

  const handleGenerate = (config) => {
    const newQuiz = generateQuiz(config);
    setQuiz(newQuiz);
    saveActiveQuiz(newQuiz);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartCustomQuiz = (customQuiz) => {
    if (!customQuiz) return;
    setQuiz(customQuiz);
    saveActiveQuiz(customQuiz);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFlag = useCallback((itemId) => {
    setQuiz((prev) => {
      if (!prev || prev.status !== 'ONGOING') return prev;
      const current = Array.isArray(prev.flaggedItemIds) ? prev.flaggedItemIds : [];
      const next = current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId];
      const updated = { ...prev, flaggedItemIds: next };
      saveActiveQuiz(updated);
      return updated;
    });
  }, []);

  const handleAnswerChange = (itemId, value) => {
    setQuiz((prev) => {
      if (!prev || prev.status !== 'ONGOING') return prev;
      const updated = {
        ...prev,
        userAnswers: {
          ...(prev.userAnswers || {}),
          [itemId]: value,
        },
      };
      saveActiveQuiz(updated);
      return updated;
    });
  };

  const handleUpdateAlarmQueue = useCallback((nextQueue) => {
    setQuiz((prev) => {
      if (!prev || prev.status !== 'ONGOING') return prev;
      const updated = { ...prev, alarmQueue: nextQueue };
      saveActiveQuiz(updated);
      return updated;
    });
  }, []);

  const handleUpdateTimestamps = useCallback((nextTimestamps) => {
    setQuiz((prev) => {
      if (!prev || prev.status !== 'ONGOING') return prev;
      const updated = { ...prev, timestamps: nextTimestamps };
      saveActiveQuiz(updated);
      return updated;
    });
  }, []);

  const handleToggleAlarm = useCallback((enabled) => {
    setQuiz((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, alarmEnabled: Boolean(enabled) };
      saveActiveQuiz(updated);
      return updated;
    });
  }, []);

  const handleMarkDone = useCallback((elapsedSeconds, options = {}) => {
    setQuiz((prev) => {
      if (!prev || prev.status === 'COMPLETED') return prev;
      const graded = gradeQuiz(prev, prev.userAnswers || {}, elapsedSeconds, options);
      // Auto-save every completed quiz immediately to Quiz History
      const saved = saveQuizRecord(graded) || graded;
      saveActiveQuiz(saved);
      return saved;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSaveToHistory = () => {
    if (!quiz || quiz.status !== 'COMPLETED' || quiz.savedToHistory) return;
    const saved = saveQuizRecord(quiz);
    if (saved) {
      setQuiz(saved);
      saveActiveQuiz(saved);
    }
  };

  const handleRenameQuiz = (nextName) => {
    const trimmed = String(nextName || '').trim().slice(0, 80);
    if (!trimmed) return;
    setQuiz((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, name: trimmed };
      saveActiveQuiz(updated);
      if (updated.savedToHistory) {
        renameQuizRecord(updated.id, trimmed);
      }
      return updated;
    });
  };

  const handleAbandonOrNew = () => {
    clearActiveQuiz();
    setQuiz(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 8px' }}>
      <Navbar backTo="/" label="RETURN TO MAIN SYSTEM" />

      {!quiz ? (
        <QuizSetupPanel onGenerate={handleGenerate} onStartCustomQuiz={handleStartCustomQuiz} />
      ) : quiz.status === 'ONGOING' ? (
        <QuizRunnerView
          quiz={quiz}
          onAnswerChange={handleAnswerChange}
          onToggleFlag={handleToggleFlag}
          onMarkDone={handleMarkDone}
          onRename={handleRenameQuiz}
          onAbandon={handleAbandonOrNew}
          onUpdateAlarmQueue={handleUpdateAlarmQueue}
          onUpdateTimestamps={handleUpdateTimestamps}
          onToggleAlarm={handleToggleAlarm}
        />
      ) : (
        <QuizReviewView
          quiz={quiz}
          onSaveToHistory={handleSaveToHistory}
          onRename={handleRenameQuiz}
          onNewQuiz={handleAbandonOrNew}
        />
      )}
    </div>
  );
};

export default QuizzerPage;
