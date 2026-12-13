import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Hourglass, X } from 'lucide-react';
import RuneIcon from '../utils/RuneIcon';
import RuneTargetPickerModal from '../modals/RuneTargetPickerModal';
import { playRuneArm, playCeramicTap } from '../utils/soundEngine';

const RARITY_BADGE = {
  common: { label: 'ทั่วไป', bg: 'rgba(255,255,255,0.2)', color: '#E2E8F0' },
  rare: { label: 'หายาก', bg: 'rgba(56,189,248,0.28)', color: '#7DD3FC' },
  epic: { label: 'ตำนาน', bg: 'rgba(245,158,11,0.34)', color: '#FDE047' }
};

const RUNE_UI_META = {
  carousel: {
    shortName: 'วงเวียน',
    name: 'วงเวียนสลับการ์ด',
    tier: '3',
    rarity: 'rare',
    grad: 'linear-gradient(135deg, #D49A2A, #2A9D8F)',
    border: '#F6E0A8',
    tip: 'ทุกคนส่งการ์ด 1 ใบวนตามทิศสุ่ม (พักจั่ว)'
  },
  astral_peek: {
    shortName: 'เนตรส่อง',
    name: 'เนตรคริสตัลส่องมือ',
    tier: '4',
    rarity: 'common',
    grad: 'linear-gradient(135deg, #4C2A96, #0284C7)',
    border: '#BAE6FD',
    tip: 'แตะหัวเพื่อนเพื่อส่องการ์ด 2 ใบ 5 วิ (ไม่พักจั่ว)'
  },
  black_hole: {
    shortName: 'หลุมดำ',
    name: 'หลุมดำดูดการ์ด',
    tier: '3',
    rarity: 'epic',
    grad: 'linear-gradient(135deg, #2E1065, #A21CAF)',
    border: '#F0ABFC',
    tip: 'โยนการ์ด 1 ใบยำรวมกองจั่วแล้วคายใบใหม่ (พักจั่ว)'
  },
  sticky_honey: {
    shortName: 'น้ำผึ้ง',
    name: 'น้ำผึ้งสุดเหนียว',
    tier: '4',
    rarity: 'common',
    needsTarget: 'berry_suit',
    grad: 'linear-gradient(135deg, #F59E0B, #B45309)',
    border: '#FDE68A',
    tip: 'เลือกเบอร์รี 1 ชนิดวางกับดักบนกองจั่ว ใครจั่วโดนจะติดเหนียวทั้งชนิด!'
  },
  inferno_chili: {
    shortName: 'พริกเผา',
    name: 'พริกปีศาจเผาปาก',
    tier: '4',
    rarity: 'common',
    grad: 'linear-gradient(135deg, #EF4444, #EA580C)',
    border: '#FED7AA',
    tip: 'วางยาเผ็ดคนถัดไป หลังจั่วต้องทิ้งใน 2 วิ! ไม่ทันระบบสุ่มทิ้ง 2 จั่ว 1'
  },
  phantom_bloom: {
    shortName: 'กุหลาบหลอน',
    name: 'ดอกไม้หลอนประสาท',
    tier: '4',
    rarity: 'rare',
    grad: 'linear-gradient(135deg, #9333EA, #BE123C)',
    border: '#F5D0FE',
    tip: 'สาปคนถัดไปให้การ์ดคว่ำและวิ่งสลับไปมาจนกว่าจะกดทิ้งโดน 1 ใบ'
  },
  acidic_brew: {
    shortName: 'น้ำยากรด',
    name: 'น้ำยากรดกัดกร่อน',
    tier: '4',
    rarity: 'rare',
    needsTarget: 'pile',
    grad: 'linear-gradient(135deg, #65A30D, #059669)',
    border: '#D9F99D',
    tip: 'วางกรดบนกองจั่วหรือกองทิ้ง ใครหยิบโดนละลายการ์ดสุ่ม 1 ใบจบเทิร์นทันที'
  },
  mischief_tea: {
    shortName: 'ชาปั่นป่วน',
    name: 'ชาสมุนไพรปั่นป่วน',
    tier: '4',
    rarity: 'epic',
    grad: 'linear-gradient(135deg, #10B981, #0F766E)',
    border: '#A7F3D0',
    tip: 'ยาออกฤทธิ์ช้าใส่คนถัดไป หลังทิ้งการ์ดจบเทิร์นมือทั้ง 5 ใบถูกสับจั่วใหม่ยกชุด!'
  },
  spore_veil: {
    shortName: 'หมอกสปอร์',
    name: 'หมอกสปอร์พรางกองทิ้ง',
    tier: '4',
    rarity: 'rare',
    grad: 'linear-gradient(135deg, #9333EA, #E879F9)',
    border: '#F5D0FE',
    tip: 'ปล่อยหมอกสปอร์ม่วงคลุมกองทิ้งนาน 2 เทิร์น บังหน้าไพ่กองทิ้งไม่ให้ใครรู้ (แต่ยังเสี่ยงดวงเก็บได้)'
  },
  frost_seal: {
    shortName: 'ผนึกน้ำแข็ง',
    name: 'ตราผนึกน้ำแข็ง',
    tier: '4',
    rarity: 'rare',
    grad: 'linear-gradient(135deg, #0284C7, #38BDF8)',
    border: '#BAE6FD',
    tip: 'แช่แข็งกองทิ้ง 1 เทิร์น บังคับให้คนถัดไปห้ามเก็บกองทิ้ง ต้องจั่วจากกองกลางเท่านั้น'
  },
  chrono_sandglass: {
    shortName: 'ย้อนกระแส',
    name: 'นาฬิกาทรายย้อนกระแส',
    tier: '4',
    rarity: 'rare',
    grad: 'linear-gradient(135deg, #D97706, #F59E0B)',
    border: '#FEF08A',
    tip: 'กลับทิศทางลำดับเทิร์นทั้งโต๊ะ (ตามเข็ม ↔ ทวนเข็ม) พลิกจังหวะคนรอเก็บกองทิ้งทันที'
  },
  news_owl: {
    shortName: 'นกฮูก',
    name: 'นกฮูกบอกข่าว',
    tier: '4',
    rarity: 'epic',
    grad: 'linear-gradient(135deg, #D97706, #1D4ED8)',
    border: '#FEF08A',
    tip: 'ส่งนกฮูกส่องมือเพื่อน 1 คน เผยการ์ดในมือเป้าหมายครบทุกใบ นาน 6 วิ!'
  }
};

