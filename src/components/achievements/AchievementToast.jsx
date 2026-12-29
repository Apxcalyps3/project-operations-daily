import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ACHIEVEMENT_UNLOCKED_EVENT } from '../../services/achievements/achievementStore';

const AUTO_DISMISS_MS = 5000;

const AchievementToast = () => {
  const navigate = useNavigate();
  const [queue, setQueue] = useState([]);

  const dismissCurrent = useCallback(() => {
    setQueue((prev) => prev.slice(1));
  }, []);

  useEffect(() => {
    const handleUnlock = (e) => {
      const detail = e?.detail;
      if (!detail) return;
      setQueue((prev) => [...prev, { ...detail, toastKey: `${Date.now()}_${Math.random()}` }]);
    };
    window.addEventListener(ACHIEVEMENT_UNLOCKED_EVENT, handleUnlock);
    return () => window.removeEventListener(ACHIEVEMENT_UNLOCKED_EVENT, handleUnlock);
  }, []);

  const current = queue[0] || null;

  useEffect(() => {
    if (!current) return undefined;
    const timer = setTimeout(dismissCurrent, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [current, dismissCurrent]);

  if (!current) return null;

  const isSummary = Boolean(current.isSummary);
  const ach = current.achievement;

  return (
    <div className="achievement-toast" role="status" aria-live="polite">
      <div className="achievement-toast-top">
        <span className="notif-item-category">
          {isSummary
            ? 'ACHIEVEMENTS SYNCED'
            : `ACHIEVEMENT UNLOCKED · ${ach?.rarity || 'COMMON'}`}
        </span>
        <button
          type="button"
          onClick={dismissCurrent}
          className="notif-dismiss-btn"
          aria-label="Dismiss achievement notification"
        >
          ×
        </button>
      </div>

      <div className="notif-item-title">
        {isSummary
          ? `${current.count} Achievements Synced from History (+${current.totalXpGained} XP)`
          : `${ach?.icon || '★'} ${ach?.title || 'Badge'} (+${ach?.xp || 0} XP)`}
      </div>
      <div className="notif-item-message">
        {isSummary
          ? 'Your past solves, challenges, visuals, and quizzes were credited.'
          : ach?.description || ''}
      </div>

      <div className="notif-toast-actions">
        <button
          type="button"
          onClick={() => {
            dismissCurrent();
            navigate('/achievements');
          }}
          className="notif-toast-cta"
        >
          VIEW ALL →
        </button>
      </div>
    </div>
  );
};

export default AchievementToast;
