import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import GoldenGuideFairy from '../utils/GoldenGuideFairy';

function measureAnchorRect(selector, fallbackSelector) {
  if (typeof document === 'undefined') return null;
  const pick = (sel) => {
    if (!sel) return null;
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r || (r.width < 2 && r.height < 2)) return null;
    return {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2
    };
  };
  return pick(selector) || pick(fallbackSelector);
}

function GhostPointerHand({ gesture = 'tap' }) {
  const isSwipe = gesture === 'swipe_up';
  return (
    <motion.div
      key={gesture}
      initial={isSwipe ? { opacity: 0, y: 26, scale: 0.9 } : { opacity: 0, scale: 1.15 }}
      animate={
        isSwipe
          ? {
              opacity: [0, 1, 1, 0],
              y: [26, 10, -48, -68],
              scale: [0.95, 1.04, 0.98, 0.85]
            }
          : {
              opacity: [0.85, 1, 0.85],
              scale: [1, 0.84, 1],
              y: [0, 5, 0]
            }
      }
      transition={{
        duration: isSwipe ? 1.45 : 1.05,
        repeat: Infinity,
        ease: 'easeInOut'
      }}
      className="relative flex flex-col items-center pointer-events-none"
    >
      {/* หางลำแสงสีทองตอนทำท่าปัดขึ้น */}
      {isSwipe && (
        <div
          aria-hidden="true"
          className="absolute top-6 w-2 h-14 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#F59E0B]/70 to-transparent blur-[1px]"
        />
      )}

      {/* วงคลื่นตอนแตะ */}
      {!isSwipe && (
        <motion.span
          aria-hidden="true"
          animate={{ scale: [0.5, 1.85], opacity: [0.85, 0] }}
          transition={{ duration: 1.05, repeat: Infinity, ease: 'easeOut' }}
          className="absolute -top-2 w-8 h-8 rounded-full border-2 border-[#FEF08A]"
        />
      )}

      {/* ไอคอนมือน้อยชี้สีครีมขอบทอง */}
      <svg
        width="36"
        height="36"
        viewBox="0 0 48 48"
        fill="none"
        className="drop-shadow-[0_6px_12px_rgba(32,18,8,0.45)]"
        aria-hidden="true"
      >
        <path
          d="M21 8 C21 5.8 22.8 4 25 4 C27.2 4 29 5.8 29 8 V21 H31.5 C33.4 21 35 22.6 35 24.5 V25 H36.5 C38.4 25 40 26.6 40 28.5 V32 C40 38.6 34.6 44 28 44 H22.5 C17.8 44 13.7 41 12.2 36.6 L9.3 28.4 C8.6 26.4 9.7 24.2 11.7 23.6 C13.5 23 15.5 23.9 16.3 25.6 L19 30.8 V21 H21 V8 Z"
          fill="#FFFDF5"
          stroke="#B45309"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <circle cx="25" cy="9" r="2.2" fill="#FDE047" />
      </svg>
    </motion.div>
  );
}

