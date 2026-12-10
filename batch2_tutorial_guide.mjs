import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = process.cwd();

function readFile(relPath) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) throw new Error('ไม่พบไฟล์ ' + relPath);
  return fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
}

function writeFile(relPath, content) {
  const full = path.join(root, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content.replace(/\r\n/g, '\n'), 'utf8');
  console.log('[OK] Updated ' + relPath);
}

// =============================================================================
// 1. client/src/components/utils/soundEngine.js — เพิ่มเสียงกระดิ่งเวทนางฟ้าสีทอง
// =============================================================================
let soundCode = readFile('client/src/components/utils/soundEngine.js');
if (!soundCode.includes('export function playFairyGuideChime')) {
  const chimeBlock = `
/**
 * เสียงกระดิ่งเวทนางฟ้าสีทองสำหรับเปลี่ยนฉากทูทอเรียลไกด์
 */
export function playFairyGuideChime(stepIndex = 0) {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  const notes = stepIndex === 4 ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 739.99, 880];

  notes.forEach((freq, idx) => {
    const t0 = now + idx * 0.065;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(jitter(freq, 0.012), t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.36);
  });
}
`;
  soundCode = soundCode + '\n' + chimeBlock;
  writeFile('client/src/components/utils/soundEngine.js', soundCode);
}

