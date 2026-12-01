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
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-sm bg-white rounded-3xl border border-[#EBE4D8] p-6 warm-shadow-lg space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F5A623] text-[#2D261E] font-extrabold text-lg flex items-center justify-center mx-auto">
              WP
            </div>
            <h2 className="text-lg font-extrabold text-[#2D261E]">Recovered Safely</h2>
            <p className="text-xs text-[#6E6559]">{this.state.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-extrabold rounded-xl"
            >
              Return to Warm Paper
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
