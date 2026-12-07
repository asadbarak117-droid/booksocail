import React from 'react';
import ReactDOM from 'react-dom/client';
import { AuthProvider } from '@bookscial/auth-client';
import App from './app/App';
import '@bookscial/ui/styles.css';
import './styles/admin.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider><App /></AuthProvider>
  </React.StrictMode>,
);
