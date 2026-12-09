import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Sparkles, Clock, X } from 'lucide-react';
import AvatarBadge from '../utils/AvatarBadge';
import BerryIcon from '../utils/BerryIcon';
import RuneIcon from '../utils/RuneIcon';
import { SUIT_META, getNeededRankLabel, isGoldenWildCard } from '../utils/cardHelpers';
import { playCeramicTap } from '../utils/soundEngine';

const WATCHING_EYES = [
  { id: 'e1', top: '8%', left: '10%', size: 68, rot: -12, iris: '#38BDF8', floatDur: '4.4s', blinkDur: '5.2s', watchDur: '3.6s', delay: '0s', opacity: 0.78 },
  { id: 'e2', top: '12%', left: '78%', size: 78, rot: 14, iris: '#C084FC', floatDur: '5.1s', blinkDur: '6.1s', watchDur: '4.2s', delay: '0.4s', opacity: 0.82 },
  { id: 'e3', top: '24%', left: '22%', size: 46, rot: 8, iris: '#E879F9', floatDur: '3.9s', blinkDur: '4.7s', watchDur: '3.2s', delay: '0.9s', opacity: 0.62, hideMobile: true },
  { id: 'e4', top: '21%', left: '64%', size: 52, rot: -10, iris: '#4DE1B0', floatDur: '4.8s', blinkDur: '5.8s', watchDur: '4.0s', delay: '1.2s', opacity: 0.68, hideMobile: true },
  { id: 'e5', top: '6%', left: '46%', size: 58, rot: 3, iris: '#7DD3FC', floatDur: '5.4s', blinkDur: '6.4s', watchDur: '3.9s', delay: '0.2s', opacity: 0.72 },
  { id: 'e6', top: '42%', left: '6%', size: 72, rot: -18, iris: '#A855F7', floatDur: '4.7s', blinkDur: '5.5s', watchDur: '4.4s', delay: '0.7s', opacity: 0.75 },
  { id: 'e7', top: '46%', left: '86%', size: 66, rot: 16, iris: '#38BDF8', floatDur: '4.2s', blinkDur: '4.9s', watchDur: '3.5s', delay: '1.5s', opacity: 0.74 },
  { id: 'e8', top: '68%', left: '12%', size: 62, rot: 11, iris: '#E879F9', floatDur: '5.2s', blinkDur: '6.0s', watchDur: '3.8s', delay: '0.3s', opacity: 0.7 },
  { id: 'e9', top: '72%', left: '80%', size: 74, rot: -14, iris: '#60A5FA', floatDur: '4.5s', blinkDur: '5.1s', watchDur: '4.1s', delay: '1.1s', opacity: 0.78 },
  { id: 'e10', top: '85%', left: '26%', size: 48, rot: -6, iris: '#C084FC', floatDur: '4.0s', blinkDur: '4.6s', watchDur: '3.3s', delay: '0.6s', opacity: 0.64 },
  { id: 'e11', top: '84%', left: '66%', size: 54, rot: 9, iris: '#4DE1B0', floatDur: '5.0s', blinkDur: '5.9s', watchDur: '4.3s', delay: '1.4s', opacity: 0.66 },
  { id: 'e12', top: '31%', left: '88%', size: 42, rot: -8, iris: '#F472B6', floatDur: '3.8s', blinkDur: '4.8s', watchDur: '3.1s', delay: '0.8s', opacity: 0.58, hideMobile: true },
  { id: 'e13', top: '58%', left: '20%', size: 40, rot: 15, iris: '#7DD3FC', floatDur: '4.6s', blinkDur: '5.3s', watchDur: '3.7s', delay: '1.7s', opacity: 0.56, hideMobile: true },
  { id: 'e14', top: '89%', left: '48%', size: 56, rot: 0, iris: '#A855F7', floatDur: '4.9s', blinkDur: '5.7s', watchDur: '3.9s', delay: '0.5s', opacity: 0.7 }
];

