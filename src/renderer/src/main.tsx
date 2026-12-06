import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './workspace.css';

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
        <main className="fatal-screen" role="alert">
          <section className="fatal-card">
            <h1>The archive view could not be displayed</h1>
            <p>The application encountered a display error. Your original Facebook backup was not modified.</p>
            <p>Close and reopen the application. If this happens again, share the error details from the local application log, not your backup files.</p>
            <button type="button" onClick={() => window.location.reload()}>Reload application</button>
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
