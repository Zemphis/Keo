import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import App from './App.tsx';
import { registerServiceWorker } from './app/offline';
import { isDesktop } from './desktop/platform';

registerServiceWorker();
if (isDesktop) void import('./desktop/links').then((m) => m.openExternalLinksInBrowser());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
