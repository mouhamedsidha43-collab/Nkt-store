import {Component, type ErrorInfo, type ReactNode} from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="flex min-h-screen flex-col items-center justify-center bg-[#F2F4F7] px-6 text-center text-[#0A1D13]"
        >
          <div className="w-full max-w-md rounded-3xl border border-black/[0.06] bg-white p-7 shadow-sm">
            <h1 className="font-display text-xl font-extrabold text-[#004A26]">
              حدث خطأ غير متوقع
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              يرجى إعادة تحميل الصفحة للمتابعة بأمان.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-2xl bg-[#006233] px-6 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-[#004A26]"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
