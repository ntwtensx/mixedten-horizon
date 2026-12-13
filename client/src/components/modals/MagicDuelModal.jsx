import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, ShieldCheck, Crown, Sparkles, ArrowLeftRight, Clock } from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import BlackCatIcon from '../utils/BlackCatIcon';
import AvatarBadge from '../utils/AvatarBadge';
import { SUIT_META, isBlackCatCard } from '../utils/cardHelpers';
import { buildGradientCss } from '../utils/theme';
import { playDuelChoiceLock, playCeramicTap } from '../utils/soundEngine';
import { useLocalDeadline } from '../utils/serverClock';

const RPS_OPTIONS = [
  { id: 'rock', label: 'ค้อน', emoji: '✊', beat: 'ชนะกรรไกร' },
  { id: 'scissors', label: 'กรรไกร', emoji: '✌️', beat: 'ชนะกระดาษ' },
  { id: 'paper', label: 'กระดาษ', emoji: '✋', beat: 'ชนะค้อน' }
];

const RPS_MAP = {
  rock: { label: 'ค้อน', emoji: '✊' },
  scissors: { label: 'กรรไกร', emoji: '✌️' },
  paper: { label: 'กระดาษ', emoji: '✋' }
};

function MiniBerryCard({ card }) {
  if (!card) return null;
  const suit = SUIT_META[card.suit] || SUIT_META.hearts;
  return (
    <div
      className="w-10 h-[52px] sm:w-11 sm:h-14 rounded-xl border-2 shadow-sm flex flex-col items-center justify-center gap-0.5 leading-none shrink-0 py-1"
      style={{
        background: suit.cardBg,
        borderColor: suit.borderColor,
        color: suit.color
      }}
    >
      <span className="text-xs sm:text-sm font-black">{isBlackCatCard(card) ? 'CAT' : card.rank === 'WILD' ? '★' : card.rank}</span>
      {isBlackCatCard(card) ? <BlackCatIcon size={20} /> : <BerryIcon suit={card.suit} size={17} />}
    </div>
  );
}

