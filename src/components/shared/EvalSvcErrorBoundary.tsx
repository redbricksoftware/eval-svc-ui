import React from 'react';
import i18next from 'i18next';
import { EVAL_SVC_I18N_NS } from '../../i18n';

interface State {
  error: Error | null;
}

/**
 * Strings shown by the default fallback. Hosts that need other locales pass
 * `strings` (or a full `fallback` render-prop). Defaults are English so the
 * boundary works out-of-the-box.
 */
export interface EvalSvcErrorBoundaryStrings {
  heading: string;
  reset: string;
}

const DEFAULT_STRINGS: EvalSvcErrorBoundaryStrings = {
  heading: 'Eval admin failed to render — refresh to try again.',
  reset: 'Reset',
};

export interface EvalSvcErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: (err: Error, reset: () => void) => React.ReactNode;
  /**
   * Called from componentDidCatch with the thrown error and React's component
   * stack. Lets the host forward render-time crashes to its own telemetry —
   * the boundary itself has no access to the provider's `config.onError`
   * (it can be mounted either side of the provider), so the wiring is explicit.
   */
  onError?: (error: Error, info: React.ErrorInfo) => void;
  /** Overrides for the default fallback copy (ignored when `fallback` is set). */
  strings?: Partial<EvalSvcErrorBoundaryStrings>;
}

export class EvalSvcErrorBoundary extends React.Component<EvalSvcErrorBoundaryProps, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Forward to the host's telemetry. Guarded so a throwing onError can't
    // mask the original render error.
    try {
      this.props.onError?.(error, info);
    } catch {
      // swallow — the boundary's job is to show the fallback, not to crash
      // again on a faulty error handler.
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback(this.state.error, this.reset);
      // Attempt i18n lookups with English DEFAULT_STRINGS as fallbacks so the
      // boundary works before i18n is initialised AND renders translated copy
      // once it is available. The `strings` prop override still wins.
      const i18nStrings: EvalSvcErrorBoundaryStrings = {
        heading: i18next.t(`${EVAL_SVC_I18N_NS}:errorBoundary.heading`, {
          defaultValue: DEFAULT_STRINGS.heading,
        }),
        reset: i18next.t(`${EVAL_SVC_I18N_NS}:errorBoundary.reset`, {
          defaultValue: DEFAULT_STRINGS.reset,
        }),
      };
      const strings = { ...i18nStrings, ...this.props.strings };
      return (
        <div role="alert" className="p-4 text-red-700">
          <p>{strings.heading}</p>
          <p className="mt-1 text-xs text-gray-500">{this.state.error.message}</p>
          <button
            type="button"
            onClick={this.reset}
            className="mt-3 cursor-pointer rounded px-3 py-1 text-sm border border-gray-300 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {strings.reset}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
