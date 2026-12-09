import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import WitchIcon from '../utils/WitchIcon';
import BerryIcon from '../utils/BerryIcon';
import { playCeramicTap } from '../utils/soundEngine';

const WITCH_SLOTS = [
  {
    suit: 'hearts',
    shortName: 'สตรอว์ฯ',
    name: 'แม่มดสตรอว์เบอร์รี',
    colorA: '#E55362',
    colorB: '#FF9AA8',
    bg: 'linear-gradient(135deg, #FFF0F3 0%, #FFD6DF 100%)',
    border: '#FF8FA3'
  },
  {
    suit: 'clubs',
    shortName: 'บลูเบอร์รี',
    name: 'แม่มดบลูเบอร์รี',
    colorA: '#3B7FB8',
    colorB: '#7FD1FF',
    bg: 'linear-gradient(135deg, #EFF6FF 0%, #CFE8FF 100%)',
    border: '#7FD1FF'
  },
  {
    suit: 'diamonds',
    shortName: 'ราสป์ฯ',
    name: 'แม่มดราสป์เบอร์รี',
    colorA: '#D9548B',
    colorB: '#FF94C6',
    bg: 'linear-gradient(135deg, #FDF2F8 0%, #FCE0EE 100%)',
    border: '#F472B6'
  },
  {
    suit: 'spades',
    shortName: 'แบล็กฯ',
    name: 'แม่มดแบล็กเบอร์รี',
    colorA: '#6A4FA3',
    colorB: '#C5A6FF',
    bg: 'linear-gradient(135deg, #F5F3FF 0%, #E4DAFF 100%)',
    border: '#C084FC'
  }
];

export default function BanishedWitchesTray({
  banishedWitches = [],
  recentBanishedId = null
}) {
  const [inspectedSuit, setInspectedSuit] = useState(null);

  const banishedBySuit = new Map();
  for (const item of banishedWitches || []) {
    if (item?.suit) {
      banishedBySuit.set(item.suit, item);
    }
  }

  const banishedCount = banishedBySuit.size;

  return (
    <div
      data-vfx-anchor="banished-witches"
      className="fixed left-1.5 sm:left-3.5 top-[41%] -translate-y-1/2 z-[35] flex flex-col items-center gap-1 select-none"
    >
      <div className="cozy-glass rounded-[18px] sm:rounded-[22px] p-1 sm:p-1.5 flex flex-col items-center gap-1 sm:gap-1.5 shadow-xl border border-white/95">
        {WITCH_SLOTS.map((slot) => {
          const record = banishedBySuit.get(slot.suit) || null;
          const isJustLanded = Boolean(record && recentBanishedId && record.id === recentBanishedId);
          const isInspected = inspectedSuit === slot.suit;

          if (!record) {
            return (
              <div
                key={`witch-slot-empty-${slot.suit}`}
                title={`${slot.name} — ยังซ่อนอยู่ในกองจั่ว`}
                className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl border-2 border-dashed border-[#D8CBB8] bg-[#F7F1E8]/65 flex flex-col items-center justify-center opacity-70"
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
                title={`${slot.name} (ถูก Banish โดย ${record.triggeredByName})`}
                className={`relative w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl border-2 shadow-md flex flex-col items-center justify-center transition-transform hover:scale-105 active:scale-95 ${
                  isJustLanded ? 'witch-banish-pop' : ''
                }`}
                style={{
                  background: slot.bg,
                  borderColor: slot.border,
                  boxShadow: `0 4px 12px ${slot.colorA}40`
                }}
              >
                <WitchIcon
                  suit={slot.suit}
                  size={24}
                  className="w-[21px] h-[21px] sm:w-[28px] sm:h-[28px] drop-shadow-sm"
                />
                <span
                  className="text-[6.5px] sm:text-[7.5px] font-black leading-none mt-0.5"
                  style={{ color: slot.colorA }}
                >
                  Banish
                </span>
              </button>

              <AnimatePresence>
                {isInspected && (
                  <motion.div
                    initial={{ opacity: 0, x: -6, scale: 0.94 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -4, scale: 0.94 }}
                    className="absolute left-[calc(100%+8px)] top-1/2 -translate-y-1/2 w-48 rounded-2xl bg-[#241C34]/95 text-white border border-white/25 px-3 py-2 shadow-2xl pointer-events-none z-50 text-left"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold">
                      <WitchIcon suit={slot.suit} size={20} className="shrink-0" />
                      <span>{slot.name}</span>
                    </div>
                    <p className="text-[10px] text-white/80 leading-snug mt-1">
                      ถูกปลุกโดย {record.triggeredByAvatar} {record.triggeredByName} และนำออกจากเกมแล้ว
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <span className="px-1.5 py-0.5 rounded-full bg-[#3B312B]/80 text-[#FFFDF9] text-[7.5px] sm:text-[8.5px] font-extrabold tracking-tight shadow-sm whitespace-nowrap">
        แม่มด {banishedCount}/4
      </span>
    </div>
  );
}