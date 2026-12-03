import './polyfills';
import {Component, type ErrorInfo, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

/**
 * Global crash guard: if anything throws during render, show a friendly
 * reload screen instead of the infamous white screen.
 */
type CrashState = {hasError: boolean; message: string; showDetails: boolean};

const CRASH_LOOP_KEY = 'sillon_crash_count';

class CrashGuard extends Component<{children: ReactNode}, CrashState> {
  state: CrashState = {hasError: false, message: '', showDetails: false};

  static getDerivedStateFromError(error: unknown): Partial<CrashState> {
    const msg =
      error instanceof Error
        ? `${error.name}: ${error.message}`
        : String(error);
    return {hasError: true, message: msg};
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // Keep the technical details for the bug report / logcat.
    console.error('[Sillon] crash:', error, info?.componentStack);
    const stack = error instanceof Error && error.stack ? error.stack : '';
    this.setState((s) => ({
      message: `${s.message}\n${stack}\n${info?.componentStack ?? ''}`.trim(),
    }));
    try {
      const n = Number(window.localStorage.getItem(CRASH_LOOP_KEY) || '0') + 1;
      window.localStorage.setItem(CRASH_LOOP_KEY, String(n));
      // Crashed twice in a row: saved settings are the most likely culprit, drop them.
      if (n >= 2) {
        Object.keys(window.localStorage)
          .filter((k) => k.startsWith('sillon_') && k !== CRASH_LOOP_KEY)
          .forEach((k) => window.localStorage.removeItem(k));
      }
    } catch {
      /* storage unavailable */
    }
  }

  componentDidMount() {
    // If the app stays up for a few seconds, it's healthy again.
    window.setTimeout(() => {
      if (!this.state.hasError) {
        try {
          window.localStorage.removeItem(CRASH_LOOP_KEY);
        } catch {
          /* ignore */
        }
      }
    }, 5000);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          style={{
            minHeight: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            background: '#101418',
            color: '#E6E8EF',
            fontFamily: 'system-ui, sans-serif',
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div style={{fontSize: 40}}>🎧</div>
          <h1 style={{fontSize: 20, margin: 0}}>سیلون</h1>
          <p style={{opacity: 0.7, margin: 0}}>یک خطای غیرمنتظره رخ داد.</p>
          <button
            onClick={() => this.setState((s) => ({showDetails: !s.showDetails}))}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#9AA4B2',
              fontSize: 13,
              textDecoration: 'underline',
              cursor: 'pointer',
            }}
          >
            جزئیات خطا
          </button>
          {this.state.showDetails && (
            <pre
              dir="ltr"
              style={{
                maxWidth: '100%',
                maxHeight: '35vh',
                overflow: 'auto',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontSize: 11,
                textAlign: 'left',
                background: '#1A1F26',
                padding: 12,
                borderRadius: 12,
                margin: 0,
              }}
            >
              {this.state.message}
            </pre>
          )}
          <button
            onClick={() => {
              this.setState({hasError: false});
              window.location.reload();
            }}
            style={{
              padding: '10px 28px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.2)',
              background: '#2A3038',
              color: '#fff',
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            تلاش دوباره
          </button>
          <button
            onClick={() => {
              try {
                Object.keys(window.localStorage)
                  .filter((k) => k.startsWith('sillon_'))
                  .forEach((k) => window.localStorage.removeItem(k));
              } catch {
                /* ignore */
              }
              window.location.reload();
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#9AA4B2',
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            بازنشانی تنظیمات و اجرای دوباره
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <CrashGuard>
    <App />
  </CrashGuard>
);
