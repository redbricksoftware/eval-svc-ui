import React from 'react';

interface State {
  error: Error | null;
}

export interface EvalSvcErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: (err: Error, reset: () => void) => React.ReactNode;
}

export class EvalSvcErrorBoundary extends React.Component<EvalSvcErrorBoundaryProps, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback(this.state.error, this.reset);
      return (
        <div role="alert" style={{ padding: '1rem', color: '#b91c1c' }}>
          <p>Eval admin failed to render — refresh to try again.</p>
          <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
            {this.state.error.message}
          </p>
          <button
            type="button"
            onClick={this.reset}
            style={{ marginTop: '0.75rem', padding: '0.25rem 0.75rem', cursor: 'pointer' }}
          >
            Reset
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
