import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';

const AuditCardPage = lazy(() => import('./pages/AuditCardPage'));
const isAuditCardRoute =
  typeof window !== 'undefined' && /^\/auditcard\/?$/i.test(window.location.pathname);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      {isAuditCardRoute ? (
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#161110] text-[#FEF08A] flex items-center justify-center text-sm font-bold">
              กำลังเปิดหน้า /auditcard...
            </div>
          }
        >
          <AuditCardPage />
        </Suspense>
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </React.StrictMode>
);