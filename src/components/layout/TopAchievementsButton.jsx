import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

/**
 * TopAchievementsButton — Compact trophy icon button in the top-right utility bar.
 * Resting state: neutral #333333 border. Hover/focus/active: var(--neon) glow.
 */
const TopAchievementsButton = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isActive = location.pathname.startsWith('/achievements');

  return (
    <button
      type="button"
      onClick={() => navigate('/achievements')}
      className={`top-achievements-btn ${isActive ? 'is-active' : ''}`.trim()}
      title="Achievements"
      aria-label="Achievements"
      aria-current={isActive ? 'page' : undefined}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="top-notif-svg"
        aria-hidden="true"
      >
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
      </svg>
    </button>
  );
};

export default TopAchievementsButton;
