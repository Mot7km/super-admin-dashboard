import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import './index.css';
import App from './App.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { ToastProvider } from '../src/components/common/Toast.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { store } from '../src/store';
import { GlobalLoadingOverlay } from '../src/components/common/GlobalLoadingOverlay.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider>
        <LanguageProvider>
          <ToastProvider>
            <AuthProvider>
              <App />
              <GlobalLoadingOverlay />
            </AuthProvider>
          </ToastProvider>
        </LanguageProvider>
      </ThemeProvider>
    </Provider>
  </StrictMode>
);