function MysticalEyeSvg({ eye }) {
  return (
    <div
      className={`astral-eye-float absolute pointer-events-none select-none ${
        eye.hideMobile ? 'hidden sm:block' : 'block'
      }`}
      style={{
        top: eye.top,
        left: eye.left,
        width: eye.size,
        height: Math.round(eye.size * 0.58),
        transform: `rotate(${eye.rot}deg)`,
        '--eye-float-dur': eye.floatDur,
        '--eye-delay': eye.delay,
        '--eye-dx': `${eye.rot > 0 ? 5 : -5}px`,
        '--eye-dy': '-8px'
      }}
    >
      <div
        className="astral-eye-blink w-full h-full"
        style={{
          '--eye-blink-dur': eye.blinkDur,
          '--eye-delay': eye.delay,
          '--eye-opacity': eye.opacity
        }}
      >
        <svg viewBox="0 0 100 58" className="w-full h-full overflow-visible">
          {/* รัศมีเรืองรอบเปลือกตา */}
          <path
            d="M4 29 Q50 -8 96 29 Q50 66 4 29 Z"
            fill="rgba(16, 10, 38, 0.85)"
            stroke={eye.iris}
            strokeWidth="2.4"
            strokeOpacity="0.88"
          />
          <path
            d="M12 29 Q50 1 88 29 Q50 57 12 29 Z"
            fill="rgba(226, 240, 255, 0.12)"
            stroke="#FFFFFF"
            strokeWidth="1"
            strokeOpacity="0.55"
          />
          {/* ม่านตาและลูกตากลอกจับจ้อง */}
          <g
            className="astral-pupil-track"
            style={{
              '--eye-watch-dur': eye.watchDur,
              '--eye-delay': eye.delay
            }}
          >
            <circle cx="50" cy="29" r="14" fill={eye.iris} fillOpacity="0.42" />
            <circle cx="50" cy="29" r="10.5" fill={eye.iris} stroke="#FFFFFF" strokeWidth="1.2" />
            <ellipse cx="50" cy="29" rx="3.4" ry="8.5" fill="#0B061A" />
            <circle cx="46" cy="25" r="2.4" fill="#FFFFFF" fillOpacity="0.92" />
          </g>
        </svg>
      </div>
    </div>
  );
}

function PeekedBerryCard({ card, index }) {
  if (!card) return null;
  const suit = SUIT_META[card.suit] || SUIT_META.hearts;
  const isWild = isGoldenWildCard(card);
  const needRank = getNeededRankLabel(card.rank);

  return (
    <motion.div
      initial={{ opacity: 0, rotateY: 95, scale: 0.78, y: 18 }}
      animate={{ opacity: 1, rotateY: 0, scale: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: 260,
        damping: 20,
        delay: 0.1 + index * 0.14
      }}
      className="relative w-[104px] h-[152px] sm:w-[122px] sm:h-[178px] rounded-[20px] p-2.5 flex flex-col justify-between shadow-2xl border-2 select-none"
      style={{
        background: suit.cardBg,
        borderColor: isWild ? '#FFE45E' : suit.borderColor,
        boxShadow: `0 0 28px ${suit.sparkColor}85, 0 14px 30px rgba(8, 4, 24, 0.55)`
      }}
    >
      <div
        className="absolute inset-1.5 rounded-[14px] border pointer-events-none opacity-65"
        style={{ borderColor: suit.borderColor }}
      />

      <div className="relative z-10 flex items-center justify-between leading-none">
        <span className="text-lg sm:text-xl font-black" style={{ color: suit.color }}>
          {isWild ? '★' : card.rank}
        </span>
        <BerryIcon suit={card.suit} size={20} />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center my-auto gap-1.5">
        <div
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border border-white shadow-inner"
          style={{ background: suit.softBg }}
        >
          <BerryIcon suit={card.suit} size={34} />
        </div>
        <span
          className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white/90 shadow-sm"
          style={{ color: suit.darkColor }}
        >
          {isWild ? '✨ Wild จับได้ทุกใบ' : `คู่กับ ${needRank}`}
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-between leading-none">
        <span className="text-[10px] font-bold opacity-80" style={{ color: suit.darkColor }}>
          {suit.shortName}
        </span>
        <span className="text-xs font-black" style={{ color: suit.color }}>
          {isWild ? 'WILD' : card.rank}
        </span>
      </div>
    </motion.div>
  );
}

