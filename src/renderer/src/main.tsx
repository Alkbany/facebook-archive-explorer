import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import './theme.css';

class RendererErrorBoundary extends React.Component<
  React.PropsWithChildren,
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Keep diagnostic details on this device; archive paths/content are not sent anywhere.
    console.error('Facebook Archive Explorer renderer error', error, info.componentStack);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          style={{
            minHeight: '100vh',
            padding: '48px 28px',
            color: '#20283a',
            background: '#f4f6fa',
            fontFamily: 'Segoe UI, Arial, sans-serif'
          }}
        >
          <section style={{ maxWidth: 680, margin: '8vh auto', padding: 28, border: '1px solid #e4e9f1', borderRadius: 14, background: '#fff' }}>
            <h1 style={{ marginTop: 0 }}>The archive view could not be displayed</h1>
            <p>The application encountered a display error. Your original Facebook backup was not modified.</p>
            <p>Close and reopen the application. If this happens again, share the error details from the local application log, not your backup files.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{ padding: '10px 16px', border: 0, borderRadius: 8, color: '#fff', background: '#6256c9', cursor: 'pointer' }}
            >
              Reload application
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RendererErrorBoundary>
      <App />
    </RendererErrorBoundary>
  </React.StrictMode>
);
