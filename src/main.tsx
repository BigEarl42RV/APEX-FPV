/* © 2026 SampsonSystem's LLC. All Rights Reserved. Proprietary & Confidential Software. */
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';
import {
  classifyMapsError,
  hasRecognizedMapsErrorSignal,
  publishMapsError,
} from './utils/mapsErrors';

// Google Maps Platform authorization & error classification
(window as unknown as {gm_authFailure?: () => void}).gm_authFailure = () => {
  publishMapsError(classifyMapsError('gm_authFailure'));
};

const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (hasRecognizedMapsErrorSignal(msg)) {
    publishMapsError(classifyMapsError(msg));
  }
};

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
