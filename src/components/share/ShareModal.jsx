import { DownloadIcon } from '../common/PodIcons';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { useAuth } from '../../context/AuthContext';
import {
  RetroWindow,
  RetroButton,
  RetroChip,
  RetroField,
  RetroInput,
} from '../common/ui';
import {
  buildSolverShareEnvelope,
  buildVisualShareEnvelope,
  buildQuizShareEnvelope,
  validateShareAntiCheat,
  createShareLink,
  sendDirectShare,
} from '../../services/shareService';

/**
 * ShareModal — Dual-mode sharing dialog (Link & QR + Direct User-to-User Send).
 * Props:
 * - isOpen: boolean
 * - onClose: () => void
 * - kind: 'SOLVER' | 'VISUAL' | 'QUIZ'
 * - sourceData: object (solverType/model/summary, moduleId/config/title, or quiz)
 */
const ShareModal = ({ isOpen, onClose, kind, sourceData }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [tab, setTab] = useState('LINK'); // 'LINK' | 'DIRECT'
  const [shareMode, setShareMode] = useState(() =>
    kind === 'SOLVER'
      ? 'TRY_IT'
      : kind === 'QUIZ'
        ? 'CHALLENGE_FRIEND'
        : 'VISUAL_SNAPSHOT'
  );
  const [expiryDays, setExpiryDays] = useState(30);
  const [note, setNote] = useState('');

  const [linkResult, setLinkResult] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const [recipientQuery, setRecipientQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTab('LINK');
    setShareMode(
      kind === 'SOLVER'
        ? 'TRY_IT'
        : kind === 'QUIZ'
          ? 'CHALLENGE_FRIEND'
          : 'VISUAL_SNAPSHOT'
    );
    setLinkResult(null);
    setQrDataUrl('');
    setCopied(false);
    setStatusMsg('');
    setErrorMsg('');
    setNote('');
    setRecipientQuery('');
  }, [isOpen, kind, sourceData]);

  const envelope = useMemo(() => {
    if (!sourceData) return null;
    if (kind === 'SOLVER') {
      return buildSolverShareEnvelope({
        solverType: sourceData.solverType,
        model: sourceData.model || {},
        mode: shareMode,
        summary: sourceData.summary || '',
        title: sourceData.title || '',
        note,
      });
    }
    if (kind === 'VISUAL') {
      return buildVisualShareEnvelope({
        moduleId: sourceData.moduleId,
        config: sourceData.config || {},
        title: sourceData.title || '',
        note,
      });
    }
    return buildQuizShareEnvelope({
      quiz: sourceData.quiz || sourceData,
      mode: shareMode,
      note,
    });
  }, [kind, sourceData, shareMode, note]);

  const altModeCheck = useMemo(() => {
    if (!sourceData) return { ok: true };
    if (kind === 'SOLVER') {
      return validateShareAntiCheat(
        buildSolverShareEnvelope({
          solverType: sourceData.solverType,
          model: sourceData.model || {},
          mode: 'WITH_SOLUTION',
        })
      );
    }
    if (kind === 'QUIZ') {
      return validateShareAntiCheat(
        buildQuizShareEnvelope({
          quiz: sourceData.quiz || sourceData,
          mode: 'REVIEW_SNAPSHOT',
        })
      );
    }
    return { ok: true };
  }, [kind, sourceData]);

  useEffect(() => {
    if (!linkResult?.shareUrl || linkResult.shareUrl.length > 2600) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    QRCode.toDataURL(linkResult.shareUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#052e16', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [linkResult]);

  if (!isOpen || !envelope) return null;

  const handleGenerateLink = async () => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    setCopied(false);
    const res = await createShareLink(envelope, { expiryDays });
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'FAILED TO GENERATE SHARE LINK.');
      return;
    }
    setLinkResult(res);
    setStatusMsg(
      res.isInline
        ? 'STATELESS LINK READY (WORKS OFFLINE & FOR GUESTS).'
        : 'SHORT SHARE LINK CREATED.'
    );
  };

  const handleCopy = async () => {
    if (!linkResult?.shareUrl) return;
    try {
      await navigator.clipboard.writeText(linkResult.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('CLIPBOARD BLOCKED — PLEASE SELECT AND COPY THE LINK MANUALLY.');
    }
  };

  const handleDownloadQR = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `operations-daily-share-${kind.toLowerCase()}.png`;
    a.click();
  };

  const handleDirectSend = async () => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    const res = await sendDirectShare({ recipientQuery, envelope });
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'FAILED TO SEND ITEM.');
      return;
    }
    setStatusMsg(`✓ SENT DIRECTLY TO ${res.recipientName}!`);
    setRecipientQuery('');
  };

  const badgeText =
    kind === 'SOLVER'
      ? `SOLVER · ${envelope.payload.solverType}`
      : kind === 'VISUAL'
        ? `VISUAL · ${envelope.payload.moduleId}`
        : `QUIZ · ${envelope.payload.items?.length || 0} ITEMS`;

  return (
    <div
      className="share-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Share Item"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="share-modal-card">
        <RetroWindow
          title={`SHARE ${kind}`}
          autoHeight
          rightSlot={
            <RetroButton size="sm" onClick={onClose} aria-label="Close share dialog">
              × CLOSE
            </RetroButton>
          }
          bodyStyle={{ gap: '14px' }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <RetroChip as="span" active>
              {badgeText}
            </RetroChip>
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main)' }}>
              {envelope.title}
            </span>
          </div>

          {kind === 'SOLVER' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <RetroChip active={shareMode === 'TRY_IT'} onClick={() => setShareMode('TRY_IT')}>
                TRY IT (INPUTS ONLY)
              </RetroChip>
              <RetroChip
                active={shareMode === 'WITH_SOLUTION'}
                onClick={() => {
                  if (altModeCheck.ok) setShareMode('WITH_SOLUTION');
                }}
                disabled={!altModeCheck.ok}
              >
                {altModeCheck.ok ? 'WITH SOLUTION' : '🔒 WITH SOLUTION (DAILY LOCK)'}
              </RetroChip>
            </div>
          )}

          {kind === 'QUIZ' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <RetroChip
                active={shareMode === 'CHALLENGE_FRIEND'}
                onClick={() => setShareMode('CHALLENGE_FRIEND')}
              >
                CHALLENGE FRIEND (LOCKED)
              </RetroChip>
              <RetroChip
                active={shareMode === 'REVIEW_SNAPSHOT'}
                onClick={() => {
                  if (altModeCheck.ok) setShareMode('REVIEW_SNAPSHOT');
                }}
                disabled={!altModeCheck.ok}
              >
                {altModeCheck.ok ? 'REVIEW SNAPSHOT' : '🔒 REVIEW (ONGOING)'}
              </RetroChip>
            </div>
          )}

          {!altModeCheck.ok && (
            <div style={{ fontSize: '0.76rem', color: 'var(--warning-text, #f59e0b)', lineHeight: 1.4 }}>
              {altModeCheck.error}
            </div>
          )}

          <RetroField label="Optional Note (max 200 chars)">
            <RetroInput
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 200))}
              placeholder="e.g., Try solving this before our exam!"
            />
          </RetroField>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-panel, #333333)', paddingBottom: '10px' }}>
            <RetroChip active={tab === 'LINK'} onClick={() => setTab('LINK')}>
              LINK &amp; QR CODE
            </RetroChip>
            <RetroChip active={tab === 'DIRECT'} onClick={() => setTab('DIRECT')}>
              SEND TO USER
            </RetroChip>
          </div>

          {tab === 'LINK' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
                  EXPIRY:
                </span>
                <RetroChip active={expiryDays === 30} onClick={() => setExpiryDays(30)}>
                  30 DAYS
                </RetroChip>
                <RetroChip active={expiryDays === 0} onClick={() => setExpiryDays(0)}>
                  NEVER
                </RetroChip>
              </div>

              <RetroButton onClick={handleGenerateLink} disabled={busy}>
                {busy ? 'GENERATING...' : linkResult ? 'REGENERATE SHARE LINK ↗' : 'GENERATE SHARE LINK ↗'}
              </RetroButton>

              {linkResult?.shareUrl && (
                <>
                  <div className="share-link-row">
                    <RetroInput
                      readOnly
                      value={linkResult.shareUrl}
                      onFocus={(e) => e.target.select()}
                      style={{ flex: '1 1 220px', fontSize: '0.8rem' }}
                    />
                    <RetroButton onClick={handleCopy}>
                      {copied ? '✓ COPIED' : 'COPY LINK'}
                    </RetroButton>
                  </div>

                  {qrDataUrl ? (
                    <div className="share-qr-box">
                      <img src={qrDataUrl} alt="Share QR Code" className="share-qr-img" />
                      <RetroButton size="sm" onClick={handleDownloadQR}>
                        DOWNLOAD QR <DownloadIcon />
                      </RetroButton>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Link is too long for a compact QR code — use COPY LINK above.
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {!user ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px', border: '1.5px solid var(--border-panel, #333333)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-dim)', lineHeight: 1.5 }}>
                    Sign in with Google to send Solvers, Visuals, or Quizzes directly to another registered operator&apos;s inbox.
                  </div>
                  <RetroButton
                    onClick={() => {
                      onClose();
                      navigate('/settings/account');
                    }}
                  >
                    SIGN IN WITH GOOGLE →
                  </RetroButton>
                </div>
              ) : (
                <>
                  <RetroField label="Recipient Email or Display Name">
                    <RetroInput
                      value={recipientQuery}
                      onChange={(e) => setRecipientQuery(e.target.value)}
                      placeholder="operator@example.com or Display Name"
                    />
                  </RetroField>
                  <RetroButton
                    onClick={handleDirectSend}
                    disabled={busy || recipientQuery.trim().length < 2}
                  >
                    {busy ? 'SENDING...' : 'SEND DIRECTLY →'}
                  </RetroButton>
                </>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="status-banner-error" role="alert">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1.5px solid var(--neon)',
                color: 'var(--neon)',
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              {statusMsg}
            </div>
          )}
        </RetroWindow>
      </div>
    </div>
  );
};

export default ShareModal;
