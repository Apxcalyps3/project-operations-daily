/**
 * Main Application Entry Point
 * Mounts the root React component into the DOM.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App.jsx';
import './assets/styles/global.css';

// Flat Mode (#38): restore reduced motion/glow preference before first paint
try {
  if (localStorage.getItem('pod_flat_mode') === '1') document.documentElement.dataset.flat = 'true';
} catch {
  // ignore storage errors
}

/* ============================================================
   Application Bootstrap
   ============================================================ */
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Analytics />
  </React.StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Non-fatal: app remains functional without service worker
    });
  });
}
