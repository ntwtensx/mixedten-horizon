import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Layers, Hand } from 'lucide-react';
import RuneIcon from '../utils/RuneIcon';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';
import { playCeramicTap, playRuneArm } from '../utils/soundEngine';

const HONEY_SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];

export default function RuneTargetPickerModal({ rune, onConfirm, onClose }) {
  if (!rune || typeof document === 'undefined') return null;

  const isHoney = rune.type === 'sticky_honey';
  const isAcid = rune.type === 'acidic_brew';

  const modalContent = (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => {
          playCeramicTap();
          onClose?.();
        }}
        className="fixed inset-0 z-[120] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 10 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
          className="cozy-glass rounded-[28px] p-5 w-full max-w-[380px] shadow-2xl border-2 border-white/95"
        >
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-md border border-white/80 shrink-0"
                style={{
                  background: isHoney
                    ? 'linear-gradient(135deg, #F59E0B, #B45309)'
                    : 'linear-gradient(135deg, #84CC16, #15803D)'
                }}
              >
                <RuneIcon type={rune.type} size={28} />
              </div>
              <div>
                <h3 className="text-base font-black text-[#3B312B] leading-tight">
                  {isHoney ? 'เลือกเบอร์รี่วางกับดักน้ำผึ้ง' : 'เลือกกองวางน้ำยากรดกัดกร่อน'}
                </h3>
                <p className="text-[11px] font-medium text-[#7D6C5E] mt-0.5">
                  {isHoney
                    ? 'หยดน้ำผึ้งจะเกาะบนกองจั่ว ทุกคนเห็นชัดเจน (ทำงาน 1 ครั้ง)'
                    : 'น้ำยากรดจะเดือดบนกองที่เลือก ใครหยิบโดนละลายการ์ด 1 ใบจบเทิร์นทันที'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playCeramicTap();
                onClose?.();
              }}
              className="p-1.5 rounded-full bg-black/5 hover:bg-black/10 text-[#5B4D42] cursor-pointer"
              aria-label="ปิด"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {isHoney && (
            <div className="grid grid-cols-2 gap-2.5 mt-3">
              {HONEY_SUITS.map((suitKey) => {
                const s = SUIT_META[suitKey];
                return (
                  <button
                    key={suitKey}
                    type="button"
                    onClick={() => {
                      playRuneArm();
                      onConfirm?.({ suit: suitKey });
                    }}
                    className="group relative rounded-2xl p-3 border-2 flex flex-col items-center gap-1.5 shadow-sm hover:scale-[1.03] active:scale-95 transition-all cursor-pointer overflow-hidden"
                    style={{
                      background: s.cardBg,
                      borderColor: s.borderColor
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-2 opacity-85"
                      style={{ background: `linear-gradient(90deg, #FBBF24, ${s.color}, #F59E0B)` }}
                    />
                    <BerryIcon suit={suitKey} size={42} className="drop-shadow-md group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-black" style={{ color: s.darkColor }}>
                      {s.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {isAcid && (
            <div className="grid grid-cols-2 gap-3 mt-3">
              <button
                type="button"
                onClick={() => {
                  playRuneArm();
                  onConfirm?.({ pile: 'deck' });
                }}
                className="rounded-2xl p-4 border-2 border-[#A3E635] bg-gradient-to-br from-[#F7FEE7] to-[#DCFCE7] hover:scale-[1.03] active:scale-95 transition-all flex flex-col items-center gap-2 shadow-sm cursor-pointer"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#65A30D] text-white flex items-center justify-center shadow">
                  <Hand className="w-5 h-5" />
                </div>
                <span className="text-sm font-black text-[#1A2E05]">กองจั่วกลาง</span>
                <span className="text-[10px] font-bold text-[#3F6212] text-center leading-snug">
                  ใครจั่วจากกองกลางโดนกรดละลาย 1 ใบ
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playRuneArm();
                  onConfirm?.({ pile: 'discard' });
                }}
                className="rounded-2xl p-4 border-2 border-[#34D399] bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] hover:scale-[1.03] active:scale-95 transition-all flex flex-col items-center gap-2 shadow-sm cursor-pointer"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#059669] text-white flex items-center justify-center shadow">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="text-sm font-black text-[#064E3B]">กองทิ้งการ์ด</span>
                <span className="text-[10px] font-bold text-[#047857] text-center leading-snug">
                  ใครเก็บใบกองทิ้งโดนกรดละลาย 1 ใบ
                </span>
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
}
