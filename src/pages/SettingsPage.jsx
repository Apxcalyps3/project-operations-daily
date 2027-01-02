import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useParams, Navigate } from 'react-router-dom';
import QRCode from 'qrcode';
import Window from '../components/layout/Window';
import Navbar from '../components/layout/Navbar';
import AuthModal from '../components/settings/AuthModal';
import LocalBackupPanel from '../components/settings/LocalBackupPanel';
import NumberDisplayPanel from '../components/settings/NumberDisplayPanel';
import ReferencesPanel from '../components/settings/ReferencesPanel';
import { NumberDisplayIcon, ReferencesIcon } from '../components/common/RetroIcons';
import { RefreshIcon } from '../components/common/PodIcons';
import { RetroWindow, RetroButton, RetroChip, RetroMetricCard } from '../components/common/ui';
import { useTheme } from '../context/ThemeContext';
import { submitBugReport } from '../services/api';
import { checkForPwaUpdate, forceClearAndReload } from '../services/pwaUpdateService';
import { getActiveOngoingQuiz } from '../services/quiz/quizSessionStore';
import { APP_RELEASE_VERSION, CURRENT_RELEASE } from '../../shared/releaseNotes';
import { ORDERED_SOLVER_TYPES } from '../services/solverRoutes';
import { VALID_VISUAL_MODULES } from '../services/visual/visualModulesRegistry';
import { ALL_CHALLENGE_TRACKS } from '../services/streakService';
import { QUIZ_COURSES, QUIZ_TOPICS } from '../services/quiz/quizTopicsRegistry';
import { FORMULA_BANK } from '../services/formulaBank';
import { CIE_CONCEPT_CARDS } from '../services/cieTerminologyBank';

import iconAccount from '../assets/icons/icon-account.svg';
import iconTheme from '../assets/icons/icon-theme.svg';
import iconReview from '../assets/icons/icon-review.svg';
import iconHero from '../assets/icons/icon-hero.svg';

const DarkThemePreviewIcon = () => (
  <svg viewBox="0 0 120 120" className="settings-number-icon" style={{ width: '78%', height: '78%' }} aria-hidden="true">
    <circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" strokeWidth="6" />
    <path
      d="M60 14 A46 46 0 0 1 60 106 A23 23 0 0 1 60 60 A23 23 0 0 0 60 14 Z"
      fill="currentColor"
    />
    <circle cx="60" cy="37" r="7" fill="var(--bg-panel)" stroke="currentColor" strokeWidth="2.5" />
    <circle cx="60" cy="83" r="7" fill="currentColor" />
  </svg>
);

const LightThemePreviewIcon = () => (
  <svg viewBox="0 0 120 120" className="settings-number-icon" style={{ width: '78%', height: '78%' }} aria-hidden="true">
    <circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" strokeWidth="6" />
    <path
      d="M60 14 A46 46 0 0 0 60 106 A23 23 0 0 0 60 60 A23 23 0 0 1 60 14 Z"
      fill="currentColor"
    />
    <circle cx="60" cy="37" r="7" fill="currentColor" />
    <circle cx="60" cy="83" r="7" fill="var(--bg-panel)" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

const SUS_FEEDBACK_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeQWnDYL_fGDyhPUIu7dd1a-IAw_JObL0s2dOK_xCZj-jgbaw/viewform';
const CONTACT_EMAIL = 'project.operations.daily@gmail.com';
const CONTACT_MAILTO = `mailto:${CONTACT_EMAIL}?subject=Operations%20Daily%20(POD.VER.${APP_RELEASE_VERSION})%20Feedback`;
const GITHUB_REPO_URL = 'https://github.com/project-operationsresearch/project-operations-daily';

const CopyEmailButton = ({ className = 'retro-btn retro-btn--sm' }) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = CONTACT_EMAIL;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // ignore fallback copy failure
      }
    }
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 2200);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={className}
      aria-label={copied ? 'Email address copied' : `Copy email address ${CONTACT_EMAIL}`}
    >
      {copied ? '✓ COPIED' : 'COPY EMAIL'}
    </button>
  );
};

