import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Users,
  EyeOff,
  Sparkles,
  HelpCircle,
  Zap,
  Wind,
  Layers,
  Hand
} from 'lucide-react';
import GoldenGuideFairy from '../utils/GoldenGuideFairy';
import TutorialStagePointerLayer from '../tutorial/TutorialStagePointerLayer';
import BerryIcon from '../utils/BerryIcon';
import WitchIcon from '../utils/WitchIcon';
import FairyIcon from '../utils/FairyIcon';
import BlackCatIcon from '../utils/BlackCatIcon';
import RuneIcon from '../utils/RuneIcon';
import { SUIT_META } from '../utils/cardHelpers';
import {
  ALL_RANKS,
  ALL_SUITS,
  PAIR_EXAMPLES,
  MYSTERY_SPECIAL_CARDS,
  TUTORIAL_RUNE_GROUPS,
  TUTORIAL_STEPS
} from '../tutorial/tutorialScriptData';
import { playCeramicTap, playFairyGuideChime } from '../utils/soundEngine';

function MiniDeckCard({ rank, suit, highlighted = false }) {
  const meta = SUIT_META[suit] || SUIT_META.hearts;
  return (
    <div
      className={`w-[32px] h-[44px] sm:w-[38px] sm:h-[52px] rounded-[7px] p-1 border flex flex-col justify-between shadow-sm select-none shrink-0 ${
        highlighted ? 'ring-2 ring-[#F59E0B]' : ''
      }`}
      style={{ background: meta.cardBg, borderColor: highlighted ? '#F59E0B' : meta.borderColor }}
    >
      <span className="text-[9.5px] sm:text-[11px] font-black leading-none" style={{ color: meta.color }}>
        {rank}
      </span>
      <div className="my-auto flex justify-center">
        <BerryIcon suit={suit} size={17} />
      </div>
    </div>
  );
}

