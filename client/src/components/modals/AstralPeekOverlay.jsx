import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Sparkles, Clock, X } from 'lucide-react';
import AvatarBadge from '../utils/AvatarBadge';
import BerryIcon from '../utils/BerryIcon';
import BlackCatIcon from '../utils/BlackCatIcon';
import RuneIcon from '../utils/RuneIcon';
import { SUIT_META, isGoldenWildCard, isBlackCatCard } from '../utils/cardHelpers';
import { playCeramicTap } from '../utils/soundEngine';
import { anchorDeadline } from '../utils/serverClock';

function PeekedBerryCard({ card, index, compact = false }) {
  if (!card) return null;
  const isCat = isBlackCatCard(card);
  const suit = SUIT_META[card.suit] || SUIT_META.hearts;
  const isWild = isGoldenWildCard(card);

  if (isCat) {
    return (
      <motion.div
        initial={{ opacity: 0, rotateY: 85, scale: 0.8, y: 12 }}
        animate={{ opacity: 1, rotateY: 0, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 22, delay: 0.06 + index * 0.08 }}
        className={`relative rounded-[14px] p-1.5 flex flex-col justify-between shadow-xl border-2 border-[#F59E0B] select-none shrink-0 ${
          compact ? 'w-[70px] h-[100px] sm:w-[82px] sm:h-[116px]' : 'w-[86px] h-[122px] sm:w-[98px] sm:h-[138px]'
        }`}
        style={{ background: 'linear-gradient(160deg, #24163D 0%, #110A1E 54%, #2E1448 100%)' }}
      >
        <div className="flex items-center justify-between leading-none">
          <span className="text-[10px] font-black text-[#FDE047]">CAT</span>
          <span className="text-[10px]">🐾</span>
        </div>
        <div className="my-auto flex flex-col items-center">
          <BlackCatIcon size={compact ? 32 : 40} className="drop-shadow-[0_0_8px_rgba(253,224,71,0.6)]" />
          <span className="text-[8px] font-black text-[#FEF08A] mt-0.5 whitespace-nowrap">แมวดำตามติด</span>
        </div>
        <div className="flex justify-end leading-none">
          <span className="text-[9px] font-black text-[#FDE047]">CURSE</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, rotateY: 85, scale: 0.8, y: 12 }}
      animate={{ opacity: 1, rotateY: 0, scale: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: 280,
        damping: 22,
        delay: 0.06 + index * 0.08
      }}
      className={`relative rounded-[14px] sm:rounded-[16px] p-1.5 sm:p-2 flex flex-col justify-between shadow-xl border-2 select-none shrink-0 ${
        compact ? 'w-[70px] h-[100px] sm:w-[84px] sm:h-[118px]' : 'w-[86px] h-[122px] sm:w-[100px] sm:h-[140px]'
      }`}
      style={{
        background: suit.cardBg,
        borderColor: isWild ? '#FFE45E' : suit.borderColor,
        boxShadow: `0 0 20px ${suit.sparkColor}66, 0 8px 18px rgba(8, 4, 24, 0.36)`
      }}
    >
      <div
        className="absolute inset-1 rounded-[10px] sm:rounded-[12px] border pointer-events-none opacity-65"
        style={{ borderColor: suit.borderColor }}
      />

      <div className="relative z-10 flex items-center justify-between leading-none">
        <span
          className={`font-black tracking-tighter ${compact ? 'text-sm sm:text-base' : 'text-base sm:text-xl'}`}
          style={{ color: suit.color }}
        >
          {isWild ? '★' : card.rank}
        </span>
        <BerryIcon suit={card.suit} size={compact ? 13 : 16} />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center my-auto">
        <BerryIcon suit={card.suit} size={compact ? 34 : 46} className="drop-shadow-md" />
        <span
          className="mt-0.5 px-1 py-0.5 rounded-full bg-white/80 text-[7.5px] sm:text-[9px] font-extrabold leading-none whitespace-nowrap"
          style={{ color: suit.darkColor }}
        >
          {isWild ? 'เบอร์รี่ทองคำ' : suit.name}
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-end leading-none">
        <span className={`font-black tracking-tighter ${compact ? 'text-[11px]' : 'text-xs sm:text-sm'}`} style={{ color: suit.color }}>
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
  const isOwl = peekSession?.mode === 'news_owl';
  const totalMs = isOwl ? 6000 : 5000;
  const [msLeft, setMsLeft] = useState(totalMs);

  const peekId = peekSession?.id;
  const peekStage = peekSession?.stage;
  const peekRemainingMs = peekSession?.remainingMs;

  useEffect(() => {
    if (peekStage !== 'peeking') {
      return undefined;
    }

    // ตรึงเวลาที่เหลือจาก Server แล้วนับตามนาฬิกาเครื่องเรา (ไม่เอา expiresAt ของ Server มาลบกับ Date.now() ตรงๆ)
    const localDeadline =
      anchorDeadline(typeof peekRemainingMs === 'number' ? peekRemainingMs : totalMs) ?? Date.now() + totalMs;

    const tick = () => {
      const rem = Math.max(0, localDeadline - Date.now());
      setMsLeft(rem);
      if (rem <= 0) {
        onClose?.();
      }
    };
    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peekId, peekStage, peekRemainingMs, totalMs, onClose]);

  const secLeft = Math.max(0, Math.ceil(msLeft / 1000));
  const pctLeft = Math.max(0, Math.min(100, (msLeft / totalMs) * 100));
  const cards = peekSession?.cards || [];
  const isMultiCompact = cards.length > 3;

  return (
    <div className="fixed inset-x-0 bottom-[132px] sm:bottom-[158px] z-[58] px-3 flex justify-center pointer-events-none">
      <AnimatePresence mode="wait">
        {peekSession && peekSession.stage === 'choosing_target' && (
          <motion.div
            key={`peek-choose-${peekSession.id}`}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className={`pointer-events-auto w-full max-w-[440px] rounded-[24px] liquid-glass-dark px-3.5 py-2.5 text-white ${
              isOwl ? 'border-[#FDE047]/65' : 'border-[#7DD3FC]/55'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shadow border border-white/45 shrink-0 ${
                    isOwl
                      ? 'bg-gradient-to-br from-[#F59E0B] to-[#1D4ED8]'
                      : 'bg-gradient-to-br from-[#38BDF8] to-[#7C3AED]'
                  }`}
                >
                  <RuneIcon type={isOwl ? 'news_owl' : 'astral_peek'} size={22} className="animate-pulse" />
                </div>
                <div className="text-left min-w-0">
                  <div className={`flex items-center gap-1 text-xs sm:text-sm font-extrabold ${isOwl ? 'text-[#FEF08A]' : 'text-[#E0F2FE]'}`}>
                    <span>{isOwl ? 'นกฮูกบอกข่าว (ส่องหมดมือ!)' : 'เนตรคริสตัลส่องมือ'}</span>
                    <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isOwl ? 'text-[#FDE047]' : 'text-[#7DD3FC]'}`} />
                  </div>
                  <p className="text-[10.5px] text-white/85 font-semibold truncate">
                    {isOwl
                      ? 'แตะเลือกเพื่อนเพื่อให้นกฮูกโฉบเผยการ์ดครบทุกใบในมือ'
                      : 'แตะไอคอน ส่องมือ บนหัวเพื่อนบนโต๊ะ หรือกดเลือกด้านล่าง'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  onClose?.();
                }}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white/85 shrink-0 cursor-pointer"
                title="ปิด"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {(peekSession.targets || []).length > 0 && (
              <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
                {peekSession.targets.map((t) => (
                  <button
                    key={t.playerId}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      playCeramicTap();
                      onSelectTarget?.(t.seatIndex);
                    }}
                    className={`px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 border text-[11px] font-bold inline-flex items-center gap-1.5 transition-transform active:scale-95 disabled:opacity-50 cursor-pointer ${
                      isOwl
                        ? 'border-[#FDE047]/60 text-[#FEF08A]'
                        : 'border-[#7DD3FC]/50 text-[#E0F2FE]'
                    }`}
                  >
                    {isOwl ? (
                      <RuneIcon type="news_owl" size={14} />
                    ) : (
                      <Eye className="w-3 h-3 text-[#7DD3FC]" />
                    )}
                    <span className="max-w-[96px] truncate">{t.name}</span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {peekSession && peekSession.stage === 'peeking' && (
          <motion.div
            key={`peek-reveal-${peekSession.id}`}
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className={`pointer-events-auto w-full rounded-[24px] liquid-glass-dark px-3.5 py-3 text-white space-y-2.5 ${
              isMultiCompact ? 'max-w-[540px]' : 'max-w-[380px]'
            } ${isOwl ? 'border-[#FDE047]/70' : 'border-[#7DD3FC]/60'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <AvatarBadge
                  avatar={peekSession.targetAvatar}
                  avatarImage={peekSession.targetAvatarImage}
                  theme={peekSession.targetTheme}
                  className="w-7 h-7 rounded-xl text-sm shrink-0"
                />
                <div className="text-left min-w-0">
                  <p className={`text-xs font-extrabold truncate ${isOwl ? 'text-[#FEF08A]' : 'text-[#E0F2FE]'}`}>
                    {isOwl
                      ? `🦉 นกฮูกเผยครบ ${cards.length} ใบในมือ ${peekSession.targetName}`
                      : `การ์ดในมือ ${peekSession.targetName}`}
                  </p>
                  <p className={`text-[9.5px] font-semibold ${isOwl ? 'text-[#FDE68A]/90' : 'text-[#BAE6FD]/85'}`}>
                    {isOwl ? 'นกฮูกบอกข่าว (เห็นครบทุกใบเฉพาะคุณ)' : 'เนตรคริสตัล (เห็นเฉพาะคุณ)'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`px-2 py-0.5 rounded-full border text-[11px] font-black inline-flex items-center gap-1 ${
                    isOwl
                      ? 'bg-[#F59E0B]/25 border-[#FDE047]/60 text-[#FEF08A]'
                      : 'bg-[#38BDF8]/25 border-[#7DD3FC]/50 text-[#E0F2FE]'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  {secLeft}s
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playCeramicTap();
                    onClose?.();
                  }}
                  className="p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white/85 cursor-pointer"
                  aria-label="ปิดหน้าต่างส่องการ์ด"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className={`flex items-center justify-center flex-wrap py-0.5 ${isMultiCompact ? 'gap-2 sm:gap-2.5' : 'gap-3.5'}`}>
              {cards.map((c, i) => (
                <PeekedBerryCard key={c.id || i} card={c} index={i} compact={isMultiCompact} />
              ))}
            </div>

            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-100"
                style={{
                  width: `${pctLeft}%`,
                  background: isOwl
                    ? 'linear-gradient(90deg, #F59E0B, #FEF08A, #38BDF8)'
                    : 'linear-gradient(90deg, #38BDF8, #A855F7, #E879F9)'
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