function MagicDuelModal({
  duel,
  myPlayerId,
  myCards = [],
  myDuelChoice,
  privateSwapInfo,
  busy,
  onSubmitChoice,
  onPickSwapCard
}) {
  const [secondsLeft, setSecondsLeft] = useState(null);

  // ตรึง remainingMs จาก Server กับนาฬิกาเครื่องเรา (กัน Clock Skew)
  const duelLocalDeadline = useLocalDeadline(duel?.remainingMs, duel?.id);

  useEffect(() => {
    if (!duel?.deadlineAt || duelLocalDeadline === null) {
      setSecondsLeft(null);
      return undefined;
    }
    const update = () => {
      const rem = Math.max(0, Math.ceil((duelLocalDeadline - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    update();
    const t = setInterval(update, 250);
    return () => clearInterval(t);
  }, [duel?.deadlineAt, duelLocalDeadline]);

  const isChallenger = Boolean(duel && myPlayerId === duel.challenger?.playerId);
  const isDefender = Boolean(duel && myPlayerId === duel.defender?.playerId);
  const isParticipant = isChallenger || isDefender;
  const isSwapWinner = Boolean(duel && duel.phase === 'picking_swap' && myPlayerId === duel.winnerId);

  const cTheme = buildGradientCss(duel?.challenger?.theme);
  const dTheme = buildGradientCss(duel?.defender?.theme);
  const cWidthPct = Math.max(8, Math.min(92, 50 + (duel?.beamBalance || 0) * 0.42));

  const iHaveChosen = Boolean(duel?.hasChosen?.[myPlayerId] || myDuelChoice);

  return (
    <div
      className="fixed inset-x-0 z-[80] px-2.5 sm:px-4 flex justify-center pointer-events-none"
      style={{ bottom: 'max(10px, env(safe-area-inset-bottom, 0px))' }}
    >
      <AnimatePresence>
        {duel && (
          <motion.div
            key={duel.id}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="pointer-events-auto w-full max-w-[540px]"
          >
            <div className="rounded-[24px] sm:rounded-[28px] bg-[#FFFDF9]/98 sm:bg-[#FFFDF9]/94 sm:backdrop-blur-md border-2 border-white shadow-2xl overflow-hidden">
              {/* แถบหัวดวลพลังเวท */}
              <div
                className="px-3.5 py-2.5 sm:px-4 sm:py-3 text-white flex items-center justify-between gap-2"
                style={{
                  background: `linear-gradient(110deg, ${duel.challenger?.theme?.start || '#D98A4E'} 0%, #8A6BC1 50%, ${duel.defender?.theme?.start || '#3B9AB2'} 100%)`
                }}
              >
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current animate-pulse shrink-0" />
                  <span className="text-[11px] sm:text-sm font-extrabold tracking-tight truncate">
                    {duel.phase === 'charging'
                      ? `หน้า ${duel.triggerRank} ชนกัน! กำลังชาร์จพลังที่ปลายคทา...`
                      : duel.phase === 'picking_swap'
                        ? `💥 ${duel.winnerName} ชนะดวล! เลือกการ์ดสลับกับคู่อริ`
                        : duel.phase === 'finished'
                          ? duel.challengerFailed
                            ? `🛡️ ${duel.defender.name} กันเวทสำเร็จ! ไม่มีการสลับการ์ด`
                            : '🔄 สลับการ์ดเสร็จสิ้น!'
                          : `⚡ ดวลลำแสงหน้า ${duel.triggerRank}${duel.round > 1 ? ` • ยก ${duel.round}` : ""} • ตัดสิน 1 Hit`}
                  </span>
                </div>

                {secondsLeft !== null ? (
                  <span className="px-2 py-0.5 rounded-full bg-white/25 text-[10px] sm:text-[11px] font-black inline-flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" />
                    {secondsLeft}s
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold shrink-0">
                    ชนะเลือกสลับการ์ด
                  </span>
                )}
              </div>

              <div className="p-3 sm:p-4 space-y-2.5 sm:space-y-3.5">
                {/* PHASE 0: CHARGING */}
                {duel.phase === 'charging' && (
                  <div className="space-y-2.5 py-0.5 text-center">
                    <div className="flex items-center justify-center gap-2.5 sm:gap-3 bg-[#F7F1E8] rounded-2xl p-2 sm:p-2.5 border border-[#EFE7DB]">
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <AvatarBadge
                          avatar={duel.challenger.avatar}
                          avatarImage={duel.challenger.avatarImage}
                          theme={duel.challenger.theme}
                          className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl text-base sm:text-lg"
                        />
                        <MiniBerryCard card={duel.newCard} />
                      </div>

                      <div className="flex flex-col items-center px-1">
                        <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#8A6BC1] animate-spin" />
                        <span className="text-[10px] font-black text-[#6D4EA8] mt-0.5">ชาร์จพลัง!</span>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <MiniBerryCard card={duel.prevCard} />
                        <AvatarBadge
                          avatar={duel.defender.avatar}
                          avatarImage={duel.defender.avatarImage}
                          theme={duel.defender.theme}
                          className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl text-base sm:text-lg"
                        />
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-[#EFE7DB] overflow-hidden border border-white shadow-inner">
                      <motion.div
                        initial={{ width: '4%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: 1.3, ease: 'easeIn' }}
                        className="h-full rounded-full"
                        style={{
                          background: `linear-gradient(90deg, ${duel.challenger?.theme?.start || '#D98A4E'}, #FFFFFF, ${duel.defender?.theme?.start || '#3B9AB2'})`
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* PHASE 1 & 2: CHOOSING / ROUND_REVEAL */}
                {(duel.phase === 'choosing' || duel.phase === 'round_reveal') && (
                  <div className="space-y-2.5 sm:space-y-3.5">
                    <div className="space-y-1.5 sm:space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-extrabold">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <AvatarBadge
                            avatar={duel.challenger.avatar}
                            avatarImage={duel.challenger.avatarImage}
                            theme={duel.challenger.theme}
                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl text-sm sm:text-base"
                          />
                          <div className="min-w-0">
                            <p className="text-[#3B312B] leading-tight truncate">
                              {duel.challenger.name}
                              <span className="ml-1 text-[9px] sm:text-[10px] font-bold text-[#8A6BC1]">(ผู้ท้า)</span>
                            </p>
                            <div className="flex items-center gap-1 mt-0.5">
                              {[0].map((pip) => (
                                <span
                                  key={pip}
                                  className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border ${
                                    duel.scores.challenger > pip
                                      ? 'bg-[#D49A2A] border-[#D49A2A] shadow-sm'
                                      : 'bg-[#F7F1E8] border-[#DFD2BE]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        <span className="px-2 py-0.5 rounded-full bg-[#EDE6FA] text-[#6D4EA8] text-[11px] font-black shrink-0">
                          {duel.scores.challenger} : {duel.scores.defender}
                        </span>

                        <div className="flex items-center gap-1.5 sm:gap-2 text-right min-w-0">
                          <div className="min-w-0">
                            <p className="text-[#3B312B] leading-tight truncate">{duel.defender.name}</p>
                            <div className="flex items-center justify-end gap-1 mt-0.5">
                              {[0].map((pip) => (
                                <span
                                  key={pip}
                                  className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border ${
                                    duel.scores.defender > pip
                                      ? 'bg-[#D49A2A] border-[#D49A2A] shadow-sm'
                                      : 'bg-[#F7F1E8] border-[#DFD2BE]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          <AvatarBadge
                            avatar={duel.defender.avatar}
                            avatarImage={duel.defender.avatarImage}
                            theme={duel.defender.theme}
                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl text-sm sm:text-base"
                          />
                        </div>
                      </div>

                      {/* หลอดดันลำแสง */}
                      <div className="relative h-3.5 sm:h-4 rounded-full bg-[#EFE7DB] overflow-hidden border border-white shadow-inner">
                        <motion.div
                          animate={{ width: `${cWidthPct}%` }}
                          transition={{ type: 'spring', stiffness: 180, damping: 18 }}
                          className="absolute left-0 top-0 bottom-0"
                          style={{ background: cTheme }}
                        />
                        <motion.div
                          animate={{ width: `${100 - cWidthPct}%` }}
                          transition={{ type: 'spring', stiffness: 180, damping: 18 }}
                          className="absolute right-0 top-0 bottom-0"
                          style={{ background: dTheme }}
                        />
                        <motion.div
                          animate={{ left: `${cWidthPct}%` }}
                          transition={{ type: 'spring', stiffness: 180, damping: 18 }}
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white shadow-lg border-2 border-[#FEF5D6] flex items-center justify-center"
                        >
                          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#D49A2A] animate-ping" />
                        </motion.div>
                      </div>
                    </div>

                    {duel.phase === 'round_reveal' && duel.lastReveal ? (
                      <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-2.5 sm:p-3 flex items-center justify-around"
                      >
                        <div className="text-center">
                          <div className="text-2xl sm:text-3xl">
                            {RPS_MAP[duel.lastReveal.challengerChoice]?.emoji}
                          </div>
                          <p className="text-[10px] sm:text-[11px] font-bold text-[#5B4D42] mt-0.5">
                            {RPS_MAP[duel.lastReveal.challengerChoice]?.label}
                          </p>
                        </div>

                        <div className="text-center px-2">
                          <span
                            className={`px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-extrabold ${
                              duel.lastReveal.outcome === 'draw'
                                ? 'bg-[#FEF5D6] text-[#B07A16]'
                                : 'bg-[#EDE6FA] text-[#6D4EA8]'
                            }`}
                          >
                            {duel.lastReveal.outcome === 'draw'
                              ? 'พลังเสมอกัน!'
                              : duel.lastReveal.outcome === 'challenger'
                                ? `${duel.challenger.name} ดันชนะ!`
                                : `${duel.defender.name} กันได้!`}
                          </span>
                        </div>

                        <div className="text-center">
                          <div className="text-2xl sm:text-3xl">
                            {RPS_MAP[duel.lastReveal.defenderChoice]?.emoji}
                          </div>
                          <p className="text-[10px] sm:text-[11px] font-bold text-[#5B4D42] mt-0.5">
                            {RPS_MAP[duel.lastReveal.defenderChoice]?.label}
                          </p>
                        </div>
                      </motion.div>
                    ) : isParticipant ? (
                      iHaveChosen ? (
                        <div className="rounded-2xl bg-[#EDE6FA]/70 border border-[#8A6BC1]/30 px-3 py-2.5 text-center">
                          <p className="text-xs sm:text-sm font-extrabold text-[#6D4EA8] flex items-center justify-center gap-2">
                            <Sparkles className="w-4 h-4 animate-spin shrink-0" />
                            <span>
                              ร่าย [{RPS_MAP[myDuelChoice]?.emoji} {RPS_MAP[myDuelChoice]?.label}] แล้ว! รอคู่อริยิงสวน...
                            </span>
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                          {RPS_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                playDuelChoiceLock();
                                onSubmitChoice(opt.id);
                              }}
                              className="rounded-2xl bg-[#F7F1E8] hover:bg-[#FDECD8] border-2 border-[#EFE7DB] hover:border-[#D98A4E] py-2 sm:py-3 px-1.5 sm:px-2 flex flex-col items-center gap-0.5 sm:gap-1 transition-all active:scale-95 disabled:opacity-50 shadow-sm"
                            >
                              <span className="text-2xl sm:text-3xl leading-none">{opt.emoji}</span>
                              <span className="text-xs sm:text-sm font-extrabold text-[#3B312B]">
                                {opt.label}
                              </span>
                              <span className="text-[9px] sm:text-[10px] font-semibold text-[#7D6C5E]">
                                {opt.beat}
                              </span>
                            </button>
                          ))}
                        </div>
                      )
                    ) : (
                      <div className="rounded-2xl bg-[#F7F1E8] px-3 py-2 text-center text-xs font-bold text-[#7D6C5E]">
                        กำลังรับชมการดันลำแสงระหว่าง {duel.challenger.name} กับ {duel.defender.name}...
                      </div>
                    )}
                  </div>
                )}

                {/* PHASE 3: PICKING_SWAP (กริด 5 คอลัมน์ไม่ตกบรรทัดบนมือถือ) */}
                {duel.phase === 'picking_swap' && (
                  <div className="space-y-2.5 text-center">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF5D6] text-[#A67212] text-xs font-extrabold">
                      <Crown className="w-3.5 h-3.5" />
                      <span>{duel.winnerName} ชนะดวลพลังเวท!</span>
                    </div>

                    {isSwapWinner ? (
                      <div className="space-y-2">
                        <p className="text-xs sm:text-sm font-extrabold text-[#3B312B]">
                          แตะเลือกการ์ด <span className="text-[#D98A4E]">1 ใบในมือคุณ</span> ส่งไปสลับกับ {duel.loserName}
                        </p>
                        <div className="grid grid-cols-5 gap-1.5 sm:flex sm:items-center sm:justify-center sm:gap-2 py-0.5">
                          {myCards.map((card) => {
                            const suit = SUIT_META[card.suit] || SUIT_META.hearts;
                            return (
                              <button
                                key={card.id}
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  playCeramicTap();
                                  onPickSwapCard(card.id);
                                }}
                                className="w-full h-[78px] sm:w-[68px] sm:h-[98px] rounded-xl sm:rounded-2xl border-2 p-1 sm:p-1.5 flex flex-col items-center justify-between shadow-md hover:-translate-y-1.5 hover:ring-2 hover:ring-[#D98A4E] transition-all active:scale-95 disabled:opacity-50"
                                style={{
                                  background: suit.cardBg,
                                  borderColor: suit.borderColor,
                                  color: suit.color
                                }}
                              >
                                <span className="text-xs sm:text-base font-black leading-none self-start">
                                  {isBlackCatCard(card) ? 'CAT' : card.rank === 'WILD' ? '★' : card.rank}
                                </span>
                                {isBlackCatCard(card) ? (
                                  <BlackCatIcon size={24} className="sm:w-7 sm:h-7" />
                                ) : (
                                  <BerryIcon suit={card.suit} size={20} className="sm:w-7 sm:h-7" />
                                )}
                                <span className="text-[8px] sm:text-[9px] font-bold opacity-80">ส่งสลับ</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] px-3 py-2.5 text-xs font-bold text-[#5B4D42] flex items-center justify-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#D98A4E] animate-spin shrink-0" />
                        <span>
                          กำลังรอ {duel.winnerName} เลือกการ์ด 1 ใบสลับกับ {duel.loserName}...
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* PHASE 4: FINISHED */}
                {duel.phase === 'finished' && (
                  <motion.div
                    initial={{ scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-2.5 text-center"
                  >
                    {duel.challengerFailed ? (
                      <div className="rounded-2xl bg-[#E0F3E5] border border-[#5A9A6E]/35 p-3 space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#2F6F44]">
                          <ShieldCheck className="w-4 h-4" />
                          <span>{duel.defender.name} ป้องกันพลังเวทได้สำเร็จ!</span>
                        </div>
                        <p className="text-[11px] sm:text-xs font-semibold text-[#4B6B55]">
                          ผู้เปิดศึกดวลแพ้ จึงไม่เกิดการสลับการ์ด — การ์ดลงกองทิ้งตามปกติและส่งตาให้คนถัดไป
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FEF5D6] text-[#A67212] text-xs sm:text-sm font-extrabold">
                          <Crown className="w-4 h-4" />
                          <span>{duel.winnerName} สลับการ์ดกับ {duel.loserName} สำเร็จ!</span>
                        </div>

                        {privateSwapInfo ? (
                          <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-2.5 flex items-center justify-center gap-4">
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] font-bold text-[#2A9D8F]">การ์ดใหม่ที่ได้รับ</span>
                              <MiniBerryCard card={privateSwapInfo.receivedCard} />
                            </div>

                            <ArrowLeftRight className="w-5 h-5 text-[#8A6BC1] animate-pulse" />

                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] font-bold text-[#C95B49]">การ์ดที่สลับออกไป</span>
                              <MiniBerryCard card={privateSwapInfo.givenCard} />
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs font-bold text-[#5B4D42]">
                            🔄 {duel.winnerName} เลือกสลับการ์ดในมือกับ {duel.loserName} เรียบร้อยแล้ว
                          </p>
                        )}
                      </>
                    )}
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default React.memo(MagicDuelModal);