/* ─────────────────────────────────────────────────
   ThemePanel — 2-card theme selector:
   [DARK THEME] and [LIGHT THEME]
   Instant system-wide retro theme switching
───────────────────────────────────────────────── */
const HUB_COL_OPTIONS = ['auto', '1', '2', '3', '4', '5'];

const ThemePanel = () => {
  const { theme, toggleTheme, hubCols, setHubCols } = useTheme();
  const [flat, setFlat] = useState(() => {
    try {
      return localStorage.getItem('pod_flat_mode') === '1';
    } catch {
      return false;
    }
  });
  const toggleFlat = () => {
    const next = !flat;
    setFlat(next);
    document.documentElement.dataset.flat = next ? 'true' : 'false';
    try {
      localStorage.setItem('pod_flat_mode', next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '28px', width: '100%' }}>
      <div className="solver-grid">
        {/* Dark Theme */}
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Window
            title="DARK THEME"
            svgIcon={<DarkThemePreviewIcon />}
            altText="Dark Theme"
            onClick={() => toggleTheme('dark')}
          />
          <div
            onClick={() => toggleTheme('dark')}
            style={{
              marginTop: '12px',
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'var(--surface-floating)',
              border: `1px solid ${theme === 'dark' ? 'var(--neon)' : 'var(--border-subtle)'}`,
              backdropFilter: 'blur(6px)',
              fontSize: '0.85rem',
              fontWeight: 700,
              letterSpacing: '0.15em',
              color: theme === 'dark' ? 'var(--neon)' : 'var(--text-dim)',
              textShadow: theme === 'dark' ? '0 0 10px var(--neon)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            {theme === 'dark' ? '[ ACTIVE ]' : '[ SELECT ]'}
          </div>
        </div>

        {/* Light Theme */}
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Window
            title="LIGHT THEME"
            svgIcon={<LightThemePreviewIcon />}
            altText="Light Theme"
            onClick={() => toggleTheme('light')}
          />
          <div
            onClick={() => toggleTheme('light')}
            style={{
              marginTop: '12px',
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'var(--surface-floating)',
              border: `1px solid ${theme === 'light' ? 'var(--neon)' : 'var(--border-subtle)'}`,
              backdropFilter: 'blur(6px)',
              fontSize: '0.85rem',
              fontWeight: 700,
              letterSpacing: '0.15em',
              color: theme === 'light' ? 'var(--neon)' : 'var(--text-dim)',
              textShadow: theme === 'light' ? '0 0 10px var(--neon)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            {theme === 'light' ? '[ ACTIVE ]' : '[ SELECT ]'}
          </div>
        </div>
      </div>

      {/* Hub Grid Layout Preference */}
      <div
        className="solver-card-subtle"
        style={{
          width: '100%',
          maxWidth: '520px',
          padding: '16px 20px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div
          style={{
            fontSize: '0.8rem',
            fontWeight: 800,
            letterSpacing: '0.14em',
            color: 'var(--text-main)',
          }}
        >
          HUB GRID LAYOUT — ITEMS PER ROW
        </div>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)', lineHeight: 1.4 }}>
          Choose how many cards display per row in the Solver, Daily Challenge, and Visuals hubs.
        </div>
        <div className="hub-cols-control" role="group" aria-label="Hub grid items per row" style={{ marginTop: '4px' }}>
          {HUB_COL_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              className={`hub-cols-btn${hubCols === opt ? ' is-active' : ''}`}
              aria-pressed={hubCols === opt}
              onClick={() => setHubCols(opt)}
              style={{ padding: '6px 14px', fontSize: '0.76rem' }}
            >
              {opt === 'auto' ? 'AUTO' : opt}
            </button>
          ))}
        </div>
      </div>

      {/* Flat Mode (#38): disables glow, shadows and animation */}
      <label
        className="solver-card-subtle"
        style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '12px 18px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.1em' }}
      >
        <input type="checkbox" checked={flat} onChange={toggleFlat} aria-label="Reduced motion and glow (Flat Mode)" />
        REDUCED MOTION &amp; GLOW (FLAT MODE)
      </label>
    </div>
  );
};

/* ─────────────────────────────────────────────────
   BugReportPanel — in-app silent bug report form (Google Forms)
───────────────────────────────────────────────── */
const BUG_MODULES = [
  'OPRE Solvers',
  'OPMA Solvers',
  'ERGO Solvers',
  'Built-In Quizzer',
  'Visuals / Diagrams',
  'Daily Challenges',
  'History / Cloud Sync',
  'Settings / Theme',
  'UI / Layout',
  'Other',
];
const BUG_SEVERITIES = ['Low', 'Medium', 'High / Critical'];
const RECOMMENDATION_CATEGORIES = [
  'New Feature / Solver',
  'Visuals / Diagram Enhancement',
  'UI / UX Improvement',
  'Content / Reference',
  'Performance / Other',
];

const BugReportPanel = () => {
  const [reportType, setReportType] = useState('bug'); // 'bug' | 'recommendation'
  const [moduleName, setModuleName] = useState(BUG_MODULES[0]);
  const [severity, setSeverity] = useState('Medium');
  const [category, setCategory] = useState(RECOMMENDATION_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [githubIssue, setGithubIssue] = useState(null); // { issueNumber, issueUrl }
  const [githubFallbackUrl, setGithubFallbackUrl] = useState('');
  const [validationError, setValidationError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const isRecommendation = reportType === 'recommendation';

  const handleModeSwitch = (mode) => {
    setReportType(mode);
    setValidationError('');
    setSubmitError('');
    setSubmitted(false);
    setGithubIssue(null);
    setGithubFallbackUrl('');
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!description.trim()) {
      setValidationError(
        isRecommendation
          ? 'PLEASE DESCRIBE YOUR RECOMMENDATION BEFORE SUBMITTING.'
          : 'PLEASE DESCRIBE THE BUG BEFORE SUBMITTING.'
      );
      setSubmitted(false);
      return;
    }
    // Spam deterrents (#39): honeypot trap + client-side cooldown (server-side rate limiting recommended too)
    if (website.trim()) {
      setValidationError('');
      setSubmitted(true);
      return;
    }
    const COOLDOWN_MS = 60000;
    let lastSubmit;
    try {
      lastSubmit = Number(localStorage.getItem('pod_review_last_submit') || 0);
    } catch {
      lastSubmit = 0;
    }
    const waitMs = COOLDOWN_MS - (Date.now() - lastSubmit);
    if (waitMs > 0) {
      setValidationError(`PLEASE WAIT ${Math.ceil(waitMs / 1000)}S BEFORE SUBMITTING ANOTHER REPORT.`);
      setSubmitted(false);
      return;
    }
    try {
      localStorage.setItem('pod_review_last_submit', String(Date.now()));
    } catch {
      // ignore storage errors
    }
    setValidationError('');
    setSubmitError('');
    setIsSubmitting(true);
    setSubmitted(false);
    setGithubIssue(null);
    setGithubFallbackUrl('');
    const payload = {
      type: isRecommendation ? 'RECOMMENDATION' : 'BUG',
      module: moduleName,
      severity,
      category,
      description: description.trim(),
      contact: contact.trim(),
      appVersion: `POD.VER.${APP_RELEASE_VERSION}`,
      pageUrl: typeof window !== 'undefined' ? window.location.href : '',
      website,
    };
    const buildGithubFallbackUrl = () => {
      const params = new URLSearchParams({
        title: `[${payload.type}][${payload.module}] ${payload.description.replace(/[\r\n]+/g, ' ').slice(0, 60)}`,
        body: `**Type:** ${payload.type}\n**Module:** ${payload.module}\n**App Version:** \`${payload.appVersion}\`\n\n${payload.description}`,
        labels: payload.type === 'BUG' ? 'bug' : 'enhancement',
      });
      return `${GITHUB_REPO_URL}/issues/new?${params.toString()}`;
    };
    try {
      const res = await submitBugReport({
        type: isRecommendation ? 'Recommendation' : 'Bug Report',
        module: moduleName,
        severity,
        category,
        description,
        contact,
      });

      // Instant GitHub Issues publishing (server-side token) with graceful fallback URL
      try {
        const ghResp = await fetch('/api/create-github-issue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const ct = ghResp.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const ghData = await ghResp.json();
          if (ghResp.ok && ghData?.ok && ghData?.issueUrl) {
            setGithubIssue({ issueNumber: ghData.issueNumber, issueUrl: ghData.issueUrl });
          } else {
            setGithubFallbackUrl(ghData?.fallbackUrl || buildGithubFallbackUrl());
            setSubmitError(
              `Automatic GitHub issue submission failed. You can use the pre-filled GitHub link below or email us directly at ${CONTACT_EMAIL}.`
            );
          }
        } else {
          setGithubFallbackUrl(buildGithubFallbackUrl());
          setSubmitError(
            `Automatic GitHub issue submission failed. You can use the pre-filled GitHub link below or email us directly at ${CONTACT_EMAIL}.`
          );
        }
      } catch {
        // Local Vite dev or network failure — build client pre-filled fallback link
        setGithubFallbackUrl(buildGithubFallbackUrl());
        setSubmitError(
          `Automatic GitHub issue submission failed. You can use the pre-filled GitHub link below or email us directly at ${CONTACT_EMAIL}.`
        );
      }

      if (res?.ok) {
        setSubmitted(true);
        setDescription('');
        setContact('');
        setWebsite('');
        setModuleName(BUG_MODULES[0]);
        setSeverity('Medium');
        setCategory(RECOMMENDATION_CATEGORIES[0]);
      } else {
        setSubmitError(
          `Submission could not be completed. Please try again or email us directly at ${CONTACT_EMAIL}.`
        );
      }
    } catch {
      setGithubFallbackUrl(buildGithubFallbackUrl());
      setSubmitError(
        `Submission could not be completed. Please try again or email us directly at ${CONTACT_EMAIL}.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="retro-window-compact bug-report-window">
      <div className="retro-window-header">
        <div className="window-dots">
          <span className="window-dot" />
          <span className="window-dot" />
          <span className="window-dot" />
        </div>
        <div className="window-title">BUG REPORT &amp; RECOMMENDATION</div>
      </div>
      <div className="retro-window-body bug-report-body">
        <div className="bug-report-type-tabs" role="tablist" aria-label="Submission Type">
          <button
            type="button"
            role="tab"
            aria-selected={!isRecommendation}
            onClick={() => handleModeSwitch('bug')}
            className={`bug-report-type-btn ${!isRecommendation ? 'is-active' : ''}`}
          >
            BUG REPORT
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRecommendation}
            onClick={() => handleModeSwitch('recommendation')}
            className={`bug-report-type-btn ${isRecommendation ? 'is-active' : ''}`}
          >
            RECOMMENDATION
          </button>
        </div>

        <div className="bug-report-version-meta">
          POD.VER.{APP_RELEASE_VERSION} &middot; AUTO-INCLUDED IN SUBMISSIONS
        </div>

        <div className="bug-report-row">
          <label className="bug-report-field">
            <span className="bug-report-label">MODULE</span>
            <select value={moduleName} onChange={(e) => setModuleName(e.target.value)} className="pill-select">
              {BUG_MODULES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </label>
          {isRecommendation ? (
            <label className="bug-report-field">
              <span className="bug-report-label">CATEGORY</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="pill-select">
                {RECOMMENDATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="bug-report-field">
              <span className="bug-report-label">SEVERITY</span>
              <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="pill-select">
                {BUG_SEVERITIES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        <label className="bug-report-field bug-report-field-grow">
          <span className="bug-report-label">
            {isRecommendation ? 'RECOMMENDATION DETAILS *' : 'DESCRIPTION & STEPS TO REPRODUCE *'}
          </span>
          <textarea
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (validationError) setValidationError('');
              if (submitError) setSubmitError('');
              if (submitted) setSubmitted(false);
            }}
            maxLength={2000}
            rows={5}
            placeholder={
              isRecommendation
                ? 'Share your idea, feature request, diagram suggestion, or workflow improvement.'
                : 'What went wrong? Include the steps you took, what you expected, and what actually happened.'
            }
            className="bug-report-textarea"
          />
        </label>

        <label className="bug-report-field">
          <span className="bug-report-label">CONTACT (OPTIONAL)</span>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            maxLength={200}
            placeholder="Email or name (only if you want a follow-up)"
            className="pill-input"
          />
        </label>

        {/* Visually hidden honeypot field for spam protection */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}>
          <label>
            Website
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </label>
        </div>

        {validationError && (
          <div className="bug-report-error" role="alert">{validationError}</div>
        )}
        {submitError && (
          <div className="bug-report-error" role="alert">{submitError}</div>
        )}

        <div className="bug-report-actions" style={{ flexWrap: 'wrap', gap: '10px' }}>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSubmit}
            className="retro-btn retro-btn--primary"
            style={{
              fontSize: '0.82rem',
              padding: '8px 24px',
              opacity: isSubmitting ? 0.65 : 1,
              cursor: isSubmitting ? 'wait' : 'pointer',
            }}
          >
            {isSubmitting
              ? 'TRANSMITTING...'
              : isRecommendation
                ? 'SUBMIT RECOMMENDATION'
                : 'SUBMIT BUG REPORT'}
          </button>
          {submitted && (
            <span className="bug-report-success">
              {isRecommendation
                ? '✔ RECOMMENDATION LOGGED. THANK YOU!'
                : '✔ BUG REPORT LOGGED. THANK YOU!'}
            </span>
          )}
          {githubIssue?.issueUrl && (
            <a
              href={githubIssue.issueUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="retro-btn retro-btn--sm"
              style={{ textDecoration: 'none' }}
            >
              VIEW GITHUB ISSUE #{githubIssue.issueNumber} →
            </a>
          )}
          {!githubIssue?.issueUrl && githubFallbackUrl && (
            <a
              href={githubFallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="retro-btn retro-btn--sm"
              style={{ textDecoration: 'none' }}
            >
              OPEN PRE-FILLED GITHUB ISSUE →
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────
   ReviewPanel — 2-column split layout:
   Left stack: [FEEDBACK QR (SUS)] above [DIRECT EMAIL FALLBACK]
   Right column: [BUG REPORT & RECOMMENDATION]
───────────────────────────────────────────────── */
const ReviewPanel = () => {
  const { theme } = useTheme();
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    const canvas = document.createElement('canvas');
    const qrSize = 280;
    const isLight = theme === 'light';
    const darkColor = isLight ? '#0f5132' : '#68a67f';
    const lightColor = isLight ? '#ffffff' : '#000000';

    QRCode.toCanvas(canvas, SUS_FEEDBACK_URL, {
      width: qrSize,
      margin: 2,
      color: {
        dark: darkColor,
        light: lightColor,
      },
      errorCorrectionLevel: 'H', // 30% error resilience to accommodate center logo
    })
      .then(() => {
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setQrDataUrl(canvas.toDataURL('image/png'));
          return;
        }

        const logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';
        logoImg.onload = () => {
          // Center badge dimensions: ~66x66 px (around 23.5% of 280px, well within 30% QR error tolerance)
          const logoSize = 56;
          const badgeSize = 68;
          const badgeX = (qrSize - badgeSize) / 2;
          const badgeY = (qrSize - badgeSize) / 2;
          const logoX = (qrSize - logoSize) / 2;
          const logoY = (qrSize - logoSize) / 2;

          // Draw protective plate with rounded corners
          ctx.fillStyle = lightColor;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(badgeX, badgeY, badgeSize, badgeSize, 10);
          } else {
            ctx.rect(badgeX, badgeY, badgeSize, badgeSize);
          }
          ctx.fill();

          // Draw crisp hero-matched green border around center badge
          ctx.strokeStyle = darkColor;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Draw Operations Daily hero emblem in center
          ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);

          setQrDataUrl(canvas.toDataURL('image/png'));
        };
        logoImg.onerror = () => {
          setQrDataUrl(canvas.toDataURL('image/png'));
        };
        logoImg.src = iconHero;
      })
      .catch((err) => console.error('Failed to generate SUS QR code:', err));
  }, [theme]);

  return (
    <div className="review-panel-grid">
      {/* Left column: FEEDBACK (SUS) stacked above DIRECT EMAIL FALLBACK */}
      <div className="review-left-stack">
        {/* 1. FEEDBACK Window with SUS Evaluation QR */}
        <div className="retro-window-compact review-feedback-window">
          <div className="retro-window-header">
            <div className="window-dots">
              <span className="window-dot" />
              <span className="window-dot" />
              <span className="window-dot" />
            </div>
            <div className="window-title">SUS EVALUATION FORM</div>
          </div>
          <div className="retro-window-body review-feedback-body">
            <a
              href={SUS_FEEDBACK_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Click to open Google Forms SUS Evaluation Form"
              style={{
                display: 'inline-block',
                textDecoration: 'none',
                cursor: 'pointer',
                borderRadius: '8px',
              }}
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Operations Daily SUS Evaluation QR Code"
                  className="qr-code-interactive"
                />
              ) : (
                <div className="review-qr-placeholder">
                  GENERATING QR...
                </div>
              )}
            </a>
            <p style={{ fontSize: '0.78rem', opacity: 0.85, letterSpacing: '0.12em', textAlign: 'center', margin: 0, fontWeight: 600, color: 'var(--text-dim)' }}>
              SCAN OR CLICK TO OPEN SUS EVALUATION FORM
            </p>
          </div>
        </div>

        {/* 2. Direct Email Fallback Window */}
        <div className="retro-window-compact review-email-window">
          <div className="retro-window-header">
            <div className="window-dots">
              <span className="window-dot" />
              <span className="window-dot" />
              <span className="window-dot" />
            </div>
            <div className="window-title">DIRECT EMAIL FALLBACK</div>
          </div>
          <div className="retro-window-body review-email-body">
            <p className="review-email-text">
              If the Bug Report, Recommendation, or SUS form fails or isn&apos;t working, reach out directly at:
            </p>
            <a href={CONTACT_MAILTO} className="review-email-address">
              {CONTACT_EMAIL}
            </a>
            <div className="review-email-actions">
              <a
                href={CONTACT_MAILTO}
                className="retro-btn retro-btn--primary retro-btn--sm"
                style={{ textDecoration: 'none' }}
              >
                EMAIL US ↗
              </a>
              <CopyEmailButton />
            </div>
          </div>
        </div>
      </div>

      {/* Right column: BUG REPORT & RECOMMENDATION */}
      <BugReportPanel />
    </div>
  );
};

/* ─────────────────────────────────────────────────
   AboutIcon & AboutPanel — Designated Version, Release Notes & Platform Overview
───────────────────────────────────────────────── */
const AboutIcon = () => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="settings-number-icon"
    aria-hidden="true"
  >
    <circle cx="60" cy="60" r="42" stroke="currentColor" strokeWidth="6" />
    <circle cx="60" cy="39" r="5" fill="currentColor" />
    <line x1="60" y1="53" x2="60" y2="85" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
    <line x1="49" y1="85" x2="71" y2="85" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
  </svg>
);

const AboutPanel = ({ onNavigate, onRouteNavigate }) => {
  const [updateState, setUpdateState] = useState('idle'); // 'idle' | 'checking' | 'up-to-date' | 'updating' | 'quiz-blocked'

  const handleCheckUpdate = async () => {
    if (getActiveOngoingQuiz()) {
      setUpdateState('quiz-blocked');
      return;
    }
    setUpdateState('checking');
    const result = await checkForPwaUpdate();
    if (result === 'updating') {
      setUpdateState('updating');
    } else {
      setUpdateState('up-to-date');
    }
  };

  const handleForceRefresh = async () => {
    if (getActiveOngoingQuiz()) {
      setUpdateState('quiz-blocked');
      return;
    }
    setUpdateState('updating');
    await forceClearAndReload();
  };

  return (
  <RetroWindow
    title="ABOUT OPERATIONS DAILY"
    autoHeight
    rightSlot={
      <RetroChip as="span" active>
        POD.VER.{APP_RELEASE_VERSION}
      </RetroChip>
    }
    style={{ maxWidth: '1040px', width: '100%' }}
    bodyStyle={{ gap: '20px' }}
  >
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.14em', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
          CURRENT RELEASE · POD.VER.{APP_RELEASE_VERSION}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="retro-btn retro-btn--secondary retro-btn--sm"
            onClick={handleCheckUpdate}
            disabled={updateState === 'checking' || updateState === 'updating'}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshIcon />
            {updateState === 'checking'
              ? 'CHECKING...'
              : updateState === 'updating'
                ? 'RELOADING...'
                : 'CHECK FOR UPDATES / REFRESH APP'}
          </button>
          {updateState === 'up-to-date' && (
            <>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--neon)' }}>
                UP TO DATE
              </span>
              <button
                type="button"
                className="retro-btn retro-btn--sm"
                onClick={handleForceRefresh}
              >
                FORCE REFRESH
              </button>
            </>
          )}
          {updateState === 'updating' && (
            <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--neon)' }}>
              UPDATE FOUND · RELOADING...
            </span>
          )}
        </div>
      </div>
      {updateState === 'quiz-blocked' && (
        <div
          role="alert"
          style={{
            fontSize: '0.76rem',
            fontWeight: 700,
            color: '#f59e0b',
            padding: '6px 10px',
            border: '1px solid rgba(245, 158, 11, 0.5)',
            borderRadius: '6px',
            background: 'rgba(245, 158, 11, 0.08)',
          }}
        >
          Active Quizzer session detected — finish or abandon your quiz before refreshing.
        </div>
      )}
      <h2 style={{ margin: 0, fontSize: 'clamp(1.05rem, 1.8vw, 1.32rem)', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '0.06em' }}>
        {CURRENT_RELEASE?.title}
      </h2>
      <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--text-dim)' }}>
        {CURRENT_RELEASE?.summary}
      </p>
    </div>

    <div className="about-metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '12px' }}>
      <RetroMetricCard className="about-courses-card" label={`${QUIZ_COURSES.length} COURSES`} value="OPRE · OPMA · ERGO" subtext="Full curriculum coverage" />
      <RetroMetricCard label={`${ORDERED_SOLVER_TYPES.length} SOLVERS`} value={String(ORDERED_SOLVER_TYPES.length)} subtext="Step-by-step engines" onClick={() => onRouteNavigate('/solver')} />
      <RetroMetricCard label={`${VALID_VISUAL_MODULES.size} VISUALS`} value={String(VALID_VISUAL_MODULES.size)} subtext="Interactive SVG studio" onClick={() => onRouteNavigate('/visuals')} />
      <RetroMetricCard label={`${ALL_CHALLENGE_TRACKS.length} CHALLENGES`} value={String(ALL_CHALLENGE_TRACKS.length)} subtext="Seeded daily tracks" onClick={() => onRouteNavigate('/challenge')} />
      <RetroMetricCard label={`${FORMULA_BANK.length} FORMULAS`} value={String(FORMULA_BANK.length)} subtext="Σ sheet + Lookup Tables" />
      <RetroMetricCard label={`${FORMULA_BANK.length + CIE_CONCEPT_CARDS.length} FLASHCARDS`} value={String(FORMULA_BANK.length + CIE_CONCEPT_CARDS.length)} subtext={`${FORMULA_BANK.length} formulas + ${CIE_CONCEPT_CARDS.length} concepts`} onClick={() => onRouteNavigate('/flashcards')} />
      <RetroMetricCard label={`${QUIZ_TOPICS.length} QUIZ TOPICS`} value="1–200" subtext="Up to 12h timer & export" onClick={() => onRouteNavigate('/quizzer')} />
    </div>

    {Array.isArray(CURRENT_RELEASE?.highlights) && CURRENT_RELEASE.highlights.length > 0 && (
      <div className="solver-card-subtle" style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--neon)' }}>
          RELEASE HIGHLIGHTS
        </div>
        <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.86rem', lineHeight: 1.55, color: 'var(--text-main)' }}>
          {CURRENT_RELEASE.highlights.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>
    )}

    <div className="solver-card-subtle about-links-card">
      <div style={{ fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--neon)' }}>
        PROJECT LINKS &amp; CONTACT
      </div>
      <div className="about-links-row">
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="retro-btn retro-btn--secondary retro-btn--sm"
          style={{ textDecoration: 'none' }}
        >
          VIEW SOURCE ON GITHUB ↗
        </a>
        <div className="about-contact-group">
          <a href={CONTACT_MAILTO} className="review-email-address">
            {CONTACT_EMAIL}
          </a>
          <CopyEmailButton />
        </div>
      </div>
    </div>

    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', paddingTop: '6px' }}>
      <RetroButton variant="secondary" onClick={() => onNavigate('references')}>
        OPEN REFERENCES →
      </RetroButton>
      <RetroButton variant="primary" onClick={() => onNavigate('review')}>
        BUG REPORT &amp; RECOMMENDATIONS →
      </RetroButton>
    </div>
  </RetroWindow>
  );
};

/* ─────────────────────────────────────────────────
   SettingsPage — 6 cards (3×2): ACCOUNT · THEME · NUMBER DISPLAY · REVIEW · REFERENCES · ABOUT
───────────────────────────────────────────────── */
const SETTINGS_SECTIONS = ['account', 'theme', 'number-display', 'review', 'references', 'about'];

const SettingsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { section } = useParams();
  const view = SETTINGS_SECTIONS.includes(section) ? section : null; // null | 'account' | 'theme' | 'number-display' | 'review' | 'references' | 'about'
  const setView = (next) => navigate(next ? `/settings/${next}` : '/settings');
  const legacyView = location.state?.initialView;

  // Backwards compatibility: location.state.initialView -> /settings/<view>
  useEffect(() => {
    if (legacyView && SETTINGS_SECTIONS.includes(legacyView)) {
      navigate(`/settings/${legacyView}`, { replace: true });
    }
  }, [legacyView, navigate]);

  if (section && !SETTINGS_SECTIONS.includes(section)) {
    return <Navigate to="/settings" replace />;
  }

  return (
    <div className="settings-page-shell">
      <Navbar
        backTo={view ? () => setView(null) : '/'}
        label={view ? 'RETURN TO SETTINGS' : 'RETURN TO MAIN SYSTEM'}
      />

      <div className="settings-stage">
        {!view ? (
          /* Settings Selection — balanced 3×2 grid */
          <div className="settings-grid">
            <Window
              title="ACCOUNT"
              iconSrc={iconAccount}
              onClick={() => setView('account')}
              altText="Account"
            />
            <Window
              title="THEME"
              iconSrc={iconTheme}
              onClick={() => setView('theme')}
              altText="Change Theme"
            />
            <Window
              title="NUMBER DISPLAY"
              svgIcon={<NumberDisplayIcon />}
              onClick={() => setView('number-display')}
              altText="Number Display Settings"
            />
            <Window
              title="REVIEW"
              iconSrc={iconReview}
              onClick={() => setView('review')}
              altText="Review"
            />
            <Window
              title="REFERENCES"
              svgIcon={<ReferencesIcon />}
              onClick={() => setView('references')}
              altText="Additional References"
            />
            <Window
              title="ABOUT"
              svgIcon={<AboutIcon />}
              onClick={() => setView('about')}
              altText="About Operations Daily"
            />
          </div>
        ) : view === 'account' ? (
          <div className="account-backup-grid">
            <AuthModal onClose={() => setView(null)} />
            <div className="account-backup-right-slot">
              <LocalBackupPanel />
            </div>
          </div>
        ) : view === 'theme' ? (
          <ThemePanel />
        ) : view === 'number-display' ? (
          <NumberDisplayPanel />
        ) : view === 'references' ? (
          <ReferencesPanel />
        ) : view === 'about' ? (
          <AboutPanel onNavigate={setView} onRouteNavigate={(route) => navigate(route)} />
        ) : (
          /* Review = Feedback QR + 5-Star Rating matching Feedback Form.png */
          <ReviewPanel />
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
