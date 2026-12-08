import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, ShieldOff, Crown, Sparkles, ArrowLeftRight } from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';
import { buildGradientCss } from '../utils/theme';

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
      className="w-11 h-14 rounded-xl border-2 shadow-sm flex flex-col items-center justify-center gap-0.5 leading-none shrink-0"
      style={{
        background: suit.cardBg,
        borderColor: suit.borderColor,
        color: suit.color
      }}
    >
      <span className="text-sm font-black">{card.rank}</span>
      <BerryIcon suit={card.suit} size={18} />
    </div>
  );
}

export default function MagicDuelModal({
  duel,
  myPlayerId,
  myDuelChoice,
  privateSwapInfo,
  busy,
  onRespondOffer,
  onSubmitChoice
}) {
  if (!duel) return null;

  const isChallenger = myPlayerId === duel.challenger?.playerId;
  const isDefender = myPlayerId === duel.defender?.playerId;
  const isParticipant = isChallenger || isDefender;

  const cTheme = buildGradientCss(duel.challenger?.theme);
  const dTheme = buildGradientCss(duel.defender?.theme);
  const cWidthPct = Math.max(8, Math.min(92, 50 + (duel.beamBalance || 0) * 0.42));

  const iHaveChosen = Boolean(duel.hasChosen?.[myPlayerId] || myDuelChoice);

  return (
    <AnimatePresence>
      <motion.div
        key={duel.id}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="fixed left-1/2 -translate-x-1/2 z-50 w-[calc(100vw-20px)] max-w-[520px] bottom-[max(12px,env(safe-area-inset-bottom))]"
      >
        <div className="rounded-[28px] bg-[#FFFDF9]/92 backdrop-blur-xl border-2 border-white shadow-2xl overflow-hidden">
          {/* แถบหัวดวลพลังเวท */}
          <div
            className="px-4 py-3 text-white flex items-center justify-between"
            style={{
              background: `linear-gradient(110deg, ${duel.challenger?.theme?.start || '#D98A4E'} 0%, #8A6BC1 50%, ${duel.defender?.theme?.start || '#3B9AB2'} 100%)`
            }}
          >
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 fill-current animate-pulse" />
              <span className="text-xs sm:text-sm font-extrabold tracking-tight">
                {duel.phase === 'offer'
                  ? `ไพ่หน้า ${duel.triggerRank} ชนกัน! เกิดจังหวะดวลพลังเวท`
                  : duel.phase === 'finished'
                    ? `💥 จบศึกดวลพลังเวท — ${duel.winnerName} ชนะ!`
                    : `⚡ ดวลลำแสงเวทมนตร์ • ยกที่ ${duel.round} (ชนะ 2 ใน 3)`}
              </span>
            </div>

            <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
              สุ่มสลับไพ่ 1 ใบ
            </span>
          </div>

          <div className="p-4 space-y-3.5">
            {/* ===============================================================
                PHASE 1: OFFER (เลือกเปิดศึกดวล หรือ ปฏิเสธหลีกเลี่ยงการปะทะทันที)
               =============================================================== */}
            {duel.phase === 'offer' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-center gap-3 bg-[#F7F1E8] rounded-2xl p-3 border border-[#EFE7DB]">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-10 h-10 rounded-xl border-2 border-white shadow-sm flex items-center justify-center text-xl"
                      style={{ background: cTheme }}
                    >
                      {duel.challenger.avatar}
                    </div>
                    <MiniBerryCard card={duel.newCard} />
                  </div>

                  <div className="flex flex-col items-center px-1">
                    <Zap className="w-5 h-5 text-[#8A6BC1] animate-bounce" />
                    <span className="text-[10px] font-extrabold text-[#7D6C5E]">ทับกัน!</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <MiniBerryCard card={duel.prevCard} />
                    <div
                      className="w-10 h-10 rounded-xl border-2 border-white shadow-sm flex items-center justify-center text-xl"
                      style={{ background: dTheme }}
                    >
                      {duel.defender.avatar}
                    </div>
                  </div>
                </div>

                {isChallenger ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-center text-[#5B4D42]">
                      คุณวางหน้า <span className="text-[#8A6BC1] font-extrabold">{duel.triggerRank}</span> ทับไพ่ของ{' '}
                      <span className="text-[#3B312B]">{duel.defender.name}</span> — ต้องการดวลเป่ายิ้งฉุบ 2/3 เพื่อสุ่มสลับไพ่หรือไม่?
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRespondOffer(false)}
                        className="py-3 px-3 rounded-2xl text-xs sm:text-sm font-extrabold bg-[#F7F1E8] hover:bg-[#EFE7DB] text-[#5B4D42] border border-[#DFD2BE] flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
                      >
                        <ShieldOff className="w-4 h-4 text-[#5A9A6E]" />
                        <span>ปฏิเสธการดวล</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRespondOffer(true)}
                        className="py-3 px-3 rounded-2xl text-xs sm:text-sm font-extrabold text-white shadow-lg flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg, #8A6BC1, #D98A4E)' }}
                      >
                        <Zap className="w-4 h-4 fill-current" />
                        <span>เปิดศึกดวลเวท!</span>
                      </button>
                    </div>
                  </div>
                ) : isDefender ? (
                  <div className="space-y-2 text-center">
                    <p className="text-xs font-bold text-[#5B4D42]">
                      {duel.challenger.name} วางไพ่หน้า {duel.triggerRank} ทับคุณ! กำลังรอตัดสินใจเปิดศึกดวลพลังเวท...
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRespondOffer(false)}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#F7F1E8] hover:bg-[#EFE7DB] text-[#5B4D42] border border-[#DFD2BE] inline-flex items-center gap-1.5"
                    >
                      <ShieldOff className="w-3.5 h-3.5 text-[#5A9A6E]" />
                      <span>หลีกเลี่ยงการปะทะ</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs font-bold text-center text-[#7D6C5E] py-1">
                    กำลังรอ {duel.challenger.name} ตัดสินใจว่าจะดวลพลังเวทกับ {duel.defender.name} หรือปฏิเสธ...
                  </p>
                )}
              </div>
            )}

            {/* ===============================================================
                PHASE 2 & 3: CHOOSING / ROUND_REVEAL (หลอดดันลำแสง + เป่ายิ้งฉุบ 2/3)
               =============================================================== */}
            {(duel.phase === 'choosing' || duel.phase === 'round_reveal') && (
              <div className="space-y-3.5">
                {/* แถบคะแนน 2/3 + หลอดดันลำแสงเวทมนตร์ */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-8 h-8 rounded-xl border-2 border-white shadow-sm flex items-center justify-center text-base"
                        style={{ background: cTheme }}
                      >
                        {duel.challenger.avatar}
                      </div>
                      <div>
                        <p className="text-[#3B312B] leading-tight">{duel.challenger.name}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          {[0, 1].map((pip) => (
                            <span
                              key={pip}
                              className={`w-2.5 h-2.5 rounded-full border ${
                                duel.scores.challenger > pip
                                  ? 'bg-[#D49A2A] border-[#D49A2A] shadow-sm'
                                  : 'bg-[#F7F1E8] border-[#DFD2BE]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full bg-[#EDE6FA] text-[#6D4EA8] text-[11px] font-black">
                      {duel.scores.challenger} : {duel.scores.defender}
                    </span>

                    <div className="flex items-center gap-2 text-right">
                      <div>
                        <p className="text-[#3B312B] leading-tight">{duel.defender.name}</p>
                        <div className="flex items-center justify-end gap-1 mt-0.5">
                          {[0, 1].map((pip) => (
                            <span
                              key={pip}
                              className={`w-2.5 h-2.5 rounded-full border ${
                                duel.scores.defender > pip
                                  ? 'bg-[#D49A2A] border-[#D49A2A] shadow-sm'
                                  : 'bg-[#F7F1E8] border-[#DFD2BE]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <div
                        className="w-8 h-8 rounded-xl border-2 border-white shadow-sm flex items-center justify-center text-base"
                        style={{ background: dTheme }}
                      >
                        {duel.defender.avatar}
                      </div>
                    </div>
                  </div>

                  {/* หลอดดันลำแสง (Beam Struggle Meter) */}
                  <div className="relative h-4 rounded-full bg-[#EFE7DB] overflow-hidden border border-white shadow-inner">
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
                    {/* จุดแสงปะทะกลางหลอด */}
                    <motion.div
                      animate={{ left: `${cWidthPct}%` }}
                      transition={{ type: 'spring', stiffness: 180, damping: 18 }}
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white shadow-lg border-2 border-[#FEF5D6] flex items-center justify-center"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#D49A2A] animate-ping" />
                    </motion.div>
                  </div>
                </div>

                {/* แสดงผลเปิดเป่ายิ้งฉุบของยกนี้ */}
                {duel.phase === 'round_reveal' && duel.lastReveal ? (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-3 flex items-center justify-around"
                  >
                    <div className="text-center">
                      <div className="text-3xl">
                        {RPS_MAP[duel.lastReveal.challengerChoice]?.emoji}
                      </div>
                      <p className="text-[11px] font-bold text-[#5B4D42] mt-0.5">
                        {RPS_MAP[duel.lastReveal.challengerChoice]?.label}
                      </p>
                    </div>

                    <div className="text-center px-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                          duel.lastReveal.outcome === 'draw'
                            ? 'bg-[#FEF5D6] text-[#B07A16]'
                            : 'bg-[#EDE6FA] text-[#6D4EA8]'
                        }`}
                      >
                        {duel.lastReveal.outcome === 'draw'
                          ? 'พลังเสมอกัน!'
                          : duel.lastReveal.outcome === 'challenger'
                            ? `${duel.challenger.name} ดันชนะ!`
                            : `${duel.defender.name} ดันชนะ!`}
                      </span>
                    </div>

                    <div className="text-center">
                      <div className="text-3xl">
                        {RPS_MAP[duel.lastReveal.defenderChoice]?.emoji}
                      </div>
                      <p className="text-[11px] font-bold text-[#5B4D42] mt-0.5">
                        {RPS_MAP[duel.lastReveal.defenderChoice]?.label}
                      </p>
                    </div>
                  </motion.div>
                ) : isParticipant ? (
                  iHaveChosen ? (
                    <div className="rounded-2xl bg-[#EDE6FA]/70 border border-[#8A6BC1]/30 px-4 py-3 text-center">
                      <p className="text-xs sm:text-sm font-extrabold text-[#6D4EA8] flex items-center justify-center gap-2">
                        <Sparkles className="w-4 h-4 animate-spin" />
                        <span>
                          คุณร่ายพลัง [{RPS_MAP[myDuelChoice]?.emoji}{' '}
                          {RPS_MAP[myDuelChoice]?.label}] แล้ว! รอคู่อริยิงลำแสงสวนกลับ...
                        </span>
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {RPS_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={busy}
                          onClick={() => onSubmitChoice(opt.id)}
                          className="rounded-2xl bg-[#F7F1E8] hover:bg-[#FDECD8] border-2 border-[#EFE7DB] hover:border-[#D98A4E] py-3 px-2 flex flex-col items-center gap-1 transition-all active:scale-95 disabled:opacity-50 shadow-sm"
                        >
                          <span className="text-2xl sm:text-3xl leading-none">{opt.emoji}</span>
                          <span className="text-xs sm:text-sm font-extrabold text-[#3B312B]">
                            {opt.label}
                          </span>
                          <span className="text-[10px] font-semibold text-[#7D6C5E]">
                            {opt.beat}
                          </span>
                        </button>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="rounded-2xl bg-[#F7F1E8] px-4 py-2.5 text-center text-xs font-bold text-[#7D6C5E]">
                    กำลังรับชมการดันลำแสงเวทมนตร์ระหว่าง {duel.challenger.name} กับ {duel.defender.name}...
                  </div>
                )}
              </div>
            )}

            {/* ===============================================================
                PHASE 4: FINISHED (ระเบิดพลัง + แสดงผลสุ่มสลับไพ่)
               =============================================================== */}
            {duel.phase === 'finished' && (
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="space-y-3 text-center"
              >
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FEF5D6] text-[#A67212] text-xs sm:text-sm font-extrabold">
                  <Crown className="w-4 h-4" />
                  <span>
                    {duel.winnerName} ชนะดวลพลังเวท ({duel.scores.challenger}-{duel.scores.defender})!
                  </span>
                </div>

                {privateSwapInfo ? (
                  <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-3 flex items-center justify-center gap-4">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-[10px] font-bold text-[#2A9D8F]">ไพ่ที่ดึงมาเข้ามือ</span>
                      <MiniBerryCard card={privateSwapInfo.receivedCard} />
                    </div>

                    <ArrowLeftRight className="w-5 h-5 text-[#8A6BC1] animate-pulse" />

                    <div className="flex flex-col items-center gap-1">
                      <span className="text-[10px] font-bold text-[#C95B49]">ไพ่ที่สลับไปให้คู่อริ</span>
                      <MiniBerryCard card={privateSwapInfo.givenCard} />
                    </div>
                  </div>
                ) : (
                  <p className="text-xs font-bold text-[#5B4D42]">
                    💥 พลังพุ่งระเบิดใส่ {duel.loserName}! ทั้งคู่สุ่มสลับไพ่กันคนละ 1 ใบเรียบร้อย
                  </p>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}