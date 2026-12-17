import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';

if (typeof document !== 'undefined') {
  document.documentElement.style.setProperty('color-scheme', 'only light', 'important');
  document.documentElement.style.setProperty('forced-color-adjust', 'none', 'important');
  if (document.body) {
    document.body.style.setProperty('color-scheme', 'only light', 'important');
    document.body.style.setProperty('forced-color-adjust', 'none', 'important');
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