export default function TutorialStagePointerLayer({
  open = false,
  pointerCue = null,
  anticipationCardId = null,
  mood = 'point'
}) {
  const [targetRect, setTargetRect] = useState(null);

  const anchor = pointerCue?.anchor || '';
  const fallbackAnchor = pointerCue?.fallbackAnchor || '';
  const label = pointerCue?.label || '';
  const gesture = pointerCue?.gesture || 'none';
  const color = pointerCue?.color || '#F59E0B';
  const fairySide = pointerCue?.fairySide || 'right';

  // ยกการ์ดใบที่จะทิ้งล่วงหน้า (Anticipation Lift) ผ่าน CSS class โดยไม่แตะ React state ของ CardHandTray
  useEffect(() => {
    if (!open || !anticipationCardId || typeof document === 'undefined') return undefined;

    let appliedEl = null;
    const applyLift = () => {
      const el = document.querySelector(`[data-card-id="${anticipationCardId}"]`);
      if (el && el !== appliedEl) {
        if (appliedEl) appliedEl.classList.remove('tutorial-card-anticipate');
        el.classList.add('tutorial-card-anticipate');
        appliedEl = el;
      }
    };

    applyLift();
    const raf = requestAnimationFrame(applyLift);
    const poll = setInterval(applyLift, 220);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(poll);
      if (appliedEl) appliedEl.classList.remove('tutorial-card-anticipate');
    };
  }, [open, anticipationCardId]);

  // วัดพิกัด DOM จริงของเป้าหมาย (อัปเดตเฉพาะเมื่อพิกัดเปลี่ยนเกิน 1.5px กันเรนเดอร์ซ้ำ)
  useEffect(() => {
    if (!open || !anchor) {
      setTargetRect((prev) => (prev === null ? prev : null));
      return undefined;
    }

    const update = () => {
      const next = measureAnchorRect(anchor, fallbackAnchor);
      setTargetRect((prev) => {
        if (!next && !prev) return prev;
        if (!next || !prev) return next;
        if (
          Math.abs(next.cx - prev.cx) < 1.5 &&
          Math.abs(next.cy - prev.cy) < 1.5 &&
          Math.abs(next.width - prev.width) < 2 &&
          Math.abs(next.height - prev.height) < 2
        ) {
          return prev;
        }
        return next;
      });
    };

    update();
    const raf = requestAnimationFrame(update);
    const interval = setInterval(update, 220);
    window.addEventListener('resize', update);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(interval);
      window.removeEventListener('resize', update);
    };
  }, [open, anchor, fallbackAnchor]);

  if (!open || !pointerCue || !targetRect || typeof document === 'undefined') return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 640;

  // คำนวณจุดวางวงแหวนสปอตไลต์, ลูกศร และนางฟ้าบินโฉบให้ไม่ล้นจอและไม่ทับแถบผู้กำกับด้านบน
  const ringW = Math.max(58, Math.min(isMobile ? 210 : 320, targetRect.width + 20));
  const ringH = Math.max(58, Math.min(165, targetRect.height + 20));

  const labelTop = Math.max(156, targetRect.top - 52);
  const labelLeft = Math.max(96, Math.min(vw - 96, targetRect.cx));

  const fairyOffsetX = fairySide === 'left' ? -(ringW * 0.5 + (isMobile ? 28 : 46)) : ringW * 0.5 + (isMobile ? 28 : 46);
  const fairyX = Math.max(44, Math.min(vw - 44, targetRect.cx + fairyOffsetX));
  const fairyY = Math.max(176, Math.min(vh - 68, targetRect.cy - 18));

  const content = (
    <div className="fixed inset-0 z-[90] pointer-events-none overflow-hidden select-none">
      {/* 1. วงแหวนสปอตไลต์สีทองกระเพื่อมรอบเป้าหมาย */}
      <motion.div
        animate={{
          left: targetRect.cx - ringW / 2,
          top: targetRect.cy - ringH / 2,
          width: ringW,
          height: ringH
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="absolute rounded-[22px] tutorial-spotlight-ring"
        style={{
          borderColor: color,
          boxShadow: `0 0 24px ${color}88, inset 0 0 16px ${color}44`
        }}
      />

      {/* 2. ลูกศรเวทมนตร์สีทอง + ป้ายนำสายตาเหนือจุดเป้าหมาย */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`arrow-${anchor}-${label}`}
          initial={{ opacity: 0, y: -12, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          style={{ left: labelLeft, top: labelTop }}
          className="absolute -translate-x-1/2 flex flex-col items-center"
        >
          {label && (
            <div
              className="px-3 py-1 rounded-full border-2 border-[#FEF08A] text-white text-[10.5px] sm:text-xs font-black shadow-[0_8px_22px_rgba(24,14,6,0.42)] whitespace-nowrap"
              style={{
                background: `linear-gradient(125deg, #2D1F17 0%, ${color} 100%)`
              }}
            >
              ✦ {label}
            </div>
          )}

          {/* ลูกศรเด้งชี้ลงสู่เป้าหมาย */}
          <motion.svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            animate={{ y: [0, 7, 0] }}
            transition={{ duration: 0.95, repeat: Infinity, ease: 'easeInOut' }}
            className="mt-0.5 drop-shadow-[0_4px_10px_rgba(180,100,10,0.65)]"
            aria-hidden="true"
          >
            <path
              d="M16 4 V22 M8 16 L16 25 L24 16"
              stroke="#FEF08A"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M16 4 V22 M8 16 L16 25 L24 16"
              stroke={color}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.svg>
        </motion.div>
      </AnimatePresence>

      {/* 3. มือน้อยสาธิตท่าทางแตะ / ปัดขึ้น */}
      {gesture !== 'none' && (
        <motion.div
          animate={{
            left: targetRect.cx,
            top: targetRect.cy + (gesture === 'swipe_up' ? 8 : 12)
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className="absolute -translate-x-1/2 -translate-y-1/2"
        >
          <GhostPointerHand gesture={gesture} />
        </motion.div>
      )}

      {/* 4. นางฟ้าสีทองบินโฉบมาลอยข้างจุดที่กำลังสอน */}
      <motion.div
        animate={{
          left: fairyX,
          top: fairyY,
          scaleX: fairySide === 'left' ? 1 : -1
        }}
        transition={{ type: 'spring', stiffness: 135, damping: 18 }}
        className="absolute -translate-x-1/2 -translate-y-1/2"
      >
        <GoldenGuideFairy mood={mood} size={isMobile ? 58 : 74} />
      </motion.div>
    </div>
  );

  return createPortal(content, document.body);
}
