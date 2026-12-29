import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import { RetroWindow, RetroButton, RetroChip } from '../components/common/ui';
import { fetchShareByCode } from '../services/shareService';
import { getSolverRoute, formatCourseLabel } from '../services/solverRoutes';
import { checkMatchesCurrentDailyProblem } from '../services/dailyChallengesService';
import { getActiveOngoingQuiz, saveActiveQuiz } from '../services/quiz/quizSessionStore';

const MODE_LABELS = {
  TRY_IT: 'Inputs Only — Solve it yourself',
  WITH_SOLUTION: 'Includes Solution Summary',
  VISUAL_SNAPSHOT: 'Interactive Visual Snapshot',
  CHALLENGE_FRIEND: 'Challenge Mode — Answers locked until completion',
  REVIEW_SNAPSHOT: 'Completed Quiz Review Snapshot',
};

const ShareLandingPage = ({ inline = false }) => {
  const { code, encoded } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [share, setShare] = useState(null);
  const [confirmReplaceQuiz, setConfirmReplaceQuiz] = useState(false);

  useEffect(() => {
    let active = true;
    const key = inline ? `inline:${encoded || ''}` : code || '';
    setLoading(true);
    setError('');
    fetchShareByCode(key, { trackOpen: true }).then((res) => {
      if (!active) return;
      setLoading(false);
      if (!res.ok) {
        setError(res.error || 'UNABLE TO LOAD SHARED ITEM.');
      } else {
        setShare(res.share);
      }
    });
    return () => {
      active = false;
    };
  }, [code, encoded, inline]);

  const launchShare = (forceReplace = false) => {
    if (!share) return;

    if (share.kind === 'SOLVER') {
      const solverType = share.payload?.solverType || 'LP';
      const rawModel = share.payload?.model || {};
      const lock = checkMatchesCurrentDailyProblem(solverType, rawModel);
      const safeModel =
        share.mode === 'TRY_IT' || lock?.isMatch
          ? { ...rawModel, results: undefined }
          : rawModel;
      navigate(getSolverRoute(solverType), {
        state: { model: safeModel, sharedMeta: { senderName: share.senderName, mode: share.mode } },
      });
      return;
    }

    if (share.kind === 'VISUAL') {
      const moduleId = share.payload?.moduleId;
      if (!moduleId) return;
      navigate(`/visuals/${moduleId}`, {
        state: {
          visualRecord: {
            id: `shared_${share.code || Date.now()}`,
            moduleId,
            config: share.payload?.config || {},
          },
        },
      });
      return;
    }

    if (share.kind === 'QUIZ') {
      if (!forceReplace && getActiveOngoingQuiz()) {
        setConfirmReplaceQuiz(true);
        return;
      }
      const p = share.payload || {};
      if (share.mode === 'CHALLENGE_FRIEND') {
        saveActiveQuiz({
          id: `shared_quiz_${Date.now()}`,
          name: p.name || share.title || 'Shared Challenge Quiz',
          status: 'ONGOING',
          createdAt: new Date().toISOString(),
          config: p.config || {},
          items: Array.isArray(p.items) ? p.items : [],
          userAnswers: {},
          alarmQueue: [],
          timestamps: [],
          alarmEnabled: true,
        });
      } else {
        saveActiveQuiz({
          id: `shared_review_${Date.now()}`,
          name: p.name || share.title || 'Shared Quiz Review',
          status: 'COMPLETED',
          savedToHistory: false,
          completedAt: p.completedAt || new Date().toISOString(),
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

  const ctaLabel = !share
    ? 'OPEN'
    : share.kind === 'SOLVER'
      ? 'OPEN IN SOLVER →'
      : share.kind === 'VISUAL'
        ? 'OPEN IN VISUAL →'
        : share.mode === 'CHALLENGE_FRIEND'
          ? 'TAKE SHARED QUIZ →'
          : 'VIEW QUIZ REVIEW →';

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Navbar backTo="/" label="RETURN TO MAIN SYSTEM" />

      <div className="share-landing-wrap">
        {loading ? (
          <RetroWindow title="LOADING SHARED ITEM" autoHeight>
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-dim)', letterSpacing: '0.1em', fontWeight: 700 }}>
              RETRIEVING PAYLOAD...
            </div>
          </RetroWindow>
        ) : error ? (
          <RetroWindow title="SHARE LINK UNAVAILABLE" autoHeight bodyStyle={{ gap: '14px' }}>
            <div className="status-banner-error" role="alert">
              {error}
            </div>
            <RetroButton onClick={() => navigate('/history/shared')}>
              OPEN SHARED INBOX →
            </RetroButton>
          </RetroWindow>
        ) : (
          <RetroWindow
            title={`SHARED ${share.kind}`}
            autoHeight
            rightSlot={<RetroChip as="span" active>{formatCourseLabel(share.course || 'GENERAL')}</RetroChip>}
            bodyStyle={{ gap: '14px' }}
          >
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '0.05em' }}>
              {share.title || `Shared ${share.kind}`}
            </h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-dim)' }}>
              <span>FROM: <strong style={{ color: 'var(--text-main)' }}>{share.senderName}</strong></span>
              <span>·</span>
              <span>{MODE_LABELS[share.mode] || share.mode}</span>
            </div>

            {share.note && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--border-panel, #333333)',
                  background: 'var(--input-bg, #000000)',
                  color: 'var(--text-main)',
                  fontSize: '0.88rem',
                  lineHeight: 1.5,
                }}
              >
                &ldquo;{share.note}&rdquo;
              </div>
            )}

            {share.kind === 'QUIZ' && (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
                {share.payload?.items?.length || 0} items · Test Type: {share.payload?.config?.testType || 'MIXED'}
              </div>
            )}

            {confirmReplaceQuiz && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--warning-border, #f59e0b)',
                  color: 'var(--warning-text, #f59e0b)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  fontSize: '0.84rem',
                }}
              >
                <div>You currently have an ongoing quiz session. Replace it with this shared quiz?</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <RetroButton onClick={() => launchShare(true)}>REPLACE &amp; OPEN</RetroButton>
                  <RetroButton onClick={() => setConfirmReplaceQuiz(false)}>CANCEL</RetroButton>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingTop: '6px' }}>
              <RetroButton onClick={() => launchShare(false)}>
                {ctaLabel}
              </RetroButton>
              <RetroButton onClick={() => navigate('/history/shared')}>
                SHARED INBOX
              </RetroButton>
            </div>
          </RetroWindow>
        )}
      </div>
    </div>
  );
};

export default ShareLandingPage;
