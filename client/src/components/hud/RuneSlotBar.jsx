import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Hourglass } from 'lucide-react';
import { playRuneArm, playCeramicTap } from '../utils/soundEngine';

const RUNE_UI_META = {
  carousel: {
    shortName: 'วงเวียน',
    name: 'วงเวียนสลับไพ่',
    icon: '🌀',
    grad: 'linear-gradient(135deg, #D49A2A, #2A9D8F)',
    border: '#F6E0A8',
    tip: 'ทุกคนส่งไพ่ 1 ใบวนตามทิศสุ่ม (พักจั่ว)'
  },
  astral_peek: {
    shortName: 'เนตรส่อง',
    name: 'เนตรคริสตัลส่องมือ',
    icon: '👁️',
    grad: 'linear-gradient(135deg, #6D4EA8, #38BDF8)',
    border: '#BAE6FD',
    tip: 'แอบดูไพ่เพื่อน 2 ใบ 5 วิ แบบลับ (ไม่พักจั่ว)'
  },
  black_hole: {
    shortName: 'หลุมดำ',
    name: 'หลุมดำดูดไพ่',
    icon: '🕳️',
    grad: 'linear-gradient(135deg, #4C1D95, #D946EF)',
    border: '#F0ABFC',
    tip: 'โยนไพ่ 1 ใบยำรวมกองจั่วแล้วคายใบใหม่ (พักจั่ว)'
  }
};

export default function RuneSlotBar({
  runeState,
  recentRuneId = null,
  disabled = false,
  onArmRune
}) {
  const [hoveredSlot, setHoveredSlot] = useState(null);

  const bag = runeState?.bag || [];
  const armedList = runeState?.armed || [];
  const armedRune = armedList[0] || null;
  const maxSlots = runeState?.maxSlots || 3;

  // จัดเรียงช่อง 0..2 จากล่างขึ้นบน (flex-col-reverse)
  const slots = Array.from({ length: maxSlots }, (_, idx) => bag[idx] || null);

  return (
    <div
      data-vfx-anchor="rune-slots"
      className="relative flex flex-col items-center gap-1 select-none shrink-0"
    >
      {/* ป้ายสถานะรูนที่กดตั้งรอจบเทิร์นแล้ว (เห็นเฉพาะเจ้าของ) */}
      <AnimatePresence>
        {armedRune && (() => {
          const meta = RUNE_UI_META[armedRune.type] || RUNE_UI_META.carousel;
          return (
            <motion.div
              key={armedRune.id}
              initial={{ opacity: 0, scale: 0.65, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.65, y: 6 }}
              className="rune-slot-armed-pulse mb-0.5 px-1.5 py-1 rounded-xl border border-white/90 text-white shadow-lg flex flex-col items-center justify-center leading-none"
              style={{ background: meta.grad }}
              title={`${meta.name} พร้อมทำงานทันทีเมื่อจบเทิร์นนี้`}
            >
              <span className="text-xs sm:text-sm leading-none">{meta.icon}</span>
              <span className="mt-0.5 text-[7px] sm:text-[8px] font-black tracking-tight flex items-center gap-0.5 whitespace-nowrap">
                <Hourglass className="w-2 h-2 animate-spin" />
                รอจบเทิร์น
              </span>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* กล่องกระเป๋ารูนแนวตั้ง 3 ช่อง */}
      <div className="cozy-glass rounded-[18px] sm:rounded-[22px] p-1 sm:p-1.5 flex flex-col-reverse items-center gap-1 sm:gap-1.5 shadow-xl border border-white/95">
        {slots.map((rune, slotIdx) => {
          const meta = rune ? RUNE_UI_META[rune.type] || RUNE_UI_META.carousel : null;
          const isNew = Boolean(rune && recentRuneId && rune.id === recentRuneId);
          const isLocked = disabled || Boolean(armedRune);

          if (!rune) {
            return (
              <div
                key={`empty-slot-${slotIdx}`}
                title={`ช่องเก็บรูนที่ ${slotIdx + 1} (ว่าง — สุ่มแนบมากับการจั่วไพ่)`}
                className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border-2 border-dashed border-[#D8CBB8] bg-[#F7F1E8]/65 flex flex-col items-center justify-center text-[#B9A794]"
              >
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-55" />
                <span className="text-[7px] sm:text-[8px] font-bold leading-none mt-0.5 opacity-65">
                  {slotIdx + 1}
                </span>
              </div>
            );
          }

          return (
            <div key={rune.id} className="relative">
              <button
                type="button"
                disabled={isLocked}
                onMouseEnter={() => setHoveredSlot(slotIdx)}
                onMouseLeave={() => setHoveredSlot(null)}
                onClick={() => {
                  if (isLocked) {
                    playCeramicTap();
                    return;
                  }
                  playRuneArm();
                  onArmRune?.(rune);
                }}
                title={`${meta.name}: ${meta.tip} — แตะเพื่อใช้ทันที (ทำงานตอนจบเทิร์น)`}
                className={`relative w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border-2 text-white shadow-md flex flex-col items-center justify-center transition-all active:scale-90 ${
                  isNew ? 'rune-slot-new-pop' : ''
                } ${
                  isLocked
                    ? 'opacity-55 cursor-not-allowed'
                    : 'hover:scale-105 hover:brightness-110 cursor-pointer'
                }`}
                style={{
                  background: meta.grad,
                  borderColor: meta.border,
                  boxShadow: isLocked ? undefined : '0 4px 12px rgba(74, 46, 128, 0.28)'
                }}
              >
                <span className="text-base sm:text-xl leading-none drop-shadow-sm">
                  {meta.icon}
                </span>
                <span className="text-[7px] sm:text-[8px] font-extrabold leading-none mt-0.5 drop-shadow-sm">
                  {meta.shortName}
                </span>
              </button>

              {/* Tooltip รายละเอียดรูนบนจอใหญ่เมื่อชี้เมาส์ */}
              <AnimatePresence>
                {hoveredSlot === slotIdx && (
                  <motion.div
                    initial={{ opacity: 0, x: 6, scale: 0.94 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 4, scale: 0.94 }}
                    className="hidden sm:block absolute right-[calc(100%+10px)] top-1/2 -translate-y-1/2 w-48 rounded-2xl bg-[#241C34]/95 text-white border border-white/25 px-3 py-2 shadow-2xl pointer-events-none z-50 text-left"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold">
                      <span>{meta.icon}</span>
                      <span>{meta.name}</span>
                    </div>
                    <p className="text-[10px] text-white/80 leading-snug mt-1">
                      {meta.tip}
                    </p>
                    <p className="text-[9px] text-[#FFE45E] font-bold mt-1">
                      {armedRune ? '⏳ รอรูนที่ตั้งไว้ทำงานก่อน' : '✨ กดใช้ได้เลย ทำงานตอนจบเทิร์น'}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* ป้ายชื่อกระเป๋าจิ๋วด้านล่าง */}
      <span className="px-1.5 py-0.5 rounded-full bg-[#3B312B]/80 text-[#FFFDF9] text-[8px] sm:text-[9px] font-extrabold tracking-tight shadow-sm whitespace-nowrap">
        รูน {bag.length}/{maxSlots}
      </span>
    </div>
  );
}