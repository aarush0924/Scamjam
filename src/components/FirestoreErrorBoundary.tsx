import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class FirestoreErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App boundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let displayText =
        'Something went wrong while loading saved data. Your local session remains safe.';
      if (this.state.message.includes('permission-denied')) {
        displayText =
          'Your account does not have permission for that saved record. Try signing out and back in.';
      }
      return (
        <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#0E1116] text-[#17191E] dark:text-[#F3F4F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-6 space-y-4">
            <h1 className="font-display text-lg font-semibold">
              Before You Pay recovered from an error
            </h1>
            <p className="text-sm text-[#525660] dark:text-[#A1A9B8]">
              {displayText}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
