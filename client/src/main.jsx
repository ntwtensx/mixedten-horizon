import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';

const AuditCardPage = lazy(() => import('./pages/AuditCardPage'));
const isAuditCardRoute =
  typeof window !== 'undefined' && /^\/auditcard\/?$/i.test(window.location.pathname);

// ป้องกันการเผลอลากรูปภาพ/ข้อความหลุดติดเมาส์ (ไม่ยุ่งกับ click, tap, ช่องพิมพ์ หรือการปัดไพ่ Framer Motion)
if (typeof window !== 'undefined' && !window.__mixedTenAntiGhostDragBound) {
  window.__mixedTenAntiGhostDragBound = true;
  window.addEventListener('dragstart', (e) => {
    const el = e.target instanceof Element ? e.target : e.target?.parentElement;
    if (el && el.closest('input, textarea, [contenteditable="true"], [draggable="true"], .select-text')) {
      return;
    }
    e.preventDefault();
  });
}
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