// =============================================================================
// 2. client/src/components/modals/TutorialGuideModal.jsx (ไฟล์ใหม่)
//    เวที Animated Infographic & Locked-Seed Stage Player ครบ 7 บท
// =============================================================================
const tutorialModalCode = `import React, { useEffect, useState } from 'react';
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
  Crown,
  Sparkles,
  Layers,
  Hand,
  HelpCircle,
  Zap,
  Wind
} from 'lucide-react';
import GoldenGuideFairy from '../utils/GoldenGuideFairy';
import BerryIcon from '../utils/BerryIcon';
import WitchIcon from '../utils/WitchIcon';
import FairyIcon from '../utils/FairyIcon';
import BlackCatIcon from '../utils/BlackCatIcon';
import RuneIcon from '../utils/RuneIcon';
import { SUIT_META, PAIR_BADGE_THEMES } from '../utils/cardHelpers';
import {
  ALL_RANKS,
  ALL_SUITS,
  PAIR_EXAMPLES,
  LOCKED_DEMO_TABLE,
  LOCKED_WINNING_HAND,
  MYSTERY_SPECIAL_CARDS,
  TUTORIAL_RUNE_GROUPS,
  TUTORIAL_STEPS
} from '../tutorial/tutorialScriptData';
import { playCeramicTap, playFairyGuideChime } from '../utils/soundEngine';

function MiniBerryCard({
  rank,
  suit,
  size = 'md',
  highlighted = false,
  pairTag = null,
  dimmed = false,
  faceDown = false,
  className = ''
}) {
  const meta = SUIT_META[suit] || SUIT_META.hearts;
  const dims =
    size === 'xs'
      ? 'w-[34px] h-[48px] sm:w-[40px] sm:h-[56px] rounded-[8px] p-1'
      : size === 'sm'
        ? 'w-[54px] h-[76px] sm:w-[64px] sm:h-[90px] rounded-[11px] p-1.5'
        : 'w-[68px] h-[96px] sm:w-[78px] sm:h-[110px] rounded-[13px] p-1.5';

  if (faceDown) {
    return (
      <div
        className={\`relative \${dims} border-2 border-[#FEF3C7] shadow-md flex flex-col items-center justify-center select-none shrink-0 \${className}\`}
        style={{ background: 'linear-gradient(145deg, #D98A4E 0%, #B45309 100%)' }}
      >
        <div className="w-[82%] h-[82%] rounded-[7px] border border-white/60 bg-white/15 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-[#FEF08A]" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={\`relative \${dims} border-2 flex flex-col justify-between shadow-md select-none shrink-0 transition-all \${
        highlighted ? 'ring-2 ring-[#F59E0B] shadow-[0_0_18px_rgba(245,158,11,0.5)]' : ''
      } \${dimmed ? 'opacity-45' : ''} \${className}\`}
      style={{
        background: meta.cardBg,
        borderColor: highlighted ? '#F59E0B' : meta.borderColor
      }}
    >
      {pairTag && (
        <span
          className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full text-[8px] font-black text-white shadow whitespace-nowrap z-20"
          style={{ background: 'linear-gradient(120deg, #D98A4E, #2A9D8F)' }}
        >
          ✨ {pairTag}
        </span>
      )}

      <div className="flex items-center justify-between leading-none">
        <span
          className={\`font-black tracking-tighter \${
            size === 'xs' ? 'text-[10px] sm:text-xs' : size === 'sm' ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
          }\`}
          style={{ color: meta.color }}
        >
          {rank}
        </span>
        {size !== 'xs' && <BerryIcon suit={suit} size={size === 'sm' ? 11 : 13} />}
      </div>

      <div className="my-auto flex flex-col items-center justify-center">
        <BerryIcon
          suit={suit}
          size={size === 'xs' ? 18 : size === 'sm' ? 26 : 34}
          className="drop-shadow-sm"
        />
        {size === 'md' && (
          <span
            className="text-[7.5px] sm:text-[8.5px] font-extrabold leading-none mt-0.5 whitespace-nowrap"
            style={{ color: meta.darkColor }}
          >
            {meta.name}
          </span>
        )}
      </div>

      {size !== 'xs' && (
        <div className="flex justify-end leading-none">
          <span className="text-[9px] sm:text-[10px] font-black opacity-85" style={{ color: meta.color }}>
            {rank}
          </span>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
 * บทที่ 1: เรียงการ์ดหลัก 52 ใบ (A–K ทั้ง 4 เบอร์รี่)
 * ========================================================================= */
function SceneCoreDeck({ tick }) {
  const focusSameFace = tick % 2 === 1;

  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] sm:text-xs font-extrabold">
        <span
          className={\`px-2.5 py-1 rounded-full border transition-all \${
            !focusSameFace
              ? 'bg-[#DCF5F0] border-[#2A9D8F] text-[#0F766E] scale-105 shadow-sm'
              : 'bg-white/70 border-[#E7DCCE] text-[#7D6C5E]'
          }\`}
        >
          กลุ่มตัวเลข A(1)–9 ➔ บวกกันได้ 10
        </span>
        <span
          className={\`px-2.5 py-1 rounded-full border transition-all \${
            focusSameFace
              ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E] scale-105 shadow-sm'
              : 'bg-white/70 border-[#E7DCCE] text-[#7D6C5E]'
          }\`}
        >
          กลุ่มหน้าเหมือน 10, J, Q, K ➔ คู่หน้าเดียวกัน
        </span>
      </div>

      <div className="bg-white/75 rounded-2xl p-2 sm:p-2.5 border border-white/95 shadow-inner space-y-1.5 overflow-x-auto">
        {ALL_SUITS.map((suitKey, sIdx) => {
          const sMeta = SUIT_META[suitKey];
          return (
            <div key={suitKey} className="flex items-center gap-1.5 min-w-[530px]">
              <div
                className="w-[82px] shrink-0 px-1.5 py-1 rounded-xl flex items-center gap-1 border"
                style={{ background: sMeta.softBg, borderColor: sMeta.borderColor }}
              >
                <BerryIcon suit={suitKey} size={16} className="shrink-0" />
                <span className="text-[10px] font-black truncate" style={{ color: sMeta.darkColor }}>
                  {sMeta.name}
                </span>
              </div>

              <div className="flex items-center gap-1 flex-1">
                {ALL_RANKS.map((rank, rIdx) => {
                  const isFaceGroup = ['10', 'J', 'Q', 'K'].includes(rank);
                  const isActiveGroup = focusSameFace ? isFaceGroup : !isFaceGroup;
                  return (
                    <motion.div
                      key={\`\${suitKey}-\${rank}\`}
                      initial={{ opacity: 0, y: 10, scale: 0.85 }}
                      animate={{
                        opacity: isActiveGroup ? 1 : 0.45,
                        y: isActiveGroup ? -1.5 : 0,
                        scale: isActiveGroup ? 1 : 0.94
                      }}
                      transition={{ duration: 0.25, delay: Math.min(0.4, (sIdx * 13 + rIdx) * 0.008) }}
                    >
                      <MiniBerryCard
                        rank={rank}
                        suit={suitKey}
                        size="xs"
                        highlighted={isActiveGroup && (rank === 'A' || rank === '10' || rank === 'K')}
                      />
                    </motion.div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================================
 * บทที่ 2: กติกาการจับคู่ (บวกได้ 10 + 10/J/Q/K คู่เหมือน)
 * ========================================================================= */
function ScenePairingRules({ tick }) {
  const showSameFaceFocus = tick % 2 === 1;

  return (
    <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-2.5">
      {/* ฝั่งซ้าย: คู่บวกได้ 10 */}
      <div
        className={\`rounded-2xl p-3 border-2 transition-all \${
          !showSameFaceFocus
            ? 'bg-[#F0FDFA]/90 border-[#2A9D8F] shadow-md'
            : 'bg-white/75 border-white/90 opacity-85'
        }\`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs sm:text-sm font-black text-[#0F766E]">
            1) เลข A–9 บวกกันให้ได้ 10
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#CCFBF1] text-[#0F766E] text-[10px] font-extrabold">
            ต่างเบอร์รี่คู่กันได้!
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {PAIR_EXAMPLES.sumTen.map((pair, idx) => (
            <motion.div
              key={pair.formula}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.08 }}
              className="flex flex-col items-center gap-1 bg-white/90 rounded-xl px-2 py-1.5 border border-[#99F6E4] shadow-sm"
            >
              <div className="flex items-center -space-x-2">
                <MiniBerryCard rank={pair.a.rank} suit={pair.a.suit} size="xs" />
                <MiniBerryCard rank={pair.b.rank} suit={pair.b.suit} size="xs" />
              </div>
              <span className="text-[9.5px] font-black text-[#0F766E]">{pair.formula}</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* ฝั่งขวา: คู่หน้าเหมือน 10, J, Q, K */}
      <div
        className={\`rounded-2xl p-3 border-2 transition-all \${
          showSameFaceFocus
            ? 'bg-[#FFFBEB]/95 border-[#D97706] shadow-md'
            : 'bg-white/75 border-white/90 opacity-85'
        }\`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs sm:text-sm font-black text-[#B45309]">
            2) 10, J, Q, K คู่การ์ดหน้ามันเอง
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-extrabold">
            ต้องหน้าเดียวกัน!
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {PAIR_EXAMPLES.sameFace.map((pair, idx) => (
            <motion.div
              key={pair.formula}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 + idx * 0.08 }}
              className="flex flex-col items-center gap-1 bg-white/90 rounded-xl px-2 py-1.5 border border-[#FDE68A] shadow-sm"
            >
              <div className="flex items-center -space-x-2">
                <MiniBerryCard rank={pair.a.rank} suit={pair.a.suit} size="xs" highlighted={showSameFaceFocus} />
                <MiniBerryCard rank={pair.b.rank} suit={pair.b.suit} size="xs" highlighted={showSameFaceFocus} />
              </div>
              <span className="text-[10px] font-black text-[#B45309]">{pair.formula}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * บทที่ 3: แจกการ์ด 5-6 ใบ & เทิร์นคนแรก (ทิ้ง 1 ใบลงกองทิ้ง)
 * ========================================================================= */
function SceneDealAndFirstTurn({ tick }) {
  // subPhase: 0 = แจกการ์ดวนรอบโต๊ะ | 1 = เช็กมือคนแรก 6 ใบ | 2 = ทิ้ง J ลงกองทิ้งจบเทิร์น
  const subPhase = tick % 3;
  const { players, firstPlayerSixHand, discardedByFirst } = LOCKED_DEMO_TABLE;

  return (
    <div className="w-full space-y-2.5">
      {/* เวทีจำลองผู้เล่น 3 คนบนโต๊ะ */}
      <div className="grid grid-cols-3 gap-2">
        {players.map((p, idx) => {
          const isFirst = idx === 0;
          const cardCount = isFirst ? (subPhase === 2 ? 5 : 6) : 5;
          return (
            <div
              key={p.id}
              className={\`rounded-2xl p-2 border-2 flex flex-col items-center gap-1 transition-all \${
                isFirst
                  ? 'bg-[#FFFBEB]/95 border-[#F59E0B] shadow-md'
                  : 'bg-white/80 border-white/95'
              }\`}
            >
              <div className="flex items-center gap-1 text-[11px] font-black text-[#3B312B]">
                <span>{p.avatar}</span>
                <span className="truncate">{p.name}</span>
              </div>
              <div className="flex items-center -space-x-3 py-0.5">
                {Array.from({ length: cardCount }, (_, ci) => (
                  <motion.div
                    key={\`\${p.id}-\${ci}\`}
                    initial={{ opacity: 0, y: -16, scale: 0.6 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: ci * 0.05 + idx * 0.08 }}
                  >
                    <MiniBerryCard faceDown size="xs" className="w-[22px] h-[32px] sm:w-[26px] sm:h-[38px]" />
                  </motion.div>
                ))}
              </div>
              <span
                className={\`px-2 py-0.5 rounded-full text-[9.5px] font-black \${
                  isFirst ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#F3ECE2] text-[#6B5B4E]'
                }\`}
              >
                {cardCount} ใบ {isFirst && subPhase < 2 ? '(เริ่มก่อน)' : ''}
              </span>
            </div>
          );
        })}
      </div>

      {/* ซูมมือคนแรก 6 ใบ -> เลือกทิ้ง J สตรอเบอร์รี่ ลงกองทิ้ง */}
      <div className="bg-white/85 rounded-2xl p-2.5 sm:p-3 border border-white shadow-inner flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-col items-center gap-1.5 flex-1">
          <span className="text-[11px] font-extrabold text-[#5B4D42]">
            {subPhase === 0 && '1) แจกการ์ดวนรอบโต๊ะ: คนแรก (มีนา) ได้ 6 ใบ คนอื่นได้ 5 ใบ'}
            {subPhase === 1 && '2) มือคนแรกมี 2 คู่ (A+9, 4+6) ยังไม่ครบ 3 คู่ ➔ เลือกทิ้งเศษ 1 ใบ'}
            {subPhase === 2 && '3) ทิ้ง J สตรอเบอร์รี่ ลงกองทิ้ง! จบเทิร์นที่ 5 ใบเป๊ะ'}
          </span>

          <div className="flex items-end justify-center gap-1 sm:gap-1.5 pt-2">
            {firstPlayerSixHand.map((card) => {
              const isDiscardedNow = Boolean(card.willDiscard && subPhase === 2);
              const isSelectedToDiscard = Boolean(card.willDiscard && subPhase === 1);
              return (
                <motion.div
                  key={card.id}
                  animate={{
                    y: isSelectedToDiscard ? -12 : isDiscardedNow ? -28 : 0,
                    opacity: isDiscardedNow ? 0.22 : 1,
                    scale: isSelectedToDiscard ? 1.08 : 1
                  }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                >
                  <MiniBerryCard
                    rank={card.rank}
                    suit={card.suit}
                    size="sm"
                    pairTag={card.pairTag}
                    highlighted={isSelectedToDiscard}
                  />
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* กองทิ้งจำลองด้านขวา */}
        <div className="flex flex-col items-center gap-1 px-3 py-2 rounded-2xl bg-[#F7F1E8] border border-[#E6DAC8] shrink-0">
          <span className="text-[10px] font-black text-[#7D6C5E]">กองทิ้งกลางโต๊ะ</span>
          {subPhase === 2 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.7, x: -30 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            >
              <MiniBerryCard rank={discardedByFirst.rank} suit={discardedByFirst.suit} size="sm" highlighted />
            </motion.div>
          ) : (
            <div className="w-[54px] h-[76px] sm:w-[64px] sm:h-[90px] rounded-[11px] border-2 border-dashed border-[#D6C5B0] flex items-center justify-center text-[9.5px] font-bold text-[#9A8877] text-center px-1">
              รอใบทิ้งแรก
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * บทที่ 4: จังหวะเทิร์นใหม่ — กองจั่ว (คว่ำ) vs กองทิ้ง (หงาย)
 * ========================================================================= */
function SceneDrawVsDiscard({ tick }) {
  // subPhase: 0 = เทียบ 2 ทางเลือก | 1 = ไฮไลต์กองทิ้ง J | 2 = เก็บ J ขึ้นมือเข้าคู่ J-J ทันที!
  const subPhase = tick % 3;
  const { secondPlayerFiveHand, discardedByFirst } = LOCKED_DEMO_TABLE;

  return (
    <div className="w-full space-y-2.5">
      {/* เปรียบเทียบ 2 ทางเลือกชัดเจน */}
      <div className="grid grid-cols-2 gap-2.5">
        <div
          className={\`rounded-2xl p-2.5 border-2 flex items-center gap-2.5 transition-all \${
            subPhase === 0
              ? 'bg-[#FFF7ED] border-[#D98A4E] shadow-md'
              : 'bg-white/80 border-white/90'
          }\`}
        >
          <MiniBerryCard faceDown size="sm" />
          <div className="min-w-0 text-left">
            <div className="flex items-center gap-1 text-xs font-black text-[#B86424]">
              <Hand className="w-3.5 h-3.5 shrink-0" />
              <span>กองจั่ว (สำรับเดิม)</span>
            </div>
            <p className="text-[10px] sm:text-[11px] font-semibold text-[#5B4D42] leading-snug mt-0.5">
              จั่วการ์ดใหม่แบบสุ่มจากสำรับเดิม ลุ้นใบใหม่ + ลุ้นรูนลับแนบมา
            </p>
          </div>
        </div>

        <div
          className={\`rounded-2xl p-2.5 border-2 flex items-center gap-2.5 transition-all \${
            subPhase >= 1
              ? 'bg-[#F0FDFA] border-[#2A9D8F] shadow-md'
              : 'bg-white/80 border-white/90'
          }\`}
        >
          <motion.div animate={{ scale: subPhase === 1 ? [1, 1.08, 1] : 1 }} transition={{ duration: 0.9, repeat: Infinity }}>
            <MiniBerryCard
              rank={discardedByFirst.rank}
              suit={discardedByFirst.suit}
              size="sm"
              highlighted={subPhase === 1}
              dimmed={subPhase === 2}
            />
          </motion.div>
          <div className="min-w-0 text-left">
            <div className="flex items-center gap-1 text-xs font-black text-[#0F766E]">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>กองทิ้ง (ใบคนก่อน)</span>
            </div>
            <p className="text-[10px] sm:text-[11px] font-semibold text-[#5B4D42] leading-snug mt-0.5">
              เก็บการ์ดใบล่าสุดที่คนก่อนเพิ่งทิ้งมา รู้หน้าการ์ดชัวร์ๆ เข้าคู่ได้ทันที!
            </p>
          </div>
        </div>
      </div>

      {/* มือคนที่ 2 (ก้อง ถือ 5 ใบ มี J โพดำรออยู่ -> เก็บ J สตรอเบอร์รี่มาเข้าคู่!) */}
      <div className="bg-white/85 rounded-2xl p-2.5 border border-white shadow-inner flex flex-col items-center gap-1.5">
        <span className="text-[11px] font-extrabold text-[#3B312B]">
          {subPhase === 0 && '🐻 เทิร์นก้อง (ถือ 5 ใบ): เลือกจั่วจาก "กองจั่ว" หรือเก็บจาก "กองทิ้ง" 1 ใบ'}
          {subPhase === 1 && '✨ ก้องมี J แบล็กเบอร์รี่ รออยู่พอดี ➔ กดเก็บ J สตรอเบอร์รี่ จากกองทิ้ง!'}
          {subPhase === 2 && '🎉 เก็บ J เข้ามือเป็น 6 ใบ ➔ จับคู่ครบ 3 คู่เต็ม (2+8, 10+10, J+J) น็อกได้เลย!'}
        </span>

        <div className="flex items-end justify-center gap-1 sm:gap-1.5 pt-2">
          {secondPlayerFiveHand.map((card) => (
            <MiniBerryCard
              key={card.id}
              rank={card.rank}
              suit={card.suit}
              size="sm"
              pairTag={subPhase === 2 && card.matchesDiscard ? 'คู่ 3!' : card.pairTag}
              highlighted={Boolean(card.matchesDiscard && subPhase >= 1)}
            />
          ))}

          <AnimatePresence>
            {subPhase === 2 && (
              <motion.div
                key="taken-j-heart"
                initial={{ opacity: 0, y: -36, scale: 0.7 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              >
                <MiniBerryCard
                  rank={discardedByFirst.rank}
                  suit={discardedByFirst.suit}
                  size="sm"
                  pairTag="คู่ 3!"
                  highlighted
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * บทที่ 5: การชนะ & กดปุ่มประกาศน็อก + กติกาปั่นเสริมบนโต๊ะ
 * ========================================================================= */
function SceneWinningKnock({ tick }) {
  const pulseKnock = tick % 2 === 1;

  return (
    <div className="w-full space-y-2.5">
      <div className="bg-gradient-to-br from-[#FFFBEB] via-[#FFFDF5] to-[#FEF3C7] rounded-2xl p-3 border-2 border-[#F59E0B] shadow-md flex flex-col items-center gap-2.5">
        {/* แยกโชว์ 3 คู่ชัดเจน */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 pt-1">
          {[0, 1, 2].map((pIdx) => {
            const pairCards = LOCKED_WINNING_HAND.filter((c) => c.pairIndex === pIdx);
            const theme = PAIR_BADGE_THEMES[pIdx];
            return (
              <motion.div
                key={pIdx}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: pIdx * 0.12 }}
                className="flex flex-col items-center gap-1 rounded-2xl p-1.5 border bg-white/85 shadow-sm"
                style={{ borderColor: theme.border }}
              >
                <div className="flex items-center -space-x-2">
                  {pairCards.map((c) => (
                    <MiniBerryCard key={c.id} rank={c.rank} suit={c.suit} size="sm" highlighted />
                  ))}
                </div>
                <span
                  className="px-2 py-0.5 rounded-full text-[9.5px] font-black"
                  style={{ background: theme.bg, color: theme.text }}
                >
                  ✨ {pairCards[0]?.pairLabel}
                </span>
              </motion.div>
            );
          })}
        </div>

        {/* ปุ่มประกาศน็อกสีทองจำลอง */}
        <motion.div
          animate={{ scale: pulseKnock ? [1, 1.07, 1] : 1 }}
          transition={{ duration: 0.9, repeat: Infinity }}
          className="px-5 py-2 rounded-full bg-gradient-to-r from-[#D49A2A] via-[#F59E0B] to-[#D97706] border-2 border-[#FEF08A] text-white font-black text-xs sm:text-sm shadow-[0_0_24px_rgba(245,158,11,0.65)] flex items-center gap-1.5"
        >
          <Crown className="w-4 h-4 shrink-0" />
          <span>ประกาศน็อก! (ครบ 3 คู่ • รับเหรียญรางวัล)</span>
        </motion.div>
      </div>

      {/* เสริมกติกาปั่นบนโต๊ะ 2 อย่าง */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="rounded-2xl bg-[#F5F3FF]/90 border border-[#C4B5FD] px-3 py-2 flex items-center gap-2 text-left">
          <div className="w-8 h-8 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center shrink-0 shadow">
            <Zap className="w-4 h-4" />
          </div>
          <div className="text-[10.5px] leading-snug">
            <p className="font-black text-[#4C1D95]">ดวลพลังเวทเป่ายิ้งฉุบ</p>
            <p className="font-semibold text-[#5B4D42]">วางเลขเดียวกับใบล่าสุดของเพื่อน = เปิดศึกแย่งการ์ด!</p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFF1F2]/90 border border-[#FECDD3] px-3 py-2 flex items-center gap-2 text-left">
          <div className="w-8 h-8 rounded-xl bg-[#E11D48] text-white flex items-center justify-center shrink-0 shadow">
            <Wind className="w-4 h-4" />
          </div>
          <div className="text-[10.5px] leading-snug">
            <p className="font-black text-[#881337]">พายุหมุนเบอร์รี่ 3 ครั้งติด</p>
            <p className="font-semibold text-[#5B4D42]">ทิ้งเบอร์รี่ชนิดเดียวกัน 3 เทิร์นติด = ยำเบอร์รี่นั้นทั้งโต๊ะ!</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * บทที่ 6: โชว์เฉพาะหน้าตาการ์ดพิเศษ 5 กลุ่ม (ห้ามเฉลยอีเวนต์!)
 * ========================================================================= */
function SceneMysterySpecialCards() {
  const renderArt = (kind) => {
    if (kind === 'golden_wild') return <BerryIcon suit="golden" size={44} className="drop-shadow-md" />;
    if (kind === 'rainbow_burn') {
      return (
        <span className="text-4xl drop-shadow-[0_0_12px_rgba(255,255,255,0.85)]" aria-hidden="true">
          🔥
        </span>
      );
    }
    if (kind === 'berry_witch') return <WitchIcon suit="spades" size={44} className="drop-shadow-md" />;
    if (kind === 'berry_fairy') return <FairyIcon suit="hearts" size={44} className="drop-shadow-md" />;
    return <BlackCatIcon size={44} className="drop-shadow-[0_0_10px_rgba(253,224,71,0.7)]" />;
  };

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 py-1">
        {MYSTERY_SPECIAL_CARDS.map((card, idx) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 18, rotateY: 50 }}
            animate={{ opacity: 1, y: [0, -5, 0], rotateY: 0 }}
            transition={{
              opacity: { duration: 0.35, delay: idx * 0.1 },
              rotateY: { duration: 0.45, delay: idx * 0.1 },
              y: { duration: 2.6 + idx * 0.2, repeat: Infinity, ease: 'easeInOut' }
            }}
            className="relative w-[88px] h-[126px] sm:w-[104px] sm:h-[146px] rounded-[16px] border-2 p-2 flex flex-col items-center justify-between shadow-xl select-none"
            style={{
              background: card.bg,
              borderColor: card.border,
              boxShadow: \`0 0 18px \${card.colorA}55, 0 8px 18px rgba(15, 10, 30, 0.25)\`
            }}
          >
            <div className="w-full flex items-center justify-between">
              <span className="px-1.5 py-0.5 rounded-full bg-black/45 border border-white/40 text-[9px] font-black text-[#FEF08A]">
                {card.badge}
              </span>
              <HelpCircle className="w-3.5 h-3.5 text-white/85" />
            </div>

            <div className="my-auto flex items-center justify-center">{renderArt(card.kind)}</div>

            <div className="w-full text-center">
              <span
                className={\`inline-block px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black whitespace-nowrap \${
                  card.kind === 'golden_wild'
                    ? 'bg-white/85 text-[#8B5804]'
                    : 'bg-black/45 text-white border border-white/25'
                }\`}
              >
                {card.name}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      <p className="text-center text-[11px] font-extrabold text-[#7D6C5E]">
        🤫 ความสามารถลับของทั้ง 5 กลุ่มถูกเก็บไว้เป็นปริศนา — ลองไปจั่วเจอกันเองบนโต๊ะจริงนะ!
      </p>
    </div>
  );
}

/* =========================================================================
 * บทที่ 7: ระบบรูนอักขระ & กระเป๋ารูน 3 ช่อง + 9 รูนแบ่งความหายาก
 * ========================================================================= */
function SceneRuneSystem() {
  return (
    <div className="w-full grid grid-cols-1 md:grid-cols-[138px_1fr] gap-2.5 items-stretch">
      {/* ฝั่งซ้าย: จำลองดาวสี่แฉก + กระเป๋ารูน 3 ช่อง */}
      <div className="rounded-2xl bg-gradient-to-b from-[#1E1436] to-[#311B5C] border-2 border-[#C4B5FD]/70 p-2.5 flex flex-row md:flex-col items-center justify-center gap-2 text-white shadow-lg">
        <div className="flex flex-col items-center gap-1">
          <div className="w-9 h-9 rounded-full bg-white/15 border border-[#FEF08A] flex items-center justify-center shadow-[0_0_16px_rgba(254,240,138,0.65)] animate-pulse">
            <Sparkles className="w-5 h-5 text-[#FEF08A]" />
          </div>
          <span className="text-[9px] font-black text-[#FEF08A] text-center leading-tight">
            ดาวเตือนรูนใหญ่
          </span>
        </div>

        <div className="flex flex-row md:flex-col gap-1.5 bg-white/10 rounded-xl p-1.5 border border-white/25">
          {['sticky_honey', 'inferno_chili', 'news_owl'].map((rt) => (
            <div
              key={rt}
              className="w-9 h-9 rounded-lg bg-white/15 border border-white/50 flex items-center justify-center shadow"
            >
              <RuneIcon type={rt} size={22} />
            </div>
          ))}
        </div>

        <div className="text-center">
          <span className="inline-block px-2 py-0.5 rounded-full bg-[#F59E0B]/30 border border-[#FEF08A]/60 text-[9px] font-black text-[#FEF08A]">
            สูงสุด 3 ช่อง • ไม่ซ้ำ!
          </span>
        </div>
      </div>

      {/* ฝั่งขวา: 9 รูนแบ่งตามระดับความหายาก */}
      <div className="rounded-2xl bg-white/85 border border-white p-2.5 space-y-2 shadow-inner">
        {TUTORIAL_RUNE_GROUPS.map((group) => (
          <div key={group.rarity} className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span
                className="px-2 py-0.5 rounded-full text-[9.5px] font-black"
                style={{ background: group.badgeBg, color: group.badgeColor }}
              >
                {group.label}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {group.items.map((item) => (
                <div
                  key={item.type}
                  className="rounded-xl bg-[#FAF6F0] border border-[#EAE0D3] px-2 py-1.5 flex items-center gap-1.5 min-w-0"
                >
                  <RuneIcon type={item.type} size={22} className="shrink-0" />
                  <div className="min-w-0 text-left">
                    <p className="text-[10px] font-black text-[#3B312B] truncate leading-tight">
                      {item.name}
                    </p>
                    <p className="text-[8.5px] font-bold text-[#7D6C5E] truncate leading-tight">
                      {item.short}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TutorialGuideModal({
  open = false,
  mode = 'solo', // 'solo' | 'sync'
  syncState = null,
  myPlayerId = null,
  canControl = true,
  onSyncStep,
  onCloseForAll,
  onHideLocal
}) {
  const [localStep, setLocalStep] = useState(0);
  const [localAuto, setLocalAuto] = useState(true);
  const [sceneTick, setSceneTick] = useState(0);
  const [autoProgress, setAutoProgress] = useState(0);

  const isSync = mode === 'sync' && Boolean(syncState?.active);
  const currentStepIdx = isSync ? Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, syncState.stepIndex || 0)) : localStep;
  const isPlayingAuto = isSync ? Boolean(syncState.isPlayingAuto) : localAuto;
  const step = TUTORIAL_STEPS[currentStepIdx] || TUTORIAL_STEPS[0];

  // รีเซ็ตจังหวะแอนิเมชันย่อยและเล่นเสียงกระดิ่งทุกครั้งที่เปลี่ยนบท
  useEffect(() => {
    if (!open) return;
    setSceneTick(0);
    setAutoProgress(0);
    playFairyGuideChime(currentStepIdx);
  }, [open, currentStepIdx]);

  // ลูปแอนิเมชันย่อยภายในแต่ละบท (เปลี่ยนจังหวะทุก 2.4 วิ)
  useEffect(() => {
    if (!open) return undefined;
    const id = setInterval(() => {
      setSceneTick((t) => t + 1);
    }, 2400);
    return () => clearInterval(id);
  }, [open, currentStepIdx]);

  const goToStep = (nextIdx, nextAuto = isPlayingAuto) => {
    const clamped = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, nextIdx));
    if (isSync) {
      if (!canControl) return;
      onSyncStep?.({ stepIndex: clamped, isPlayingAuto: nextAuto });
    } else {
      setLocalStep(clamped);
      setLocalAuto(nextAuto);
    }
  };

  const toggleAutoPlay = () => {
    playCeramicTap();
    if (isSync) {
      if (!canControl) return;
      onSyncStep?.({ stepIndex: currentStepIdx, isPlayingAuto: !isPlayingAuto });
    } else {
      setLocalAuto((v) => !v);
    }
  };

  // ตัวนับเวลา Auto-Play (เฉพาะผู้ควบคุมสไลด์เป็นคนสั่งเปลี่ยนบทในโหมด Sync)
  useEffect(() => {
    if (!open || !isPlayingAuto) {
      setAutoProgress(0);
      return undefined;
    }
    const duration = step.autoDurationMs || 9000;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setAutoProgress(pct);

      if (elapsed >= duration) {
        clearInterval(timer);
        if (currentStepIdx < TUTORIAL_STEPS.length - 1) {
          if (!isSync || canControl) {
            goToStep(currentStepIdx + 1, true);
          }
        } else if (!isSync || canControl) {
          goToStep(currentStepIdx, false);
        }
      }
    }, 80);

    return () => clearInterval(timer);
  }, [open, isPlayingAuto, currentStepIdx, isSync, canControl, step.autoDurationMs]);

  if (!open || typeof document === 'undefined') return null;

  const isHost = isSync && syncState?.hostPlayerId === myPlayerId;

  const content = (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[115] bg-[#1E1510]/60 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="cozy-glass relative w-full max-w-[780px] max-h-[94dvh] rounded-[26px] sm:rounded-[32px] border-2 border-[#FEF08A]/90 shadow-[0_24px_60px_rgba(32,18,8,0.45)] flex flex-col overflow-hidden"
          style={{
            background: 'linear-gradient(160deg, rgba(255,253,247,0.97) 0%, rgba(253,246,232,0.96) 55%, rgba(248,239,246,0.97) 100%)'
          }}
        >
          {/* หัวหน้าต่าง: ป้ายโหมดซิงก์ + ป้ายบทเรียน + ปุ่มปิด/ซ่อน */}
          <div className="px-4 sm:px-5 pt-3.5 pb-2.5 border-b border-[#EADBC8] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white text-[10px] sm:text-xs font-black shadow-sm whitespace-nowrap">
                {step.badge}
              </span>
              {isSync ? (
                <span className="px-2.5 py-1 rounded-full bg-[#DCF5F0] border border-[#2A9D8F]/40 text-[#0F766E] text-[10px] sm:text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap">
                  <Users className="w-3 h-3 shrink-0" />
                  <span>
                    {syncState.hostAvatar} {syncState.hostName} ฉายให้ดูพร้อมกันทั้งโต๊ะ
                  </span>
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-[#F3ECE2] text-[#7D6C5E] text-[10px] sm:text-xs font-bold whitespace-nowrap">
                  โหมดดูส่วนตัว
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isSync && !isHost && (
                <button
                  type="button"
                  onClick={() => {
                    playCeramicTap();
                    onHideLocal?.();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-black/5 hover:bg-black/10 text-[#5B4D42] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>ซ่อนเฉพาะจอฉัน</span>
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
                  title={isSync ? 'ปิดทูทอเรียลของทั้งโต๊ะ' : 'ปิดทูทอเรียล'}
                  className="px-2.5 py-1.5 rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{isSync ? 'ปิดทั้งโต๊ะ' : 'ปิด'}</span>
                </button>
              )}
            </div>
          </div>

          {/* เนื้อหาหลัก (เลื่อนได้บนจอมือถือเล็ก) */}
          <div className="flex-1 overflow-y-auto cozy-scroll px-4 sm:px-6 py-3 space-y-3">
            {/* นางฟ้าสีทอง + กล่องคำพูดอธิบาย */}
            <div className="flex items-center gap-2.5 sm:gap-4 bg-white/80 rounded-2xl p-2.5 sm:p-3 border border-[#FDE68A] shadow-sm">
              <GoldenGuideFairy mood={step.mood} size={86} className="w-[72px] h-[72px] sm:w-[92px] sm:h-[92px]" />
              <div className="min-w-0 flex-1 text-left">
                <h2 className="text-sm sm:text-lg font-black text-[#3B312B] leading-tight">
                  {step.title}
                </h2>
                <p className="text-[10.5px] sm:text-xs font-bold text-[#B45309] mt-0.5">
                  {step.subtitle}
                </p>
                <p className="text-[11.5px] sm:text-[13px] font-semibold text-[#4A3D34] leading-relaxed mt-1.5">
                  “{step.fairySpeech}”
                </p>
              </div>
            </div>

            {/* เวทีแอนิเมชัน & อินโฟกราฟิกของแต่ละบท */}
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                className="w-full"
              >
                {currentStepIdx === 0 && <SceneCoreDeck tick={sceneTick} />}
                {currentStepIdx === 1 && <ScenePairingRules tick={sceneTick} />}
                {currentStepIdx === 2 && <SceneDealAndFirstTurn tick={sceneTick} />}
                {currentStepIdx === 3 && <SceneDrawVsDiscard tick={sceneTick} />}
                {currentStepIdx === 4 && <SceneWinningKnock tick={sceneTick} />}
                {currentStepIdx === 5 && <SceneMysterySpecialCards />}
                {currentStepIdx === 6 && <SceneRuneSystem />}
              </motion.div>
            </AnimatePresence>

            {/* จุดสรุปสั้นๆ ท้ายฉาก */}
            <div className="rounded-2xl bg-[#FAF4EB]/90 border border-[#EAE0D3] px-3.5 py-2.5 space-y-1 text-left">
              {step.highlights.map((line, idx) => (
                <div key={idx} className="flex items-start gap-2 text-[11px] sm:text-xs font-semibold text-[#4A3D34]">
                  <span className="text-[#D97706] font-black leading-snug shrink-0">✦</span>
                  <span className="leading-snug">{line}</span>
                </div>
              ))}
            </div>
          </div>

          {/* หลอดเวลา Auto-Play */}
          <div className="h-1 w-full bg-[#EFE6D8] shrink-0 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#F59E0B] via-[#D98A4E] to-[#2A9D8F] transition-all duration-100"
              style={{ width: \`\${isPlayingAuto ? autoProgress : 0}%\` }}
            />
          </div>

          {/* แถบควบคุมสไลด์ด้านล่าง */}
          <div className="px-4 sm:px-5 py-2.5 bg-white/85 border-t border-[#EADBC8] flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              disabled={!canControl || currentStepIdx === 0}
              onClick={() => {
                playCeramicTap();
                goToStep(currentStepIdx - 1);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#F3ECE2] hover:bg-[#E7DAC9] text-[#4A3D34] text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">ย้อนกลับ</span>
            </button>

            {/* จุดข้ามบท 1–7 + ปุ่ม Auto-Play */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canControl}
                onClick={toggleAutoPlay}
                title={isPlayingAuto ? 'หยุดเล่นอัตโนมัติ' : 'เล่นสไลด์อัตโนมัติ'}
                className={\`px-2.5 py-1 rounded-full text-[10.5px] font-black inline-flex items-center gap-1 border disabled:opacity-45 cursor-pointer \${
                  isPlayingAuto
                    ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#B45309]'
                    : 'bg-white border-[#D6C5B0] text-[#7D6C5E]'
                }\`}
              >
                {isPlayingAuto ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span className="hidden sm:inline">{isPlayingAuto ? 'อัตโนมัติ' : 'หยุดนิ่ง'}</span>
              </button>

              <div className="flex items-center gap-1.5">
                {TUTORIAL_STEPS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!canControl}
                    onClick={() => {
                      playCeramicTap();
                      goToStep(idx);
                    }}
                    title={s.title}
                    className={\`h-2.5 rounded-full transition-all cursor-pointer disabled:cursor-default \${
                      idx === currentStepIdx
                        ? 'w-6 bg-gradient-to-r from-[#D97706] to-[#F59E0B]'
                        : 'w-2.5 bg-[#D6C5B0] hover:bg-[#B49F89]'
                    }\`}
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
                  goToStep(currentStepIdx + 1);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#D98A4E] to-[#F59E0B] hover:brightness-105 text-white text-xs font-black shadow inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer"
              >
                <span>ถัดไป</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  if (isSync && canControl) onCloseForAll?.();
                  else onHideLocal?.();
                }}
                className="px-4 py-1.5 rounded-xl bg-[#2A9D8F] hover:bg-[#23867a] text-white text-xs font-black shadow inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>เข้าใจแล้ว ลุยเลย!</span>
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );

  return createPortal(content, document.body);
}
`;
writeFile('client/src/components/modals/TutorialGuideModal.jsx', tutorialModalCode);

