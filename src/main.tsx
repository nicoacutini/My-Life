import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';
import { ConfirmProvider } from './components/Confirm';
import { AccountGate } from './components/Account';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfirmProvider>
      <AccountGate>
        <App />
      </AccountGate>
    </ConfirmProvider>
  </StrictMode>,
);
