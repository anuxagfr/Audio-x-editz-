import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { PlaylistProvider } from './context/PlaylistContext';
import { DownloadProvider } from './context/DownloadContext';
import { BrowserRouter as Router } from 'react-router-dom';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <PlaylistProvider>
          <DownloadProvider>
            <Router>
              <App />
            </Router>
          </DownloadProvider>
        </PlaylistProvider>
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>,
);