// =============================================================================
// 3. client/src/components/hud/RoundControlBar.jsx
//    เพิ่มปุ่มกดพิเศษสีทอง "✨ วิธีเล่น" พร้อมเมนูกดเลือก (ฉายพร้อมกันทั้งโต๊ะ / ดูส่วนตัว)
// =============================================================================
const updatedRoundControlBarCode = `import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Play, RotateCcw, Users, Sparkles, BookOpen } from 'lucide-react';
import { buildGradientCss } from '../utils/theme';
import { playCeramicTap } from '../utils/soundEngine';

export default function RoundControlBar({
  snapshot,
  player,
  mySeat,
  onToggleReady,
  onStartRound,
  onResetLobby,
  onOpenRoomTutorial,
  onOpenSoloTutorial,
  busy
}) {
  const [guideMenuOpen, setGuideMenuOpen] = useState(false);

  if (!player) return null;

  const status = snapshot?.status || 'waiting';
  const roundNumber = snapshot?.roundNumber || 1;
  const summary = snapshot?.readySummary || {
    occupiedCount: 0,
    readyCount: 0,
    minPlayers: 2,
    allReady: false,
    canStart: false
  };
  const countdownSec = snapshot?.countdownSec;
  const seats = snapshot?.seats || [];
  const activeSeat = seats.find((s) => s.seatIndex === snapshot?.activeSeatIndex);
  const isSeated = Boolean(mySeat && mySeat.occupied);
  const isReady = Boolean(mySeat?.ready);
  const myGradient = buildGradientCss(player.theme);
  const canRoomWatch = status === 'waiting';

  return (
    <div className="fixed inset-x-0 z-40 px-3 flex justify-center pointer-events-none bottom-[calc(70px_+_env(safe-area-inset-bottom,0px))] sm:bottom-5">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto relative w-full max-w-[430px] sm:w-auto sm:max-w-[94vw]"
      >
        {/* เมนูเลือกโหมดทูทอเรียลนางฟ้าสีทอง */}
        <AnimatePresence>
          {guideMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.94 }}
              className="absolute bottom-[calc(100%+10px)] right-0 sm:right-2 w-[250px] cozy-glass rounded-2xl p-2 shadow-2xl border-2 border-[#FEF08A] flex flex-col gap-1.5 z-50"
            >
              <p className="px-2 pt-0.5 text-[10.5px] font-black text-[#B45309] flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>ทูทอเรียลนางฟ้าสีทอง</span>
              </p>

              {canRoomWatch && (
                <button
                  type="button"
                  onClick={() => {
                    playCeramicTap();
                    setGuideMenuOpen(false);
                    onOpenRoomTutorial?.();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:brightness-105 text-white text-left shadow cursor-pointer transition-transform active:scale-95"
                >
                  <div className="flex items-center gap-1.5 text-xs font-black">
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>ฉายพร้อมกันทั้งโต๊ะ</span>
                  </div>
                  <p className="text-[9.5px] text-white/90 font-semibold mt-0.5">
                    ทุกคนในห้องเห็นฉากล็อกผลเดียวกัน
                  </p>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  setGuideMenuOpen(false);
                  onOpenSoloTutorial?.();
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF4EB] hover:bg-[#F3E7D7] text-[#3B312B] border border-[#E6DAC8] text-left cursor-pointer transition-transform active:scale-95"
              >
                <div className="flex items-center gap-1.5 text-xs font-black">
                  <BookOpen className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  <span>ดูเฉพาะหน้าจอฉัน</span>
                </div>
                <p className="text-[9.5px] text-[#7D6C5E] font-semibold mt-0.5">
                  เปิดดูแบบส่วนตัว ไม่รบกวนเพื่อน
                </p>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="cozy-glass rounded-[22px] sm:rounded-[26px] p-2.5 sm:px-3.5 sm:py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 sm:gap-2.5 shadow-xl">
          {/* แถวสถานะรอบเกม */}
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-xl sm:rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB]">
            {status === 'playing' ? (
              <>
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2A9D8F] shrink-0" />
                <div className="text-[11px] sm:text-xs leading-tight text-center">
                  <span className="font-extrabold text-[#3B312B]">รอบ {roundNumber}</span>
                  {activeSeat && (
                    <span className="ml-1.5 text-[#2A9D8F] font-bold">
                      • ถึงตา {activeSeat.avatar} {activeSeat.name} ({activeSeat.cardCount} ใบ)
                    </span>
                  )}
                </div>
              </>
            ) : status === 'starting' ? (
              <>
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D98A4E] animate-spin shrink-0" />
                <span className="text-[11px] sm:text-xs font-extrabold text-[#D98A4E]">
                  พร้อมครบแล้ว! เริ่มรอบ {roundNumber} ใน {countdownSec} วิ...
                </span>
              </>
            ) : (
              <>
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D98A4E] shrink-0" />
                <div className="text-[11px] sm:text-xs font-bold text-[#5B4D42]">
                  รอบ {roundNumber} • พร้อม{' '}
                  <span className="text-[#2A9D8F]">
                    {summary.readyCount}/{summary.occupiedCount}
                  </span>
                  {summary.occupiedCount < summary.minPlayers && (
                    <span className="ml-1 text-[10px] sm:text-[11px] font-medium text-[#8C7A6B]">
                      (รอขั้นต่ำ {summary.minPlayers} คน)
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          {/* แถวปุ่มโต้ตอบหลัก + ปุ่มพิเศษวิธีเล่น */}
          {status !== 'playing' ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {isSeated ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onToggleReady}
                    className={\`flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2.5 sm:py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-md transition-all active:scale-95 disabled:opacity-60 cursor-pointer \${
                      isReady
                        ? 'bg-[#DCF5F0] text-[#2A9D8F] border border-[#2A9D8F]/40 hover:bg-[#c9efe7]'
                        : 'text-white border border-white/60 hover:brightness-105'
                    }\`}
                    style={isReady ? undefined : { background: myGradient }}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isReady ? 'พร้อมแล้ว ✓' : 'กดพร้อม (Ready)'}</span>
                  </button>

                  {summary.canStart && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onStartRound}
                      className="flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2.5 sm:py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-extrabold text-white bg-[#2A9D8F] hover:bg-[#23867a] shadow-md flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      <span>เริ่มรอบทันที</span>
                    </button>
                  )}
                </>
              ) : (
                <span className="text-center px-3 py-1.5 rounded-xl bg-[#FDECD8] text-[#B0642B] text-xs font-bold">
                  โหมดผู้ชม
                </span>
              )}

              {/* ปุ่มพิเศษสีทองเปิดไกด์นางฟ้าสีทอง */}
              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  setGuideMenuOpen((v) => !v);
                }}
                title="เปิดทูทอเรียลไกด์นางฟ้าสีทอง (สอนวิธีเล่นแบบแอนิเมชัน)"
                className="justify-center px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black text-white bg-gradient-to-r from-[#D49A2A] via-[#F59E0B] to-[#D97706] border border-[#FEF08A] shadow-[0_0_16px_rgba(245,158,11,0.45)] flex items-center gap-1.5 hover:brightness-105 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>วิธีเล่น</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={onResetLobby}
              className="justify-center px-3.5 py-2 rounded-xl sm:rounded-2xl text-xs font-extrabold bg-[#DC2626] hover:bg-[#B91C1C] text-white border border-white/40 shadow-md flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-white" />
              <span>เริ่มรอบใหม่</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
`;
writeFile('client/src/components/hud/RoundControlBar.jsx', updatedRoundControlBarCode);