/* แผงโปร่งแสงเฉพาะบท 0 (เรียง 52 ใบ), บท 1 (สูตรจับคู่), บท 5 (5 การ์ดพิเศษปริศนา) และแถบช่วยเล็กๆ บท 3/4/6 */
function FloatingStageOverlay({ stepIndex, beatIndex }) {
  // บท 0: แผงเรียงการ์ดหลัก 52 ใบครบ 4 เบอร์รี่ A–K
  if (stepIndex === 0) {
    const focusSameFace = beatIndex % 2 === 1;
    return (
      <motion.div
        key="ov-core-deck"
        initial={{ opacity: 0, y: 16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.95 }}
        className="pointer-events-auto cozy-glass rounded-[24px] p-3 sm:p-4 w-full max-w-[700px] border-2 border-[#FEF08A]/90 shadow-2xl space-y-2"
      >
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] sm:text-xs font-black">
          <span
            className={`px-2.5 py-0.5 rounded-full border ${
              !focusSameFace ? 'bg-[#DCF5F0] border-[#2A9D8F] text-[#0F766E]' : 'bg-white/70 border-[#E6DAC8] text-[#7D6C5E]'
            }`}
          >
            กลุ่มเลข A(1)–9 ➔ บวกกันได้ 10
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full border ${
              focusSameFace ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]' : 'bg-white/70 border-[#E6DAC8] text-[#7D6C5E]'
            }`}
          >
            กลุ่มหน้าเหมือน 10, J, Q, K ➔ คู่หน้าเดียวกัน
          </span>
        </div>

        <div className="space-y-1.5 overflow-x-auto pb-0.5">
          {ALL_SUITS.map((suitKey) => {
            const sMeta = SUIT_META[suitKey];
            return (
              <div key={suitKey} className="flex items-center gap-1.5 min-w-[500px]">
                <div
                  className="w-[78px] shrink-0 px-1.5 py-1 rounded-xl flex items-center gap-1 border"
                  style={{ background: sMeta.softBg, borderColor: sMeta.borderColor }}
                >
                  <BerryIcon suit={suitKey} size={15} className="shrink-0" />
                  <span className="text-[9.5px] font-black truncate" style={{ color: sMeta.darkColor }}>
                    {sMeta.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {ALL_RANKS.map((rank) => {
                    const isFace = ['10', 'J', 'Q', 'K'].includes(rank);
                    const active = focusSameFace ? isFace : !isFace;
                    return (
                      <div key={`${suitKey}-${rank}`} className={`transition-all duration-300 ${active ? 'opacity-100 -translate-y-0.5' : 'opacity-40'}`}>
                        <MiniDeckCard rank={rank} suit={suitKey} highlighted={active && (rank === 'A' || rank === '10' || rank === 'K')} />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    );
  }

  // บท 1: แผงสูตรจับคู่ขนาดกะทัดรัด (ด้านล่างแสดงมือ 6 ใบจริงเปล่งออร่าอยู่พร้อมกัน!)
  if (stepIndex === 1) {
    return (
      <motion.div
        key="ov-pairing"
        initial={{ opacity: 0, y: 12, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.95 }}
        className="pointer-events-none cozy-glass rounded-[22px] px-3.5 py-2.5 w-full max-w-[600px] border-2 border-[#FEF08A]/85 shadow-xl grid grid-cols-1 sm:grid-cols-2 gap-2"
      >
        <div className="rounded-xl bg-[#F0FDFA]/90 border border-[#2A9D8F]/50 px-2.5 py-1.5 text-center">
          <p className="text-[11px] font-black text-[#0F766E]">1) บวกกันให้ได้ 10 (ต่างเบอร์รี่คู่ได้)</p>
          <div className="flex flex-wrap justify-center gap-1 mt-1">
            {PAIR_EXAMPLES.sumTen.map((p) => (
              <span key={p.formula} className="px-2 py-0.5 rounded-full bg-white border border-[#99F6E4] text-[10px] font-black text-[#0F766E]">
                {p.formula}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#FFFBEB]/90 border border-[#D97706]/50 px-2.5 py-1.5 text-center">
          <p className="text-[11px] font-black text-[#B45309]">2) 10, J, Q, K คู่หน้าเดียวกัน</p>
          <div className="flex flex-wrap justify-center gap-1 mt-1">
            {PAIR_EXAMPLES.sameFace.map((p) => (
              <span key={p.formula} className="px-2 py-0.5 rounded-full bg-white border border-[#FDE68A] text-[10px] font-black text-[#B45309]">
                {p.formula}
              </span>
            ))}
          </div>
        </div>
      </motion.div>
    );
  }

  // บท 3: แถบเทียบ กองจั่ว vs กองทิ้ง พร้อมไฮไลต์ตามจังหวะที่กำลังเกิดขึ้นจริง
  if (stepIndex === 3) {
    const deckActive = beatIndex <= 1;
    const discardActive = beatIndex === 4 || beatIndex === 5;
    return (
      <motion.div
        key="ov-draw-compare"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        className="pointer-events-none flex flex-wrap items-center justify-center gap-2 max-w-[640px]"
      >
        <div
          className={`cozy-glass rounded-full px-3 py-1.5 border shadow-lg flex items-center gap-1.5 text-[10.5px] sm:text-xs font-extrabold transition-all duration-300 ${
            deckActive
              ? 'border-[#D98A4E] bg-[#FFF7ED] text-[#9A4D16] ring-2 ring-[#F59E0B] scale-105'
              : 'border-[#D98A4E]/50 text-[#9A4D16]/75'
          }`}
        >
          <Hand className="w-3.5 h-3.5 text-[#D98A4E] shrink-0" />
          <span>รอบ 1: จั่วจากกองจั่ว ➔ ทิ้ง 1 ใบ</span>
        </div>
        <div
          className={`cozy-glass rounded-full px-3 py-1.5 border shadow-lg flex items-center gap-1.5 text-[10.5px] sm:text-xs font-extrabold transition-all duration-300 ${
            discardActive
              ? 'border-[#2A9D8F] bg-[#F0FDFA] text-[#0F766E] ring-2 ring-[#2A9D8F] scale-105'
              : 'border-[#2A9D8F]/50 text-[#0F766E]/75'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-[#2A9D8F] shrink-0" />
          <span>รอบ 2: เก็บกองทิ้งล่าสุด ➔ ทิ้ง 1 ใบ</span>
        </div>
      </motion.div>
    );
  }

  // บท 4 จังหวะสุดท้าย: แสดงการ์ดเสริมสั้นๆ ดวลเวท & พายุเบอร์รี่ (ไม่บังมือที่กำลังโชว์ปุ่มน็อก)
  if (stepIndex === 4 && beatIndex === 2) {
    return (
      <motion.div
        key="ov-extra-rules"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        className="pointer-events-none flex flex-wrap items-center justify-center gap-2 max-w-[640px]"
      >
        <div className="cozy-glass rounded-full px-3 py-1.5 border border-[#8B5CF6]/70 shadow-lg flex items-center gap-1.5 text-[10.5px] sm:text-xs font-extrabold text-[#4C1D95]">
          <Zap className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
          <span>ทิ้งเลขชนเพื่อน = ดวลเวทเป่ายิ้งฉุบ</span>
        </div>
        <div className="cozy-glass rounded-full px-3 py-1.5 border border-[#F43F5E]/70 shadow-lg flex items-center gap-1.5 text-[10.5px] sm:text-xs font-extrabold text-[#881337]">
          <Wind className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
          <span>ทิ้งเบอร์รี่ซ้ำ 3 ครั้งติด = พายุเบอร์รี่ทั้งโต๊ะ</span>
        </div>
      </motion.div>
    );
  }

  // บท 5: การ์ดพิเศษปริศนา 5 กลุ่มลอยเหนือกลางโต๊ะ 3D (ห้ามเฉลยอีเวนต์!)
  if (stepIndex === 5) {
    const renderArt = (kind) => {
      if (kind === 'golden_wild') return <BerryIcon suit="golden" size={42} className="drop-shadow-md" />;
      if (kind === 'rainbow_burn') return <span className="text-4xl drop-shadow">🔥</span>;
      if (kind === 'berry_witch') return <WitchIcon suit="spades" size={42} className="drop-shadow-md" />;
      if (kind === 'berry_fairy') return <FairyIcon suit="hearts" size={42} className="drop-shadow-md" />;
      return <BlackCatIcon size={42} className="drop-shadow-[0_0_10px_rgba(253,224,71,0.7)]" />;
    };

    return (
      <motion.div
        key="ov-mystery"
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        className="pointer-events-none flex flex-col items-center gap-2.5 max-w-[680px]"
      >
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {MYSTERY_SPECIAL_CARDS.map((card, idx) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 18, rotateY: 55 }}
              animate={{ opacity: 1, y: [0, -6, 0], rotateY: 0 }}
              transition={{
                opacity: { duration: 0.35, delay: idx * 0.09 },
                rotateY: { duration: 0.45, delay: idx * 0.09 },
                y: { duration: 2.5 + idx * 0.2, repeat: Infinity, ease: 'easeInOut' }
              }}
              className="relative w-[84px] h-[120px] sm:w-[100px] sm:h-[140px] rounded-[16px] border-2 p-2 flex flex-col items-center justify-between shadow-2xl"
              style={{
                background: card.bg,
                borderColor: card.border,
                boxShadow: `0 0 22px ${card.colorA}66, 0 10px 22px rgba(12, 8, 28, 0.32)`
              }}
            >
              <div className="w-full flex items-center justify-between">
                <span className="px-1.5 py-0.5 rounded-full bg-black/45 border border-white/40 text-[9px] font-black text-[#FEF08A]">
                  ???
                </span>
                <HelpCircle className="w-3.5 h-3.5 text-white/85" />
              </div>
              <div className="my-auto flex items-center justify-center">{renderArt(card.kind)}</div>
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black whitespace-nowrap ${
                  card.kind === 'golden_wild'
                    ? 'bg-white/90 text-[#8B5804]'
                    : 'bg-black/50 text-white border border-white/25'
                }`}
              >
                {card.name}
              </span>
            </motion.div>
          ))}
        </div>
        <span className="cozy-glass px-3.5 py-1 rounded-full text-[11px] font-black text-[#5B4D42] shadow-md">
          🤫 ขออุบอีเวนต์ไว้เป็นความลับ — ไปลุ้นจั่วเจอจริงบนโต๊ะกันนะ!
        </span>
      </motion.div>
    );
  }

  // บท 6 จังหวะแรก: แถบสรุปความหายาก 9 รูนแบบบางๆ (ไม่บังโหลน้ำผึ้งและนกฮูกบนโต๊ะ 3D)
  if (stepIndex === 6 && beatIndex === 0) {
    return (
      <motion.div
        key="ov-rune-rarity"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        className="pointer-events-none cozy-glass rounded-2xl px-3 py-2 border border-[#FEF08A]/85 shadow-xl flex flex-wrap items-center justify-center gap-2 max-w-[650px]"
      >
        {TUTORIAL_RUNE_GROUPS.map((g) => (
          <div key={g.rarity} className="flex items-center gap-1 bg-white/80 rounded-full px-2 py-1 border border-[#EAE0D3]">
            <span
              className="px-1.5 py-0.5 rounded-full text-[9px] font-black"
              style={{ background: g.badgeBg, color: g.badgeColor }}
            >
              {g.label}
            </span>
            {g.items.map((it) => (
              <span key={it.type} title={it.name} className="inline-flex items-center">
                <RuneIcon type={it.type} size={17} />
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    );
  }

  return null;
}

export default function TutorialGuideModal({
  open = false,
  mode = 'solo', // 'solo' | 'sync'
  syncState = null,
  myPlayerId = null,
  canControl = true,
  activeStepIndex = 0,
  beatIndex = 0,
  totalBeats = 3,
  beatBanner = '',
  pointerCue = null,
  anticipationCardId = null,
  onChangeStep,
  onToggleAuto,
  isPlayingAuto = true,
  onCloseForAll,
  onHideLocal
}) {
  const [autoProgress, setAutoProgress] = useState(0);

  const isSync = mode === 'sync' && Boolean(syncState?.active);
  const currentStepIdx = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, activeStepIndex));
  const step = TUTORIAL_STEPS[currentStepIdx] || TUTORIAL_STEPS[0];

  useEffect(() => {
    if (!open) return;
    setAutoProgress(0);
    playFairyGuideChime(currentStepIdx);
  }, [open, currentStepIdx]);

  // หลอดเวลา Auto-Play
  useEffect(() => {
    if (!open || !isPlayingAuto) {
      setAutoProgress(0);
      return undefined;
    }
    const duration = step.autoDurationMs || 9600;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setAutoProgress(Math.min(100, (elapsed / duration) * 100));
      if (elapsed >= duration) {
        clearInterval(timer);
        if (!isSync || canControl) {
          if (currentStepIdx < TUTORIAL_STEPS.length - 1) {
            onChangeStep?.(currentStepIdx + 1, true);
          } else {
            onToggleAuto?.(false);
          }
        }
      }
    }, 80);
    return () => clearInterval(timer);
  }, [open, isPlayingAuto, currentStepIdx, isSync, canControl, step.autoDurationMs, onChangeStep, onToggleAuto]);

  if (!open || typeof document === 'undefined') return null;

  const isHost = isSync && syncState?.hostPlayerId === myPlayerId;
  const isPureLiveScene = currentStepIdx === 2 || currentStepIdx === 3 || currentStepIdx === 4 || currentStepIdx === 6;

  const content = (
    <div className="fixed inset-0 z-[92] pointer-events-none flex flex-col items-center justify-between p-2 sm:p-3">
      {/* แถบผู้กำกับนางฟ้าสีทองด้านบน (กะทัดรัด ไม่บังโต๊ะ 3D ตรงกลางและไม่บังการ์ดในมือ!) */}
      <motion.div
        initial={{ opacity: 0, y: -18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -14, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="pointer-events-auto cozy-glass w-full max-w-[600px] rounded-[22px] sm:rounded-[26px] border-2 border-[#FEF08A]/95 shadow-[0_14px_38px_rgba(32,18,8,0.28)] overflow-x-hidden overflow-y-auto overscroll-contain max-h-[56dvh]"
        style={{
          background:
            'linear-gradient(160deg, rgba(255,253,247,0.95) 0%, rgba(254,247,232,0.93) 100%)'
        }}
      >
        {/* แถวหัวข้อ + โหมดซิงก์ + ปุ่มปิด */}
        <div className="px-3 pt-2 pb-1.5 border-b border-[#EADBC8]/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white text-[9.5px] sm:text-[10.5px] font-black shadow-sm whitespace-nowrap">
              {step.badge}
            </span>
            {isSync ? (
              <span className="px-2 py-0.5 rounded-full bg-[#DCF5F0] border border-[#2A9D8F]/40 text-[#0F766E] text-[9.5px] sm:text-[10.5px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap">
                <Users className="w-3 h-3 shrink-0" />
                <span>{syncState.hostName} ฉายสดทั้งโต๊ะ</span>
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[9.5px] font-black whitespace-nowrap">
                ✨ สาธิตสดบนโต๊ะ 3D
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isSync && !isHost && (
              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  onHideLocal?.();
                }}
                className="px-2 py-1 rounded-lg bg-black/5 hover:bg-black/10 text-[#5B4D42] text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <EyeOff className="w-3 h-3" />
                <span>ซ่อนจอฉัน</span>
              </button>
            )}
            {(!isSync || canControl) && (
              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  if (isSync) onCloseForAll?.();
                  else onHideLocal?.();
                }}
                className="px-2 py-1 rounded-lg bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>{isSync ? 'ปิดทั้งโต๊ะ' : 'จบการสอน'}</span>
              </button>
            )}
          </div>
        </div>

        {/* ตัวนางฟ้าสีทอง + คำบรรยาย + ป้ายสถานะเหตุการณ์สด */}
        <div className="px-3 py-2 flex items-center gap-2.5 sm:gap-3">
          <GoldenGuideFairy
            mood={step.mood}
            size={66}
            className="w-[56px] h-[56px] sm:w-[68px] sm:h-[68px]"
          />
          <div className="min-w-0 flex-1 text-left">
            <h2 className="text-xs sm:text-sm font-black text-[#3B312B] leading-tight">
              {step.title}
            </h2>
            <p className="text-[10.5px] sm:text-xs font-semibold text-[#4A3D34] leading-snug mt-0.5">
              “{step.fairySpeech}”
            </p>
            {beatBanner && (
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <motion.div
                  key={beatBanner}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#3B312B] text-[#FEF08A] text-[9.5px] sm:text-[10.5px] font-extrabold max-w-full"
                >
                  <span className="truncate">{beatBanner}</span>
                </motion.div>

                {totalBeats > 1 && (
                  <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#F3ECE2] border border-[#E5D5BF]">
                    {Array.from({ length: totalBeats }, (_, bi) => (
                      <span
                        key={bi}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          bi === beatIndex
                            ? 'w-3.5 bg-[#D97706]'
                            : bi < beatIndex
                              ? 'w-1.5 bg-[#2A9D8F]'
                              : 'w-1.5 bg-[#D6C5B0]'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* หลอดเวลา Auto-Play */}
        <div className="h-1 w-full bg-[#EFE6D8] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#F59E0B] via-[#D98A4E] to-[#2A9D8F] transition-all duration-100"
            style={{ width: `${isPlayingAuto ? autoProgress : 0}%` }}
          />
        </div>

        {/* แถบควบคุมสไลด์ขนาดกะทัดรัด */}
        <div className="px-3 py-1.5 bg-white/80 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!canControl || currentStepIdx === 0}
            onClick={() => {
              playCeramicTap();
              onChangeStep?.(currentStepIdx - 1, isPlayingAuto);
            }}
            className="px-2.5 py-1 rounded-lg bg-[#F3ECE2] hover:bg-[#E7DAC9] text-[#4A3D34] text-[11px] font-extrabold inline-flex items-center gap-0.5 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ก่อนหน้า</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canControl}
              onClick={() => {
                playCeramicTap();
                onToggleAuto?.(!isPlayingAuto);
              }}
              className={`px-2 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 border disabled:opacity-45 cursor-pointer ${
                isPlayingAuto
                  ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#B45309]'
                  : 'bg-white border-[#D6C5B0] text-[#7D6C5E]'
              }`}
            >
              {isPlayingAuto ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
              <span>{isPlayingAuto ? 'เล่นอัตโนมัติ' : 'หยุดนิ่ง'}</span>
            </button>

            <div className="flex items-center gap-1">
              {TUTORIAL_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={!canControl}
                  onClick={() => {
                    playCeramicTap();
                    onChangeStep?.(idx, isPlayingAuto);
                  }}
                  title={s.title}
                  className={`h-2 rounded-full transition-all cursor-pointer disabled:cursor-default ${
                    idx === currentStepIdx
                      ? 'w-5 bg-gradient-to-r from-[#D97706] to-[#F59E0B]'
                      : 'w-2 bg-[#D6C5B0] hover:bg-[#B49F89]'
                  }`}
                />
              ))}
            </div>
          </div>

          {currentStepIdx < TUTORIAL_STEPS.length - 1 ? (
            <button
              type="button"
              disabled={!canControl}
              onClick={() => {
                playCeramicTap();
                onChangeStep?.(currentStepIdx + 1, isPlayingAuto);
              }}
              className="px-3 py-1 rounded-lg bg-gradient-to-r from-[#D98A4E] to-[#F59E0B] hover:brightness-105 text-white text-[11px] font-black shadow inline-flex items-center gap-0.5 disabled:opacity-45 cursor-pointer"
            >
              <span>ถัดไป</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playCeramicTap();
                if (isSync && canControl) onCloseForAll?.();
                else onHideLocal?.();
              }}
              className="px-3 py-1 rounded-lg bg-[#2A9D8F] hover:bg-[#23867a] text-white text-[11px] font-black shadow inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>เริ่มเล่นเลย!</span>
            </button>
          )}
        </div>
      </motion.div>

      {/* พื้นที่กลางจอสำหรับแผงช่วยโปร่งแสง (บท 2,3,4,6 เปิดโล่งให้เห็นโต๊ะ 3D เต็มตา!) */}
      <div
        className={`w-full flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col items-center ${
          isPureLiveScene ? 'justify-start pt-2' : 'justify-center'
        } pb-[200px] sm:pb-[240px]`}
      >
        <AnimatePresence mode="wait">
          <FloatingStageOverlay stepIndex={currentStepIdx} beatIndex={beatIndex} />
        </AnimatePresence>
      </div>
    </div>
  );

  return (
    <>
      {createPortal(content, document.body)}
      <TutorialStagePointerLayer
        open={open}
        pointerCue={pointerCue}
        anticipationCardId={anticipationCardId}
        mood={step.mood}
      />
    </>
  );
}
