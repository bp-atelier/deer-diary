import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme/tokens.css';
import './styles/app.css';
import { initInstallPromptListener } from './pwa/useInstallPrompt';
import { App } from './App';

initInstallPromptListener();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