export default function AstralPeekOverlay({
  peekSession,
  busy = false,
  onSelectTarget,
  onClose
}) {
  const [msLeft, setMsLeft] = useState(5000);

  useEffect(() => {
    if (!peekSession || peekSession.stage !== 'peeking' || !peekSession.expiresAt) {
      return undefined;
    }

    const tick = () => {
      const rem = Math.max(0, peekSession.expiresAt - Date.now());
      setMsLeft(rem);
      if (rem <= 0) {
        onClose?.();
      }
    };
    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [peekSession, onClose]);

  const secLeft = Math.max(0, Math.ceil(msLeft / 1000));
  const pctLeft = Math.max(0, Math.min(100, (msLeft / 5000) * 100));

  return (
    <AnimatePresence>
      {peekSession && (
        <motion.div
          key={peekSession.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.32 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 overflow-hidden"
        >
          {/* พื้นหลังมิติพิศวงเฟดมืดลง + ลำแสงหมุน + ดวงตาจับจ้องเต็มไปหมด */}
          <div className="astral-realm-bg absolute inset-0" />
          <div className="astral-beam-sweep absolute -inset-[25%] pointer-events-none" />

          {/* วงแหวนออร่ากลางมิติ */}
          <div
            aria-hidden="true"
            className="astral-aura-pulse absolute w-[320px] h-[320px] sm:w-[480px] sm:h-[480px] rounded-full border border-[#7DD3FC]/25 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(124, 58, 237, 0.28) 0%, rgba(56, 189, 248, 0.12) 48%, transparent 72%)'
            }}
          />

          {/* ดวงตาคริสตัลจับจ้องเต็มฉาก */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
            {WATCHING_EYES.map((eye) => (
              <MysticalEyeSvg key={eye.id} eye={eye} />
            ))}
          </div>

          {/* กล่องกลางควบคุมเนตรคริสตัล */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 10 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            className="relative z-10 w-full max-w-[440px]"
          >
            <div
              className="p-[2px] rounded-[28px] shadow-[0_0_55px_rgba(125,211,252,0.34)]"
              style={{
                background: 'linear-gradient(135deg, #38BDF8 0%, #A855F7 50%, #E879F9 100%)'
              }}
            >
              <div className="rounded-[26px] bg-[#140E29]/92 backdrop-blur-xl px-4 py-4 sm:px-6 sm:py-5 text-white space-y-4">
                {/* หัวข้อ */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#38BDF8] to-[#7C3AED] flex items-center justify-center shadow-lg border border-white/30 shrink-0">
                      <RuneIcon type="astral_peek" size={26} className="animate-pulse drop-shadow-sm" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-sm sm:text-base font-extrabold tracking-tight flex items-center gap-1.5">
                        <span>เนตรคริสตัลส่องมือ</span>
                        <Sparkles className="w-4 h-4 text-[#7DD3FC]" />
                      </h3>
                      <p className="text-[11px] text-[#C4B5FD] font-semibold">
                        มิติลับเฉพาะคุณ — ไม่มีใครรู้ว่าใครถูกแอบส่อง
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playCeramicTap();
                      onClose?.();
                    }}
                    title="ปิดมิติ"
                    className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* โหมดที่ 1: เลือกเพื่อนที่จะแอบส่อง */}
                {peekSession.stage === 'choosing_target' ? (
                  <div className="space-y-3">
                    <p className="text-xs sm:text-sm font-bold text-[#E0F2FE] text-center">
                      แตะเลือกเพื่อน 1 คน เพื่อเปิดดูไพ่สุ่ม 2 ใบในมือ นาน 5 วินาที
                    </p>

                    <div className="grid grid-cols-1 gap-2">
                      {(peekSession.targets || []).map((t) => (
                        <button
                          key={t.playerId}
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            playCeramicTap();
                            onSelectTarget?.(t.seatIndex);
                          }}
                          className="w-full rounded-2xl bg-white/10 hover:bg-white/18 border border-[#7DD3FC]/35 hover:border-[#7DD3FC] px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AvatarBadge
                              avatar={t.avatar}
                              avatarImage={t.avatarImage}
                              theme={t.theme}
                              className="w-10 h-10 rounded-xl text-xl shrink-0"
                            />
                            <div className="text-left min-w-0">
                              <p className="text-sm font-extrabold text-white truncate">
                                {t.name}
                              </p>
                              <p className="text-[11px] font-semibold text-[#BAE6FD]">
                                ถือไพ่อยู่ {t.cardCount} ใบ
                              </p>
                            </div>
                          </div>

                          <span className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#38BDF8] to-[#8B5CF6] text-xs font-extrabold text-white shadow-md inline-flex items-center gap-1 shrink-0">
                            <Eye className="w-3.5 h-3.5" />
                            <span>ส่องมือ</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* โหมดที่ 2: เปิดเผยไพ่สุ่ม 2 ใบ นาน 5 วินาที */
                  <div className="space-y-3.5 text-center">
                    <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/10 border border-white/15 px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <AvatarBadge
                          avatar={peekSession.targetAvatar}
                          avatarImage={peekSession.targetAvatarImage}
                          theme={peekSession.targetTheme}
                          className="w-8 h-8 rounded-xl text-base shrink-0"
                        />
                        <span className="text-xs sm:text-sm font-extrabold text-[#E0F2FE] truncate">
                          ไพ่ในมือ {peekSession.targetName}
                        </span>
                      </div>

                      <span className="px-2.5 py-0.5 rounded-full bg-[#38BDF8]/25 border border-[#7DD3FC]/40 text-[#E0F2FE] text-xs font-black inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                        {secLeft}s
                      </span>
                    </div>

                    {/* ไพ่สุ่ม 2 ใบที่ส่องเห็น */}
                    <div className="flex items-center justify-center gap-4 py-1.5">
                      {(peekSession.cards || []).map((c, i) => (
                        <PeekedBerryCard key={c.id || i} card={c} index={i} />
                      ))}
                    </div>

                    {/* หลอดเวลานับถอยหลัง 5 วินาที */}
                    <div className="h-2 rounded-full bg-white/15 overflow-hidden border border-white/20">
                      <div
                        className="h-full rounded-full transition-all duration-100"
                        style={{
                          width: `${pctLeft}%`,
                          background: 'linear-gradient(90deg, #38BDF8, #A855F7, #E879F9)'
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playCeramicTap();
                        onClose?.();
                      }}
                      className="w-full py-2.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/25 text-xs sm:text-sm font-extrabold text-[#E0F2FE] transition-colors"
                    >
                      จำได้แล้ว • กลับสู่โต๊ะเล่นต่อทันที
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}