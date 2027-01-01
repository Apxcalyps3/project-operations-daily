import React, { useState, useEffect, useMemo } from 'react';
import Navbar from '../components/layout/Navbar';
import { RetroWindow, RetroChip, RetroMetricCard } from '../components/common/ui';
import { ACHIEVEMENT_CATEGORIES } from '../services/achievements/achievementCatalog';
import { ACHIEVEMENTS_UPDATED_EVENT } from '../services/achievements/achievementStore';
import {
  getAchievementSnapshot,
  runRetroactiveBackfill,
} from '../services/achievements/achievementEngine';

const RARITY_FILTERS = ['ALL', 'COMMON', 'RARE', 'EPIC', 'LEGENDARY'];
const STATUS_FILTERS = ['ALL', 'UNLOCKED', 'LOCKED'];

function formatDateShort(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const AchievementsPage = () => {
  const [snapshot, setSnapshot] = useState(() => {
    runRetroactiveBackfill();
    return getAchievementSnapshot();
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [rarityFilter, setRarityFilter] = useState('ALL');

  useEffect(() => {
    const refresh = () => setSnapshot(getAchievementSnapshot());
    refresh();
    window.addEventListener(ACHIEVEMENTS_UPDATED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(ACHIEVEMENTS_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const filteredItems = useMemo(() => {
    return snapshot.items.filter((item) => {
      if (statusFilter === 'UNLOCKED' && !item.unlocked) return false;
      if (statusFilter === 'LOCKED' && item.unlocked) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (rarityFilter !== 'ALL' && item.rarity !== rarityFilter) return false;
      return true;
    });
  }, [snapshot.items, statusFilter, categoryFilter, rarityFilter]);

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Navbar backTo="/" label="RETURN TO MAIN SYSTEM" />

      <div className="achievements-page-shell">
        <RetroWindow
          title="ACHIEVEMENTS & MILESTONES"
          autoHeight
          rightSlot={
            <RetroChip as="span" active={snapshot.unlockedCount > 0}>
              {snapshot.unlockedCount} / {snapshot.totalCount}
            </RetroChip>
          }
          bodyStyle={{ gap: '16px' }}
        >
          <div className="achievements-kpi-grid">
            <RetroMetricCard
              label="UNLOCKED"
              value={`${snapshot.unlockedCount} / ${snapshot.totalCount}`}
              subtext="Across all 3 courses (OPRE, OPMA, ERGO)"
            />
            <RetroMetricCard
              label="COMPLETION"
              value={`${snapshot.completionPct}%`}
              subtext="Total catalog progress"
            />
            <RetroMetricCard
              label="TOTAL XP"
              value={`${snapshot.totalXp}`}
              subtext={`of ${snapshot.maxXp} possible XP`}
            />
            <RetroMetricCard
              label="RAREST BADGE"
              value={snapshot.rarestBadge ? snapshot.rarestBadge.rarity : 'NONE'}
              subtext={snapshot.rarestBadge ? snapshot.rarestBadge.title : 'Solve to unlock first badge'}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.1em', minWidth: '64px' }}>
                STATUS:
              </span>
              {STATUS_FILTERS.map((s) => (
                <RetroChip key={s} active={statusFilter === s} onClick={() => setStatusFilter(s)}>
                  {s}
                </RetroChip>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.1em', minWidth: '64px' }}>
                TRACK:
              </span>
              {['ALL', ...ACHIEVEMENT_CATEGORIES].map((cat) => (
                <RetroChip key={cat} active={categoryFilter === cat} onClick={() => setCategoryFilter(cat)}>
                  {cat}
                </RetroChip>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.1em', minWidth: '64px' }}>
                RARITY:
              </span>
              {RARITY_FILTERS.map((r) => (
                <RetroChip key={r} active={rarityFilter === r} onClick={() => setRarityFilter(r)}>
                  {r}
                </RetroChip>
              ))}
            </div>
          </div>
        </RetroWindow>

        {filteredItems.length === 0 ? (
          <RetroWindow title="NO MATCHING ACHIEVEMENTS" autoHeight>
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.88rem' }}>
              No badges match the selected filters. Try switching back to ALL.
            </div>
          </RetroWindow>
        ) : (
          <div className="achievements-grid">
            {filteredItems.map((item) => {
              const rarityClass = `is-${item.rarity.toLowerCase()}`;
              return (
                <div
                  key={item.id}
                  className={`achievement-card ${item.unlocked ? 'is-unlocked' : 'is-locked'}`}
                >
                  <div className="achievement-card-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div className="achievement-icon-box" aria-hidden="true">
                        {item.icon}
                      </div>
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.09em', color: 'var(--text-muted)' }}>
                        {item.category}
                      </span>
                    </div>
                    <span className={`achievement-rarity-pill ${rarityClass}`}>
                      {item.rarity}
                    </span>
                  </div>

                  <div className="achievement-title">{item.title}</div>
                  <div className="achievement-desc">{item.description}</div>

                  {!item.unlocked && (
                    <div className="achievement-progress-wrap">
                      <div className="achievement-progress-bar" role="progressbar" aria-valuenow={item.progress} aria-valuemin={0} aria-valuemax={item.target}>
                        <div className="achievement-progress-fill" style={{ width: `${item.pct}%` }} />
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                        <span>{item.progress} / {item.target}</span>
                        <span>{item.pct}%</span>
                      </div>
                    </div>
                  )}

                  <div className="achievement-footer">
                    <span>+{item.xp} XP</span>
                    <span>
                      {item.unlocked
                        ? `✓ ${formatDateShort(item.unlockedAt) || 'UNLOCKED'}`
                        : 'LOCKED'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AchievementsPage;