// =============================================================================
// 4. client/src/components/hud/AmbienceControlHud.jsx
//    เพิ่มปุ่มไอคอนไกด์สีทองเล็กกะทัดรัดข้างฟันเฟือง (เปิดดูส่วนตัวได้ตลอดแม้ระหว่างแข่ง)
// =============================================================================
let ambCode = readFile('client/src/components/hud/AmbienceControlHud.jsx');
if (!ambCode.includes('onOpenGuide')) {
  ambCode = ambCode
    .replace(
      "import { Settings, Sparkles, Volume2, VolumeX, RotateCcw } from 'lucide-react';",
      "import { Settings, Sparkles, Volume2, VolumeX, RotateCcw, BookOpen } from 'lucide-react';"
    )
    .replace(
      "  resetBusy = false\n}) {",
      "  resetBusy = false,\n  onOpenGuide\n}) {"
    )
    .replace(
      `        <button
          type="button"
          onClick={() => {
            playCeramicTap();
            setOpen((v) => !v);
          }}`,
      `        {onOpenGuide && (
          <button
            type="button"
            onClick={() => {
              playCeramicTap();
              onOpenGuide();
            }}
            title="คู่มือวิธีเล่น (นางฟ้าสีทอง)"
            aria-label="เปิดคู่มือวิธีเล่น"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] border border-[#FEF08A] text-white shadow-lg flex items-center justify-center hover:scale-105 active:scale-90 transition-transform cursor-pointer"
          >
            <BookOpen className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playCeramicTap();
            setOpen((v) => !v);
          }}`
    );
  writeFile('client/src/components/hud/AmbienceControlHud.jsx', ambCode);
}

