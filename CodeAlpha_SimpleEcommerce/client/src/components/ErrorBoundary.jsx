import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unexpected interface error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertTriangle size={26} />
          </span>
          <h1 className="mt-5 text-xl font-extrabold tracking-tight text-slate-900">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            The page hit an unexpected error. Reloading usually fixes it. If the problem continues,
            clear your browser storage and sign in again.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn btn-primary"
            >
              <RotateCcw size={16} /> Reload page
            </button>
            <a href="/" className="btn btn-secondary">
              Go to homepage
            </a>
          </div>
        </div>
      </div>
    );
  }
}
