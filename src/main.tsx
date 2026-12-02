import {Component, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

/**
 * Global crash guard: if anything throws during render, show a friendly
 * reload screen instead of the infamous white screen.
 */
class CrashGuard extends Component<{children: ReactNode}, {hasError: boolean}> {
  state = {hasError: false};

  static getDerivedStateFromError() {
    return {hasError: true};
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
