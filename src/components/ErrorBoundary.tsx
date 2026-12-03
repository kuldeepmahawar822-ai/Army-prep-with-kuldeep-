import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected application error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-lg rounded-xl border border-red-200 bg-white p-6 text-slate-900 dark:border-red-900/50 dark:bg-[#141B29] dark:text-slate-100">
          <h2 className="text-lg font-bold">Something went wrong</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-4 rounded-lg bg-[#4B5320] px-4 py-2 text-xs font-semibold text-white dark:bg-[#FF9933] dark:text-[#0A1D37]"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
