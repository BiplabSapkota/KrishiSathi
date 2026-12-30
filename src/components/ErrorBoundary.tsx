import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      let displayMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string; path?: string };
        if (parsed?.error) {
          displayMsg = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? 'op'} on ${parsed.path})` : ''}`;
        }
      } catch {
        // plain text error
      }
      return (
        <div className="min-h-screen bg-[#f6f7f2] flex items-center justify-center p-6">
          <div className="bg-white border border-[#f5c7c7] rounded-2xl p-6 max-w-md w-full text-center space-y-4">
            <AlertTriangle className="w-10 h-10 text-[#b91c1c] mx-auto" />
            <h1 className="text-lg font-bold text-[#1d2820]">Something went wrong</h1>
            <p className="text-xs text-[#4f5e53] break-words leading-relaxed">{displayMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1b6b44] text-white text-sm font-semibold hover:bg-[#145234]"
            >
              <RotateCw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
