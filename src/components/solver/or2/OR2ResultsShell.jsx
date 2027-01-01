import { DownloadIcon } from '../../common/PodIcons';
import React, { useState, useEffect } from 'react';
import StepNavigator from '../StepNavigator';
import MathText from '../../common/MathText';
import ShareModal from '../../share/ShareModal';
import { useNumberFormat } from '../../../context/NumberFormatContext';
import { formatEmbeddedFractions } from '../../../services/numberFormatService';

/**
 * OR2ResultsShell
 * Shared Given -> Solution Steps -> Final Answer frame with Reset + JSON/CSV export bar.
 */
const OR2ResultsShell = ({
  results,
  onReset,
  onExportJSON,
  onExportCSV,
  csvLabel = 'EXPORT CSV',
  preserveProseDecimals = false,
  sharePayload = null,
  renderStep,
}) => {
  const { formatConfig } = useNumberFormat();
  const steps = results?.steps || [];
  const [activeStep, setActiveStep] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    setActiveStep(0);
  }, [results]);

  if (!results || steps.length === 0) return null;

  const safeStep = Math.min(activeStep, steps.length - 1);
  const currentStep = steps[safeStep];
  const isFinal = safeStep === steps.length - 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
      <StepNavigator
        activeStep={safeStep}
        totalSteps={steps.length}
        onStepChange={setActiveStep}
      />

      <div className="solver-card-subtle" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid var(--border-panel, #333333)', paddingBottom: '10px' }}>
          <div>
            <div style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '0.1em' }}>
              <MathText text={currentStep.title} />
            </div>
            {currentStep.description && (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', letterSpacing: '0.08em', marginTop: '2px' }}>
                <MathText
                  text={
                    preserveProseDecimals && formatConfig?.mode !== 'decimal'
                      ? currentStep.description
                      : formatEmbeddedFractions(currentStep.description, formatConfig)
                  }
                />
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {sharePayload && (
              <button type="button" onClick={() => setShareOpen(true)} className="retro-btn retro-btn--sm">
                SHARE ↗
              </button>
            )}
            {onReset && (
              <button type="button" onClick={onReset} className="retro-btn retro-btn--sm">
                EDIT INPUTS
              </button>
            )}
          </div>
        </div>

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {renderStep(currentStep, safeStep, isFinal)}
        </div>

        {isFinal && (onExportJSON || onExportCSV) && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              alignItems: 'center',
              paddingTop: '12px',
              borderTop: '1px solid var(--border-panel, #333333)',
            }}
          >
            <span style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-main)' }}>
              DATA EXPORT:
            </span>
            {onExportJSON && (
              <button type="button" onClick={onExportJSON} className="retro-btn retro-btn--sm">
                EXPORT JSON <DownloadIcon />
              </button>
            )}
            {onExportCSV && (
              <button type="button" onClick={onExportCSV} className="retro-btn retro-btn--sm">
                {csvLabel} <DownloadIcon />
              </button>
            )}
          </div>
        )}
      </div>
      {sharePayload && (
        <ShareModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          kind="SOLVER"
          sourceData={sharePayload}
        />
      )}
    </div>
  );
};

export default OR2ResultsShell;
