import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'പ്രതീക്ഷിക്കാത്ത ഒരു സാങ്കേതിക പിശക് സംഭവിച്ചു.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error) {
        if (parsed.error.toLowerCase().includes('permission')) {
          readable = 'ഈ വിവരങ്ങൾ ആക്സസ് ചെയ്യാൻ നിങ്ങൾക്ക് അനുമതിയില്ല. ദയവായി ശരിയായ അക്കൗണ്ട് വഴി ലോഗിൻ ചെയ്യുക.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      if (error.message) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF8F2] flex items-center justify-center p-6">
          <div className="glass-card rounded-3xl max-w-md w-full p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-5">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 mb-2">
              ക്ഷമിക്കണം, ഒരു പിശക് സംഭവിച്ചു
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold text-sm shadow-lg shadow-orange-500/25 hover:brightness-105 active:scale-[0.98] transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              വീണ്ടും ശ്രമിക്കുക
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
