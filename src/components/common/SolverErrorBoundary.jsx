import React from 'react';

/**
 * SolverErrorBoundary
 * Reusable React Error Boundary wrapping solver result panels so a runtime
 * rendering error displays a clean retro recovery UI instead of a blank screen.
 */
class SolverErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred while rendering results.',
    };
  }

  componentDidCatch(error, info) {
    if (typeof console !== 'undefined' && console.error) {
      console.error('[SolverErrorBoundary]', this.props.solverTitle || 'Solver', error, info);
    }
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="solver-card-subtle"
          role="alert"
          style={{
            width: '100%',
            padding: '20px',
            border: '1.5px solid var(--error-border, #ef4444)',
            backgroundColor: 'var(--error-bg, rgba(127, 29, 29, 0.25))',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            alignItems: 'flex-start',
          }}
        >
          <div
            style={{
              fontSize: '0.92rem',
              fontWeight: 800,
              letterSpacing: '0.1em',
              color: 'var(--error-text, #fca5a5)',
            }}
          >
            {this.props.solverTitle
              ? `DISPLAY ERROR — ${this.props.solverTitle}`
              : 'SOLVER DISPLAY ERROR'}
          </div>
          <p
            style={{
              margin: 0,
              fontSize: '0.84rem',
              lineHeight: 1.5,
              color: 'var(--text-main)',
            }}
          >
            Something went wrong while rendering the solver results. Your inputs have not been lost.
          </p>
          {this.state.errorMessage && (
            <div
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid var(--error-border, #ef4444)',
                background: 'var(--input-bg, #000)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.76rem',
                color: 'var(--error-text, #fca5a5)',
                overflowWrap: 'anywhere',
              }}
            >
              {this.state.errorMessage}
            </div>
          )}
          <button
            type="button"
            className="retro-btn retro-btn--sm"
            onClick={this.handleReset}
            style={{ fontWeight: 800 }}
          >
            RESET / RETRY
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default SolverErrorBoundary;
