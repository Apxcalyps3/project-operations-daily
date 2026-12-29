import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  RetroWindow,
  RetroButton,
  RetroChip,
  RetroInput,
} from '../common/ui';
import {
  getCachedShareInbox,
  fetchDirectShareInbox,
  markDirectShareRead,
  dismissDirectShare,
  markAllDirectSharesRead,
  extractShareCodeFromInput,
  recordDirectShareOpened,
  SHARE_INBOX_UPDATED_EVENT,
} from '../../services/shareService';
import { getSolverRoute, formatCourseLabel } from '../../services/solverRoutes';
import { checkMatchesCurrentDailyProblem } from '../../services/dailyChallengesService';
import { saveActiveQuiz } from '../../services/quiz/quizSessionStore';

function formatDate(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const SharedInboxList = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState('RECEIVED'); // 'RECEIVED' | 'SENT'
  const [inbox, setInbox] = useState(() => getCachedShareInbox());
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const next = await fetchDirectShareInbox();
    setInbox(next);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
    const syncCache = () => setInbox(getCachedShareInbox());
    window.addEventListener(SHARE_INBOX_UPDATED_EVENT, syncCache);
    return () => window.removeEventListener(SHARE_INBOX_UPDATED_EVENT, syncCache);
  }, [refresh]);

  const handleOpenCode = (e) => {
    e.preventDefault();
    const code = extractShareCodeFromInput(codeInput);
    if (!code) return;
    if (code.startsWith('inline:')) {
      navigate(`/share/inline/${code.slice('inline:'.length)}`);
    } else {
      navigate(`/share/${code}`);
    }
  };

  const handleLaunchItem = async (item) => {
    if (tab === 'RECEIVED' && !item.isRead) {
      await markDirectShareRead(item.id);
    }
    recordDirectShareOpened();

    if (item.kind === 'SOLVER') {
      const solverType = item.payload?.solverType || 'LP';
      const rawModel = item.payload?.model || {};
      const lock = checkMatchesCurrentDailyProblem(solverType, rawModel);
      const model =
        item.mode === 'TRY_IT' || lock?.isMatch ? { ...rawModel, results: undefined } : rawModel;
      navigate(getSolverRoute(solverType), { state: { model } });
      return;
    }

    if (item.kind === 'VISUAL') {
      const moduleId = item.payload?.moduleId;
      if (!moduleId) return;
      navigate(`/visuals/${moduleId}`, {
        state: {
          visualRecord: {
            id: `direct_${item.id}`,
            moduleId,
            config: item.payload?.config || {},
          },
        },
      });
      return;
    }

    if (item.kind === 'QUIZ') {
      const p = item.payload || {};
      const ts = new Date().getTime();
      if (item.mode === 'CHALLENGE_FRIEND') {
        saveActiveQuiz({
          id: `direct_quiz_${ts}`,
          name: p.name || item.title || 'Shared Quiz',
          status: 'ONGOING',
          createdAt: new Date(ts).toISOString(),
          config: p.config || {},
          items: Array.isArray(p.items) ? p.items : [],
          userAnswers: {},
          alarmQueue: [],
          timestamps: [],
          alarmEnabled: true,
        });
      } else {
        saveActiveQuiz({
          id: `direct_review_${ts}`,
          name: p.name || item.title || 'Shared Quiz Review',
          status: 'COMPLETED',
          savedToHistory: false,
          completedAt: p.completedAt || new Date(ts).toISOString(),
          elapsedSeconds: Number(p.elapsedSeconds) || 0,
          config: p.config || {},
          items: Array.isArray(p.items) ? p.items : [],
          userAnswers: p.userAnswers || {},
          grading: p.grading || { score: 0, total: (p.items || []).length, percentage: 0, resultsById: {} },
        });
      }
      navigate('/quizzer');
    }
  };

  const handleDismiss = async (id) => {
    await dismissDirectShare(id);
    setInbox(getCachedShareInbox());
  };

  const items = tab === 'RECEIVED' ? inbox.received : inbox.sent;

  return (
    <div className="shared-inbox-shell">
      <RetroWindow
        title={`SHARED INBOX (${inbox.unreadCount} UNREAD)`}
        autoHeight
        rightSlot={
          user && inbox.unreadCount > 0 ? (
            <RetroButton size="sm" onClick={markAllDirectSharesRead}>
              MARK ALL READ
            </RetroButton>
          ) : null
        }
        bodyStyle={{ gap: '16px' }}
      >
        <form onSubmit={handleOpenCode} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'stretch' }}>
          <RetroInput
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Enter share code or paste link..."
            style={{ flex: '1 1 240px' }}
          />
          <RetroButton type="submit" disabled={!codeInput.trim()}>
            OPEN CODE →
          </RetroButton>
        </form>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <RetroChip active={tab === 'RECEIVED'} onClick={() => setTab('RECEIVED')}>
            SHARED WITH ME ({inbox.received.length})
          </RetroChip>
          <RetroChip active={tab === 'SENT'} onClick={() => setTab('SENT')}>
            SENT BY ME ({inbox.sent.length})
          </RetroChip>
          {user && (
            <RetroButton size="sm" onClick={refresh} disabled={loading} style={{ marginLeft: 'auto' }}>
              {loading ? 'SYNCING...' : 'REFRESH'}
            </RetroButton>
          )}
        </div>

        {!user ? (
          <div style={{ padding: '20px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', color: 'var(--text-dim)' }}>
            <div style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>
              Sign in with Google to receive and manage direct user-to-user shares. You can still paste any share code above as a guest!
            </div>
            <RetroButton onClick={() => navigate('/settings/account')}>
              SIGN IN WITH GOOGLE →
            </RetroButton>
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.86rem' }}>
            {tab === 'RECEIVED'
              ? 'No shared items received yet. Ask a classmate to send a Solver, Visual, or Quiz!'
              : 'You haven’t sent any direct shares yet. Click SHARE ↗ on any Solver, Visual, or Quiz.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {items.map((item) => {
              const actionText =
                item.kind === 'SOLVER'
                  ? 'OPEN IN SOLVER →'
                  : item.kind === 'VISUAL'
                    ? 'OPEN IN VISUAL →'
                    : item.mode === 'CHALLENGE_FRIEND'
                      ? 'TAKE QUIZ →'
                      : 'VIEW REVIEW →';
              return (
                <div
                  key={item.id}
                  className={`shared-inbox-row ${tab === 'RECEIVED' && !item.isRead ? 'is-unread' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                      <RetroChip as="span" active={tab === 'RECEIVED' && !item.isRead}>
                        {item.kind}
                      </RetroChip>
                      <RetroChip as="span">{formatCourseLabel(item.course || 'GENERAL')}</RetroChip>
                      <span style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        {item.title || item.kind}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {formatDate(item.createdAt)}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                    {tab === 'RECEIVED'
                      ? `From ${item.senderName}`
                      : `To ${item.recipientName}`}
                    {item.mode ? ` · ${item.mode.replace(/_/g, ' ')}` : ''}
                  </div>

                  {item.note && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-main)', fontStyle: 'italic' }}>
                      &ldquo;{item.note}&rdquo;
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '2px' }}>
                    <RetroButton size="sm" onClick={() => handleLaunchItem(item)}>
                      {actionText}
                    </RetroButton>
                    {tab === 'RECEIVED' && (
                      <RetroButton size="sm" onClick={() => handleDismiss(item.id)}>
                        DISMISS
                      </RetroButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </RetroWindow>
    </div>
  );
};

export default SharedInboxList;
