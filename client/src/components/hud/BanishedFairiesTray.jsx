import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import FairyIcon from '../utils/FairyIcon';
import BerryIcon from '../utils/BerryIcon';
import { playCeramicTap } from '../utils/soundEngine';

const FAIRY_SLOTS = [
  {
    suit: 'hearts',
    shortName: 'สตรอว์ฯ',
    name: 'นางฟ้าสตรอว์เบอร์รี',
    colorA: '#F43F5E',
    bg: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)',
    border: '#FDA4AF'
  },
  {
    suit: 'clubs',
    shortName: 'บลูเบอร์รี',
    name: 'นางฟ้าบลูเบอร์รี',
    colorA: '#0EA5E9',
    bg: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)',
    border: '#7DD3FC'
  },
  {
    suit: 'diamonds',
    shortName: 'ราสป์ฯ',
    name: 'นางฟ้าราสป์เบอร์รี',
    colorA: '#EC4899',
    bg: 'linear-gradient(135deg, #FDF2F8 0%, #FCE7F3 100%)',
    border: '#F9A8D4'
  },
  {
    suit: 'spades',
    shortName: 'แบล็กฯ',
    name: 'นางฟ้าแบล็กเบอร์รี',
    colorA: '#8B5CF6',
    bg: 'linear-gradient(135deg, #FAF5FF 0%, #EDE9FE 100%)',
    border: '#C4B5FD'
  }
];

export default function BanishedFairiesTray({
  banishedFairies = [],
  recentBanishedId = null
}) {
  const [inspectedSuit, setInspectedSuit] = useState(null);

  const banishedBySuit = new Map();
  for (const item of banishedFairies || []) {
    if (item?.suit) {
      banishedBySuit.set(item.suit, item);
    }
  }

  const banishedCount = banishedBySuit.size;

  return (
    <div
      data-vfx-anchor="banished-fairies"
      className="fixed right-1.5 sm:right-3.5 top-[41%] -translate-y-1/2 z-[35] flex flex-col items-center gap-1 select-none"
    >
      <div className="cozy-glass rounded-[18px] sm:rounded-[22px] p-1 sm:p-1.5 flex flex-col items-center gap-1 sm:gap-1.5 shadow-xl border border-white/95">
        {FAIRY_SLOTS.map((slot) => {
          const record = banishedBySuit.get(slot.suit) || null;
          const isJustLanded = Boolean(record && recentBanishedId && record.id === recentBanishedId);
          const isInspected = inspectedSuit === slot.suit;

          if (!record) {
            return (
              <div
                key={`fairy-slot-empty-${slot.suit}`}
                title={`${slot.name} — ยังซ่อนอยู่ในกองจั่ว`}
                className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl border-2 border-dashed border-[#D8CBB8] bg-[#FFFDF9]/65 flex flex-col items-center justify-center opacity-70"
              >
                <BerryIcon suit={slot.suit} size={13} className="sm:w-4 sm:h-4 opacity-55" />
                <span className="text-[6.5px] sm:text-[7.5px] font-bold text-[#9C8B7A] leading-none mt-0.5">
                  {slot.shortName}
                </span>
              </div>
            );
          }

          return (
            <div key={record.id || slot.suit} className="relative">
              <button
                type="button"
                onMouseEnter={() => setInspectedSuit(slot.suit)}
                onMouseLeave={() => setInspectedSuit(null)}
                onClick={() => {
                  playCeramicTap();
                  setInspectedSuit((curr) => (curr === slot.suit ? null : slot.suit));
                }}
                title={`${slot.name} (มอบพรให้ ${record.triggeredByName})`}
                className={`relative w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl border-2 shadow-md flex flex-col items-center justify-center transition-transform hover:scale-105 active:scale-95 ${
                  isJustLanded ? 'fairy-banish-pop' : ''
                }`}
                style={{
                  background: slot.bg,
                  borderColor: slot.border,
                  boxShadow: `0 4px 12px ${slot.colorA}40`
                }}
              >
                <FairyIcon
                  suit={slot.suit}
                  size={24}
                  className="w-[21px] h-[21px] sm:w-[28px] sm:h-[28px] drop-shadow-sm"
                />
                <span
                  className="text-[6.5px] sm:text-[7.5px] font-black leading-none mt-0.5"
                  style={{ color: slot.colorA }}
                >
                  พรแล้ว
                </span>
              </button>

              <AnimatePresence>
                {isInspected && (
                  <motion.div
                    initial={{ opacity: 0, x: 6, scale: 0.94 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 4, scale: 0.94 }}
                    className="absolute right-[calc(100%+8px)] top-1/2 -translate-y-1/2 w-48 rounded-2xl bg-[#241C34]/95 text-white border border-white/25 px-3 py-2 shadow-2xl pointer-events-none z-50 text-left"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold">
                      <FairyIcon suit={slot.suit} size={20} className="shrink-0" />
                      <span>{slot.name}</span>
                    </div>
                    <p className="text-[10px] text-white/80 leading-snug mt-1">
                      มอบพรให้ {record.triggeredByAvatar} {record.triggeredByName} และนำออกจากเกมแล้ว
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <span className="px-1.5 py-0.5 rounded-full bg-[#3B312B]/80 text-[#FFFDF9] text-[7.5px] sm:text-[8.5px] font-extrabold tracking-tight shadow-sm whitespace-nowrap">
        นางฟ้า {banishedCount}/4
      </span>
    </div>
  );
}