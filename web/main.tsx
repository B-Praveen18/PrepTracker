import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../src/App';
import { initWebApp } from './bridge';
import './web.css';

const root = createRoot(document.getElementById('root')!);

initWebApp()
  .then(() => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  })
  .catch((error: unknown) => {
    console.error(error);
    root.render(
      <div style={{ padding: 24, color: '#e4e1eb', fontFamily: 'system-ui' }}>
        <h1 style={{ fontSize: 20 }}>PrepTrack could not start</h1>
        <p style={{ marginTop: 8, color: '#c6c5d5' }}>
          {error instanceof Error ? error.message : 'Unknown error'}. Try a current version of Chrome, Edge, Firefox or
          Safari, and make sure private browsing is off.
        </p>
      </div>
    );
  });
