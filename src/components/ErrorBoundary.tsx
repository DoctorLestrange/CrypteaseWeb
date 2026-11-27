import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Keep error handling local without external telemetry
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-paper-100 p-6 text-ink-900 dark:bg-graphite-900 dark:text-graphite-100">
          <div className="w-full max-w-md rounded-2xl border border-paper-300 bg-paper-50 p-6 dark:border-graphite-700 dark:bg-graphite-850">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
              <h1 className="font-display text-lg font-semibold">Something went wrong</h1>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-700 dark:text-graphite-200">
              Cryptease encountered an unexpected interface error. All encryption stays strictly inside
              your browser; reload to restore a fresh session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cobalt-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cobalt-700 dark:bg-cobalt-500 dark:hover:bg-cobalt-600"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reload Cryptease</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
