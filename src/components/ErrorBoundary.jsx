import React from 'react';
import { RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Errore imprevisto di rendering.',
    };
  }

  componentDidCatch(error, info) {
    console.error('CineDuo ErrorBoundary:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0c10] p-6 text-center text-zinc-100">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#141722] p-7 shadow-2xl">
          <div className="text-3xl">🎬</div>
          <h1 className="mt-3 font-display text-2xl font-bold text-white">
            Qualcosa è andato storto
          </h1>
          <p className="mt-2 text-xs text-zinc-400">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-zinc-950"
          >
            <RefreshCw className="h-4 w-4" />
            Ricarica pagina
          </button>
        </div>
      </div>
    );
  }
}
