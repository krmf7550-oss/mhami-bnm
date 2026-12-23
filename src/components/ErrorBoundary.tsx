import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'حدث خطأ غير متوقع في النظام.';
    if (readable.startsWith('{') && readable.includes('"operationType"')) {
      try {
        const parsed = JSON.parse(readable) as { error?: string; operationType?: string; path?: string };
        readable = `تعذر إتمام العملية (${parsed.operationType || 'بيانات'}): ${parsed.error || 'تحقق من الصلاحيات.'}`;
      } catch {
        // leave readable as-is
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F6F8F9] flex items-center justify-center p-6 text-[#0D1B21]"
        >
          <div className="w-full max-w-md bg-white border border-[#E2E8EB] rounded-lg p-6 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold text-[#0D1B21]">تعذر عرض الصفحة</h1>
            <p className="text-sm text-[#4B5F68] leading-relaxed">{this.state.message}</p>
            <button
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0E6B5C] hover:bg-[#095246] rounded-md transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة تحميل البرنامج
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
