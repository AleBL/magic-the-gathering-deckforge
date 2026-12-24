import { createRoot } from 'react-dom/client';
// Bundled, not fetched from Google Fonts: an offline-first app must not lose its type when the
// network goes, and the PWA precache and the Electron bundle both pick up the woff2 files.
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import '@fontsource-variable/alegreya';
import '@fontsource-variable/cinzel';
import '@fontsource/cinzel-decorative/700.css';
import './index.css';
import './plugins/i18n';
import { useEffect } from 'react';
import App from './App';
import ErrorBoundary from './components/ui/ErrorBoundary';

function AppWithCallbackAfterRender() {
  useEffect(() => {
    window.postMessage({ payload: 'removeLoading' }, '*');
  }, []);
  return <App />;
}

const container = document.getElementById('root') as HTMLElement;
const root = createRoot(container);

root.render(
  <ErrorBoundary>
    <AppWithCallbackAfterRender />
  </ErrorBoundary>
);
