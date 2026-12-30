import React, { useEffect, useRef, useState } from 'react';
import { getDayKey } from '../../services/dailyChallengesService';

const secondsUntilNextLocalMidnight = () => {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, Math.ceil((midnight.getTime() - now.getTime()) / 1000));
};

const CountdownTimer = ({ onMidnightRollover }) => {
  const [secondsLeft, setSecondsLeft] = useState(secondsUntilNextLocalMidnight);
  const lastDayKeyRef = useRef(getDayKey());
  const onRolloverRef = useRef(onMidnightRollover);

  useEffect(() => {
    onRolloverRef.current = onMidnightRollover;
  }, [onMidnightRollover]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentKey = getDayKey();
      if (currentKey !== lastDayKeyRef.current) {
        lastDayKeyRef.current = currentKey;
        if (typeof onRolloverRef.current === 'function') {
          onRolloverRef.current(currentKey);
        }
      }
      setSecondsLeft(secondsUntilNextLocalMidnight());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  return (
    <div
      aria-label={`Next challenge in ${hours} hours ${minutes} minutes`}
      style={{
        fontFamily: "'Orbitron', monospace",
        fontSize: '1.25rem',
        fontWeight: 'bold',
        letterSpacing: '0.15em',
        color: 'var(--text-main, #4ade80)',
        textShadow: 'var(--glow-shadow)',
      }}
    >
      {hours}:{minutes}:{seconds}
    </div>
  );
};

export default CountdownTimer;