function FourPointStarAlert({ runeOrb, activeBossEvent }) {
  const [showTip, setShowTip] = useState(false);

  const orbStatus = runeOrb?.status || 'idle';
  const isArmedRainbow = orbStatus === 'armed';
  const isRevealed = orbStatus === 'revealed' || orbStatus === 'awaiting_draw';
  const isEventActive = Boolean(activeBossEvent) || isRevealed;

  const starTitle = isArmedRainbow
    ? 'มีรูนลึกลับรอทำงานทันทีหลังจบเทิร์นนี้'
    : activeBossEvent?.title
      ? `อีเวนต์กำลังทำงาน: ${activeBossEvent.title}`
      : isRevealed
        ? 'อีเวนต์รูนอักขระกำลังทำงาน'
        : 'ดาวเตือนอีเวนต์ (สงบ)';

  return (
    <div
      className="relative mb-0.5 flex items-center justify-center"
      onMouseEnter={() => setShowTip(true)}
      onMouseLeave={() => setShowTip(false)}
    >
      <button
        type="button"
        onClick={() => {
          playCeramicTap();
          setShowTip((v) => !v);
        }}
        title={starTitle}
        className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full liquid-glass flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
        style={{
          borderColor: isArmedRainbow
            ? 'rgba(255, 255, 255, 0.95)'
            : isEventActive
              ? 'rgba(254, 240, 138, 0.92)'
              : 'rgba(255, 255, 255, 0.65)'
        }}
      >
        {isArmedRainbow && (
          <span aria-hidden="true" className="bossbar-rainbow-halo absolute -inset-1.5 rounded-full pointer-events-none opacity-95" />
        )}
        {!isArmedRainbow && isEventActive && (
          <span
            aria-hidden="true"
            className="absolute -inset-1 rounded-full pointer-events-none animate-pulse"
            style={{
              background: 'radial-gradient(circle, rgba(254,240,138,0.68) 0%, rgba(236,72,153,0.22) 60%, transparent 100%)'
            }}
          />
        )}
        <svg
          viewBox="0 0 40 40"
          className={`relative z-10 w-6 h-6 sm:w-7 sm:h-7 ${
            isArmedRainbow || isEventActive ? 'bossbar-star-breathe drop-shadow-[0_0_8px_rgba(255,245,180,0.95)]' : 'opacity-65'
          }`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="slot-star-rainbow" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF7EB6" />
              <stop offset="35%" stopColor="#FFE45E" />
              <stop offset="68%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#C084FC" />
            </linearGradient>
            <linearGradient id="slot-star-gold" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="55%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <linearGradient id="slot-star-idle" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor="#D6C4B0" />
            </linearGradient>
          </defs>
          <path
            d="M20 3 L24.6 15.4 L37 20 L24.6 24.6 L20 37 L15.4 24.6 L3 20 L15.4 15.4 Z"
            fill={isArmedRainbow ? 'url(#slot-star-rainbow)' : isEventActive ? 'url(#slot-star-gold)' : 'url(#slot-star-idle)'}
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20" r="2.8" fill="#FFFFFF" opacity="0.92" />
        </svg>
      </button>

      <AnimatePresence>
        {showTip && (
          <motion.div
            initial={{ opacity: 0, x: 6, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 4, scale: 0.94 }}
            className="absolute right-[calc(100%+10px)] top-1/2 -translate-y-1/2 w-48 rounded-2xl liquid-glass-dark text-white px-3 py-2 pointer-events-none z-50 text-left"
          >
            <p className="text-[11px] font-extrabold leading-snug text-[#FFFDF5]">
              {isArmedRainbow
                ? '✦ ดาวประกายรุ้ง: มีรูนรอทำงาน'
                : isEventActive
                  ? `✦ ${activeBossEvent?.title || 'อีเวนต์กำลังทำงาน'}`
                  : '✦ ดาวเตือนอีเวนต์'}
            </p>
            <p className="text-[10px] text-white/80 leading-snug mt-0.5">
              {isArmedRainbow
                ? 'มีผู้เล่นตั้งรูนลึกลับไว้ จะทำงานทันทีเมื่อจบเทิร์นนี้'
                : isEventActive
                  ? 'กำลังมีอีเวนต์พิเศษเกิดขึ้นบนโต๊ะ'
                  : 'เมื่อมีผู้เล่นตั้งใช้รูน ดาวดวงนี้จะเปล่งแสงสีรุ้งเตือน'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RuneSlotBar({
  runeState,
  runeOrb = null,
  activeBossEvent = null,
  tier3OrbLocked = false,
  recentRuneId = null,
  disabled = false,
  onArmRune,
  onCancelArmRune
}) {
  const [hoveredSlot, setHoveredSlot] = useState(null);
  const [inspectedSlot, setInspectedSlot] = useState(null);
  const [pickingRune, setPickingRune] = useState(null);
  const barRootRef = useRef(null);
  const lastPointerTypeRef = useRef('mouse');

  const bag = runeState?.bag || [];
  const armedList = runeState?.armed || [];
  const armedIds = new Set(armedList.map((r) => r?.id).filter(Boolean));
  const hasMyArmedTier3 = armedList.some((r) => r?.tier === '3' || r?.type === 'carousel' || r?.type === 'black_hole');
  const hasMyArmedTier4 = armedList.some(
    (r) => r?.tier === '4' || (r?.type && r.type !== 'carousel' && r.type !== 'black_hole')
  );
  const maxSlots = runeState?.maxSlots || 3;

  const slots = Array.from({ length: maxSlots }, (_, idx) => bag[idx] || null);

  useEffect(() => {
    if (inspectedSlot !== null && !slots[inspectedSlot]) {
      setInspectedSlot(null);
    }
  }, [inspectedSlot, slots]);

  useEffect(() => {
    if (inspectedSlot === null) return undefined;
    const handleOutsidePointerDown = (e) => {
      if (barRootRef.current && !barRootRef.current.contains(e.target)) {
        setInspectedSlot(null);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [inspectedSlot]);

  const executeRuneAction = (rune, meta, isThisRuneArmed, isLocked) => {
    if (isLocked) {
      playCeramicTap();
      return;
    }
    setInspectedSlot(null);
    if (isThisRuneArmed) {
      playCeramicTap();
      onCancelArmRune?.(rune);
      return;
    }
    if (meta?.needsTarget) {
      playCeramicTap();
      setPickingRune(rune);
      return;
    }
    playRuneArm();
    onArmRune?.(rune, {});
  };

  return (
    <>
      <div
        ref={barRootRef}
        data-vfx-anchor="rune-slots"
        className="relative flex flex-col items-center gap-1 select-none shrink-0"
      >
        <FourPointStarAlert runeOrb={runeOrb} activeBossEvent={activeBossEvent} />

        <div className="liquid-glass rounded-[18px] sm:rounded-[22px] p-1 sm:p-1.5 flex flex-col-reverse items-center gap-1 sm:gap-1.5">
          {slots.map((rune, slotIdx) => {
            const meta = rune ? RUNE_UI_META[rune.type] || RUNE_UI_META.carousel : null;
            const rarityInfo = meta ? RARITY_BADGE[meta.rarity || 'common'] : null;
            const isNew = Boolean(rune && recentRuneId && rune.id === recentRuneId);
            const isThisRuneArmed = Boolean(rune && (rune.armed || armedIds.has(rune.id)));
            const isTier3 = meta?.tier === '3';

            const isLocked = isThisRuneArmed
              ? disabled
              : disabled ||
                (isTier3 ? Boolean(tier3OrbLocked || hasMyArmedTier3) : Boolean(hasMyArmedTier4));

            if (!rune) {
              return (
                <div
                  key={`empty-slot-${slotIdx}`}
                  title={`ช่องเก็บรูนที่ ${slotIdx + 1} (ว่าง — สุ่มแนบมากับการจั่วการ์ด)`}
                  className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border-2 border-dashed border-white/65 bg-white/25 flex flex-col items-center justify-center text-[#8B7B6E]"
                >
                  <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-60" />
                  <span className="text-[7px] sm:text-[8px] font-bold leading-none mt-0.5 opacity-70">
                    {slotIdx + 1}
                  </span>
                </div>
              );
            }

            const isInspected = inspectedSlot === slotIdx;
            const isTooltipOpen = hoveredSlot === slotIdx || isInspected;

            return (
              <div key={rune.id} className="relative">
                <button
                  type="button"
                  aria-disabled={isLocked}
                  onPointerDown={(e) => {
                    lastPointerTypeRef.current = e.pointerType || 'touch';
                  }}
                  onMouseEnter={() => {
                    if (lastPointerTypeRef.current === 'mouse') {
                      setHoveredSlot(slotIdx);
                    }
                  }}
                  onMouseLeave={() => setHoveredSlot(null)}
                  onClick={() => {
                    const isTouchOrMobile =
                      lastPointerTypeRef.current !== 'mouse' ||
                      (typeof window !== 'undefined' && window.innerWidth < 640);

                    if (isTouchOrMobile) {
                      if (!isInspected) {
                        playCeramicTap();
                        setInspectedSlot(slotIdx);
                        return;
                      }
                      if (isLocked) {
                        playCeramicTap();
                        setInspectedSlot(null);
                        return;
                      }
                    }

                    executeRuneAction(rune, meta, isThisRuneArmed, isLocked);
                  }}
                  title={
                    isThisRuneArmed
                      ? `${meta.name} กำลังรอทำงาน • แตะอีกครั้งเพื่อยกเลิก`
                      : `${meta.name}: ${meta.tip}`
                  }
                  className={`relative w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border-2 text-white shadow-md flex flex-col items-center justify-center transition-all active:scale-90 ${
                    isNew ? 'rune-slot-new-pop' : ''
                  } ${
                    isInspected ? 'ring-2 ring-white scale-105' : ''
                  } ${
                    isThisRuneArmed
                      ? 'rune-slot-armed-glow ring-2 ring-[#FEF08A] cursor-pointer hover:scale-105'
                      : isLocked
                        ? 'opacity-50 cursor-pointer sm:cursor-not-allowed'
                        : 'hover:scale-105 hover:brightness-110 cursor-pointer'
                  }`}
                  style={{
                    background: meta.grad,
                    borderColor: isThisRuneArmed ? '#FFFDF5' : meta.border,
                    boxShadow:
                      !isThisRuneArmed && !isLocked
                        ? meta.rarity === 'epic'
                          ? '0 0 14px rgba(250, 204, 21, 0.55), 0 4px 12px rgba(74, 46, 128, 0.36)'
                          : '0 4px 12px rgba(74, 46, 128, 0.32)'
                        : undefined
                  }}
                >
                  {isThisRuneArmed && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#1F1634]/90 border border-[#FEF08A] text-[#FEF08A] flex items-center justify-center shadow">
                      <X className="w-2.5 h-2.5" />
                    </span>
                  )}

                  {!isThisRuneArmed && meta.rarity === 'epic' && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full bg-[#FDE047] border border-white shadow"
                    />
                  )}

                  <RuneIcon
                    type={rune.type}
                    size={22}
                    className="w-[18px] h-[18px] sm:w-[23px] sm:h-[23px] drop-shadow-sm"
                  />

                  {isThisRuneArmed ? (
                    <span className="text-[6.5px] sm:text-[7.5px] font-black leading-none mt-0.5 text-[#FEF08A] flex items-center gap-0.5 drop-shadow-sm">
                      <Hourglass className="w-2 h-2 animate-spin shrink-0" />
                      รอใช้
                    </span>
                  ) : (
                    <span className="text-[6.5px] sm:text-[7.5px] font-extrabold leading-none mt-0.5 drop-shadow-sm truncate max-w-[92%]">
                      {meta.shortName}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {isTooltipOpen && (
                    <motion.div
                      initial={{ opacity: 0, x: 6, scale: 0.94 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 4, scale: 0.94 }}
                      className={`absolute right-[calc(100%+10px)] bottom-0 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 w-[min(228px,calc(100vw-68px))] sm:w-56 rounded-2xl liquid-glass-dark text-white px-3 py-2.5 z-50 text-left shadow-2xl ${
                        isInspected ? 'pointer-events-auto' : 'pointer-events-none'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold min-w-0">
                          <RuneIcon type={rune.type} size={18} className="shrink-0" />
                          <span className="truncate">{meta.name}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {rarityInfo && (
                            <span
                              className="px-1.5 py-0.5 rounded-full text-[9px] font-black"
                              style={{ background: rarityInfo.bg, color: rarityInfo.color }}
                            >
                              {rarityInfo.label}
                            </span>
                          )}
                          {isInspected && (
                            <button
                              type="button"
                              onClick={() => {
                                playCeramicTap();
                                setInspectedSlot(null);
                              }}
                              aria-label="ปิดคำอธิบายรูน"
                              className="p-0.5 rounded-full bg-white/15 hover:bg-white/25 text-white/85 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[10.5px] sm:text-[10px] text-white/90 leading-snug mt-1">
                        {meta.tip}
                      </p>

                      {isInspected && !isLocked ? (
                        <button
                          type="button"
                          onClick={() => executeRuneAction(rune, meta, isThisRuneArmed, isLocked)}
                          className={`mt-2 w-full py-1.5 px-2.5 rounded-xl text-[10.5px] font-black shadow transition active:scale-95 cursor-pointer ${
                            isThisRuneArmed
                              ? 'bg-white/20 hover:bg-white/30 text-[#FEF08A] border border-[#FEF08A]/60'
                              : 'bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:brightness-105 text-white border border-[#FEF08A]/80'
                          }`}
                        >
                          {isThisRuneArmed
                            ? 'ยกเลิกรูนที่ตั้งไว้'
                            : meta.needsTarget
                              ? 'เลือกเป้าหมายใช้รูน'
                              : 'กดใช้รูนนี้ (ทำงานจบเทิร์น)'}
                        </button>
                      ) : (
                        <p className="text-[9.5px] text-[#FFE45E] font-bold mt-1.5">
                          {isThisRuneArmed
                            ? 'กำลังรอทำงานตอนจบเทิร์น • กดซ้ำเพื่อยกเลิก'
                            : isLocked
                              ? disabled
                                ? 'รอสักครู่ ระบบกำลังประมวลผล'
                                : 'มีรูนระดับเดียวกันรอทำงานอยู่แล้ว'
                              : meta.needsTarget
                                ? 'กดเพื่อเลือกเป้าหมาย (ทำงานหลังจบเทิร์น)'
                                : 'กดใช้ได้เลย (ทำงานตอนจบเทิร์น)'}
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <span className="px-2 py-0.5 rounded-full liquid-glass-dark text-[#FFFDF9] text-[8px] sm:text-[9px] font-extrabold tracking-tight whitespace-nowrap">
          รูน {bag.length}/{maxSlots}
        </span>
      </div>

      <RuneTargetPickerModal
        rune={pickingRune}
        onClose={() => setPickingRune(null)}
        onConfirm={(options) => {
          const target = pickingRune;
          setPickingRune(null);
          if (target) onArmRune?.(target, options);
        }}
      />
    </>
  );
}

export default React.memo(RuneSlotBar);