// =============================================================================
// 5. client/src/App.jsx
//    - Import TutorialGuideModal
//    - State & Handlers สำหรับโหมด Watch Together (Room-Sync) และ Solo Mode
//    - ปุ่มลอย "กลับเข้าดูไกด์กับเพื่อน" หากซ่อนเฉพาะหน้าจอตัวเองขณะที่ห้องยังฉายอยู่
// =============================================================================
let appCode = readFile('client/src/App.jsx');

if (!appCode.includes('TutorialGuideModal')) {
  // 5.1 Import TutorialGuideModal
  const resetImportLine = "import ResetVoteModal from './components/modals/ResetVoteModal';";
  if (!appCode.includes(resetImportLine)) {
    throw new Error('ไม่พบ import ResetVoteModal ใน client/src/App.jsx');
  }
  appCode = appCode.replace(
    resetImportLine,
    `${resetImportLine}\nimport TutorialGuideModal from './components/modals/TutorialGuideModal';`
  );

  // 5.2 เพิ่ม state สำหรับ Tutorial Guide ใกล้ๆ const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteStateLine = '  const [paletteOpen, setPaletteOpen] = useState(false);';
  if (!appCode.includes(paletteStateLine)) {
    throw new Error('ไม่พบ paletteOpen state ใน client/src/App.jsx');
  }
  appCode = appCode.replace(
    paletteStateLine,
    `${paletteStateLine}
  const [soloTutorialOpen, setSoloTutorialOpen] = useState(false);
  const [dismissedTutorialId, setDismissedTutorialId] = useState(null);`
  );

  // 5.3 เพิ่ม Handlers ก่อน return (
  const closePeekAnchor = '  const handleClosePeekSession = useCallback(() => {';
  if (!appCode.includes(closePeekAnchor)) {
    throw new Error('ไม่พบ handleClosePeekSession ใน client/src/App.jsx');
  }

  const tutorialHandlersBlock = `  const activeRoomTutorial = snapshot?.tutorialShow?.active ? snapshot.tutorialShow : null;
  const isRoomTutorialVisible = Boolean(
    activeRoomTutorial && dismissedTutorialId !== activeRoomTutorial.id
  );
  const tutorialModalOpen = isRoomTutorialVisible || soloTutorialOpen;
  const tutorialModalMode = isRoomTutorialVisible ? 'sync' : 'solo';

  const canControlRoomTutorial = (() => {
    if (!activeRoomTutorial) return true;
    if (activeRoomTutorial.hostPlayerId === player?.playerId) return true;
    const hostOnline = (snapshot?.seats || []).some(
      (s) => s.occupied && s.online && s.playerId === activeRoomTutorial.hostPlayerId
    );
    return !hostOnline;
  })();

  const handleOpenRoomTutorial = useCallback(() => {
    if (!player?.playerId || !socketRef.current?.connected) {
      setSoloTutorialOpen(true);
      return;
    }
    setDismissedTutorialId(null);
    setSoloTutorialOpen(false);
    socketRef.current.emit(
      'tutorial:open',
      {
        playerId: player.playerId,
        playerName: player.name,
        playerAvatar: player.avatar
      },
      (res) => {
        if (res && !res.ok && res.error) {
          showToast(res.error, '#D49A2A');
          setSoloTutorialOpen(true);
        }
      }
    );
  }, [player?.playerId, player?.name, player?.avatar, showToast]);

  const handleSyncTutorialStep = useCallback(
    ({ stepIndex, isPlayingAuto }) => {
      if (!player?.playerId || !socketRef.current?.connected) return;
      socketRef.current.emit(
        'tutorial:sync_step',
        { playerId: player.playerId, stepIndex, isPlayingAuto },
        (res) => {
          if (res && !res.ok && res.error) {
            showToast(res.error, '#D49A2A');
          }
        }
      );
    },
    [player?.playerId, showToast]
  );

  const handleCloseRoomTutorialForAll = useCallback(() => {
    if (!player?.playerId || !socketRef.current?.connected) {
      setSoloTutorialOpen(false);
      return;
    }
    socketRef.current.emit('tutorial:close', { playerId: player.playerId }, (res) => {
      if (res && !res.ok && res.error) {
        showToast(res.error, '#D49A2A');
      }
    });
  }, [player?.playerId, showToast]);

  const handleHideLocalTutorial = useCallback(() => {
    if (activeRoomTutorial) {
      setDismissedTutorialId(activeRoomTutorial.id);
    }
    setSoloTutorialOpen(false);
  }, [activeRoomTutorial]);

`;
  appCode = appCode.replace(closePeekAnchor, tutorialHandlersBlock + closePeekAnchor);

  // 5.4 ส่ง onOpenGuide เข้า AmbienceControlHud
  appCode = appCode.replace(
    '        resetBusy={actionBusy}\n      />',
    `        resetBusy={actionBusy}
        onOpenGuide={() => setSoloTutorialOpen(true)}
      />`
  );

  // 5.5 ส่ง onOpenRoomTutorial & onOpenSoloTutorial เข้า RoundControlBar
  appCode = appCode.replace(
    '          onResetLobby={handleRequestReset}\n          busy={actionBusy}\n        />',
    `          onResetLobby={handleRequestReset}
          onOpenRoomTutorial={handleOpenRoomTutorial}
          onOpenSoloTutorial={() => setSoloTutorialOpen(true)}
          busy={actionBusy}
        />`
  );

  // 5.6 เรนเดอร์ TutorialGuideModal + ปุ่มลอยกลับเข้าดูไกด์พร้อมเพื่อนหลัง ResetVoteModal
  const resetModalEndAnchor = `        onVote={handleVoteReset}
      />`;
  if (!appCode.includes(resetModalEndAnchor)) {
    throw new Error('ไม่พบ ResetVoteModal ใน client/src/App.jsx');
  }
  const tutorialRenderBlock = `${resetModalEndAnchor}

      {/* ปุ่มลอยกลับเข้าดูทูทอเรียลพร้อมเพื่อน (แสดงเมื่อกดซ่อนไว้ขณะที่โต๊ะยังฉายอยู่) */}
      {activeRoomTutorial && dismissedTutorialId === activeRoomTutorial.id && (
        <div className="fixed top-[106px] sm:top-[64px] left-1/2 -translate-x-1/2 z-[48]">
          <button
            type="button"
            onClick={() => {
              playCeramicTap();
              setDismissedTutorialId(null);
            }}
            className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] border border-[#FEF08A] text-white text-[11px] sm:text-xs font-black shadow-lg inline-flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>กลับเข้าดูไกด์กับ {activeRoomTutorial.hostName}</span>
          </button>
        </div>
      )}

      {/* หน้าต่างทูทอเรียลไกด์นางฟ้าสีทอง 7 บท (รองรับ Watch Together ซิงก์ทั้งโต๊ะ และ Solo Mode) */}
      <TutorialGuideModal
        open={tutorialModalOpen}
        mode={tutorialModalMode}
        syncState={activeRoomTutorial}
        myPlayerId={player?.playerId}
        canControl={tutorialModalMode === 'sync' ? canControlRoomTutorial : true}
        onSyncStep={handleSyncTutorialStep}
        onCloseForAll={handleCloseRoomTutorialForAll}
        onHideLocal={handleHideLocalTutorial}
      />`;

  appCode = appCode.replace(resetModalEndAnchor, tutorialRenderBlock);
  writeFile('client/src/App.jsx', appCode);
} else {
  console.log('[SKIP] client/src/App.jsx already wired to TutorialGuideModal');
}

// =============================================================================
// 6. สั่ง Production Build ฝั่ง Client ยืนยัน 100%
// =============================================================================
console.log('[BUILD] Running npm run build --prefix client...');
execSync('npm run build --prefix client', { stdio: 'inherit' });
console.log('[DONE] Batch 2/2 Golden Fairy Tutorial Guide & Room-Sync Watch Party built cleanly!');