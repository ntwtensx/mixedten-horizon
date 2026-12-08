import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Layers, CheckCircle2, Clock, Hand } from 'lucide-react';
import Css3DPrism from './Css3DPrism';
import BerryIcon from '../utils/BerryIcon';
import { buildGradientCss } from '../utils/theme';
import { SUIT_META } from '../utils/cardHelpers';

const RELATIVE_SEAT_SLOTS = [
  { key: 'bottom-center', left: '78.2%', top: '78.2%' },
  { key: 'left-center', left: '21.8%', top: '78.2%' },
  { key: 'top-center', left: '21.8%', top: '21.8%' },
  { key: 'right-center', left: '78.2%', top: '21.8%' }
];

export default function TableStage3D({
  snapshot,
  myPlayerId,
  privateHand,
  discardHint,
  onDrawDeck,
  onTakeDiscard,
  onInspectSeat
}) {
  const handlePointerMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    document.documentElement.style.setProperty('--parallax-x', `${(-nx * 2).toFixed(2)}deg`);
    document.documentElement.style.setProperty('--parallax-y', `${(-ny * 2).toFixed(2)}deg`);
  };

  const handlePointerLeave = () => {
    document.documentElement.style.setProperty('--parallax-x', '0deg');
    document.documentElement.style.setProperty('--parallax-y', '0deg');
  };

  const deckCount = snapshot?.deckCount ?? 52;
  const deckPrismHeight = Math.max(10, Math.round((deckCount / 52) * 34));
  const discardCount = snapshot?.discardCount ?? 0;
  const discardPrismHeight = Math.max(10, Math.min(24, 10 + Math.round(discardCount * 0.7)));
  const discardTop = snapshot?.discardTop || null;
  const discardSuit = discardTop ? SUIT_META[discardTop.suit] || SUIT_META.hearts : null;

  const seats = snapshot?.seats || [];
  const status = snapshot?.status || 'waiting';
  const countdownSec = snapshot?.countdownSec;

  const canDrawDeck = Boolean(privateHand?.canDrawDeck);
  const canTakeDiscard = Boolean(privateHand?.canTakeDiscard);

  const mySeatIndex = useMemo(() => {
    if (!myPlayerId) return 0;
    const found = seats.find((s) => s.occupied && s.playerId === myPlayerId);
    return found ? found.seatIndex : 0;
  }, [seats, myPlayerId]);

  const orderedSeats = useMemo(() => {
    const base =
      seats.length === 4
        ? seats
        : [0, 1, 2, 3].map((idx) => ({
            seatIndex: idx,
            occupied: false,
            online: false,
            ready: false,
            name: `ที่นั่งว่าง #${idx + 1}`,
            avatar: '🪑',
            cardCount: 0,
            theme: { start: '#D98A4E', end: '#D49A2A', angle: 135 }
          }));

    return [0, 1, 2, 3].map((relIdx) => {
      const actualIdx = (mySeatIndex + relIdx) % 4;
      return {
        relIdx,
        slot: RELATIVE_SEAT_SLOTS[relIdx],
        seat: base[actualIdx]
      };
    });
  }, [seats, mySeatIndex]);

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`stage-viewport relative z-10 w-full h-full flex items-center justify-center overflow-hidden touch-manipulation ${
        status === 'playing' ? 'stage-playing-layout' : ''
      }`}
    >
      <div className="stage-board-3d relative w-[490px] h-[490px] sm:w-[510px] sm:h-[510px] md:w-[560px] md:h-[560px] shrink-0">
        <div className="board-ambient-shadow-round absolute -inset-8 pointer-events-none" />

        <div className="ceramic-slab-round relative w-full h-full preserve-3d">
          <div
            className="absolute inset-6 rounded-full border border-[#EFE7DB] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 38% 34%, rgba(255, 253, 249, 0.94), rgba(247, 241, 232, 0.96) 66%, rgba(238, 229, 216, 0.92))',
              boxShadow: 'inset 0 6px 22px rgba(91, 77, 66, 0.08)'
            }}
          />

          <div
            className={`absolute inset-[24%] rounded-full border border-dashed pointer-events-none transition-colors duration-500 ${
              status === 'playing'
                ? 'border-[#2A9D8F]/60'
                : status === 'starting'
                  ? 'border-[#D98A4E]/80'
                  : 'border-[#DFD2BE]/80'
            }`}
          />

          {status === 'starting' && countdownSec && (
            <div
              className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d z-20"
              style={{ transform: 'translate(-50%, -50%) translateZ(92px)' }}
            >
              <div className="billboard-upright flex flex-col items-center">
                <div className="w-20 h-20 rounded-full bg-[#FFFDF9]/95 border-4 border-[#D98A4E] shadow-2xl flex flex-col items-center justify-center animate-bounce">
                  <span className="text-[10px] font-bold text-[#7D6C5E] leading-none">แจกไพ่ใน</span>
                  <span className="text-3xl font-extrabold text-[#D98A4E] leading-none mt-0.5">
                    {countdownSec}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* จุดจั่วที่ 1: กองจั่วกลาง 3D Prism */}
          <div
            className="absolute preserve-3d"
            style={{
              left: '40%',
              top: '60%',
              transform: 'translate(-50%, -50%) translateZ(10px)'
            }}
          >
            {canDrawDeck && (
              <div
                className="absolute -inset-3 rounded-2xl pointer-events-none animate-pulse"
                style={{
                  background: 'radial-gradient(circle, rgba(217,138,78,0.55) 0%, transparent 72%)',
                  transform: 'translateZ(2px)'
                }}
              />
            )}

            <Css3DPrism
              width={78}
              length={106}
              height={deckPrismHeight}
              topBackground={
                canDrawDeck
                  ? 'linear-gradient(145deg, #E28D4A 0%, #D49A2A 100%)'
                  : 'linear-gradient(145deg, #D98A4E 0%, #C68B3A 100%)'
              }
              sideColor="#E6D7C3"
              borderRadius={14}
              onClick={onDrawDeck}
              title={canDrawDeck ? 'กดเพื่อจั่วไพ่ 1 ใบจากกองกลาง' : 'กองจั่วกลาง'}
              className={canDrawDeck ? 'ring-4 ring-[#FDECD8] rounded-[14px]' : ''}
            >
              {/* Anchor สำหรับยิงลำแสงระเบิดออกจากหน้ากองจั่วพอดี */}
              <div
                data-vfx-anchor="deck"
                className="w-[62px] h-[88px] rounded-[10px] border border-white/65 bg-white/15 flex flex-col items-center justify-center text-white"
              >
                <Layers className="w-5 h-5 mb-1 drop-shadow-sm" />
                <span className="text-[10px] font-bold tracking-wider">กองจั่ว</span>
                <span className="text-xl font-extrabold leading-none mt-0.5">{deckCount}</span>
              </div>
            </Css3DPrism>

            <div
              className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d"
              style={{ transform: `translate(-50%, -50%) translateZ(${deckPrismHeight + 38}px)` }}
            >
              <div
                className={`billboard-upright px-3 py-1 rounded-full border border-white shadow-md whitespace-nowrap text-[11px] font-bold flex items-center gap-1 ${
                  canDrawDeck
                    ? 'bg-[#D98A4E] text-white animate-bounce'
                    : 'bg-[#FFFDF9]/95 text-[#5B4D42]'
                }`}
              >
                {canDrawDeck ? (
                  <>
                    <Hand className="w-3 h-3" />
                    <span>แตะจั่วกองกลาง</span>
                  </>
                ) : (
                  <span>กองจั่ว • {deckCount} ใบ</span>
                )}
              </div>
            </div>
          </div>

          {/* จุดจั่วที่ 2: แท่นไพ่ทิ้งล่าสุด 3D Prism */}
          <div
            className="absolute preserve-3d"
            style={{
              left: '60%',
              top: '40%',
              transform: 'translate(-50%, -50%) translateZ(10px)'
            }}
          >
            {canTakeDiscard && (
              <div
                className="absolute -inset-3 rounded-2xl pointer-events-none animate-pulse"
                style={{
                  background: discardHint?.canKnockWithIt
                    ? 'radial-gradient(circle, rgba(212,154,42,0.65) 0%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(42,157,143,0.55) 0%, transparent 72%)',
                  transform: 'translateZ(2px)'
                }}
              />
            )}

            <Css3DPrism
              width={78}
              length={106}
              height={discardPrismHeight}
              topBackground={
                discardSuit
                  ? discardSuit.cardBg
                  : 'linear-gradient(155deg, #FFFDF9 0%, #F7F1E8 100%)'
              }
              sideColor={discardSuit ? discardSuit.shadowRim : '#D7C8B4'}
              borderRadius={14}
              onClick={onTakeDiscard}
              title={canTakeDiscard ? 'กดเพื่อเก็บไพ่ใบล่าสุดขึ้นมือ' : 'กองไพ่ทิ้งล่าสุด'}
              className={
                canTakeDiscard
                  ? discardHint?.canKnockWithIt
                    ? 'ring-4 ring-[#D49A2A] rounded-[14px]'
                    : 'ring-4 ring-[#2A9D8F] rounded-[14px]'
                  : ''
              }
            >
              {/* Anchor สำหรับรับอนุภาคที่ลอยมารวมตัวเป็นไพ่ทิ้ง */}
              <div data-vfx-anchor="discard" className="relative w-full h-full">
                <AnimatePresence mode="wait">
                  {discardTop && discardSuit ? (
                    <motion.div
                      key={`${discardTop.id}-${discardCount}`}
                      initial={{ opacity: 0, scale: 0.68, filter: 'brightness(2.1) blur(3px)' }}
                      animate={{ opacity: 1, scale: 1, filter: 'brightness(1) blur(0px)' }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.36, delay: 0.42, ease: 'easeOut' }}
                      className="relative w-full h-full p-2 flex flex-col justify-between select-none rounded-[14px] border-2"
                      style={{ borderColor: discardSuit.borderColor }}
                    >
                      <div className="flex items-center justify-between leading-none">
                        <span className="font-black text-base" style={{ color: discardSuit.color }}>
                          {discardTop.rank}
                        </span>
                        <BerryIcon suit={discardTop.suit} size={15} />
                      </div>

                      <div className="flex flex-col items-center justify-center my-auto">
                        <BerryIcon suit={discardTop.suit} size={32} className="drop-shadow-sm" />
                      </div>

                      <div className="flex items-center justify-between leading-none">
                        <span
                          className="text-[9px] font-bold opacity-85"
                          style={{ color: discardSuit.darkColor }}
                        >
                          {discardSuit.shortName}
                        </span>
                        <span className="font-black text-xs" style={{ color: discardSuit.color }}>
                          {discardTop.rank}
                        </span>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="empty-discard"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="w-full h-full flex items-center justify-center"
                    >
                      <div className="w-[62px] h-[88px] rounded-[10px] border-2 border-dashed border-[#DFD2BE] flex flex-col items-center justify-center text-[#8C7A6B]">
                        <Sparkles className="w-4 h-4 mb-1 text-[#2A9D8F]" />
                        <span className="text-[10px] font-semibold">รอไพ่ทิ้ง</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Css3DPrism>

            <div
              className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d"
              style={{ transform: `translate(-50%, -50%) translateZ(${discardPrismHeight + 38}px)` }}
            >
              <div
                className={`billboard-upright px-3 py-1 rounded-full border border-white shadow-md whitespace-nowrap text-[11px] font-bold flex items-center gap-1.5 ${
                  canTakeDiscard
                    ? discardHint?.canKnockWithIt
                      ? 'bg-[#D49A2A] text-white animate-bounce'
                      : 'text-white animate-bounce'
                    : 'bg-[#FFFDF9]/95 text-[#5B4D42]'
                }`}
                style={
                  canTakeDiscard && !discardHint?.canKnockWithIt && discardSuit
                    ? { background: discardSuit.buttonBg }
                    : undefined
                }
              >
                {discardTop && (
                  <span className="w-4 h-4 rounded-full bg-white/95 flex items-center justify-center">
                    <BerryIcon suit={discardTop.suit} size={13} />
                  </span>
                )}
                {canTakeDiscard ? (
                  discardHint?.canKnockWithIt ? (
                    <span>✨ เก็บใบนี้แล้วน็อก!</span>
                  ) : (
                    <span>แตะเก็บ {discardTop?.rank}</span>
                  )
                ) : (
                  <span>
                    ไพ่ทิ้งล่าสุด{discardCount > 0 ? ` (${discardCount})` : ''}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 4 ที่นั่งรอบโต๊ะกลม */}
          {orderedSeats.map(({ relIdx, slot, seat }) => {
            const isMe = Boolean(myPlayerId && seat.occupied && seat.playerId === myPlayerId);
            const isActiveTurn = status === 'playing' && snapshot?.activeSeatIndex === seat.seatIndex;
            const gradient = buildGradientCss(seat.theme);

            return (
              <div
                key={seat.seatIndex}
                data-seat-index={seat.seatIndex}
                onClick={() => onInspectSeat?.(seat, isMe)}
                className="absolute preserve-3d cursor-pointer group"
                style={{
                  left: slot.left,
                  top: slot.top,
                  transform: 'translate(-50%, -50%) translateZ(8px)'
                }}
              >
                {(isMe || isActiveTurn || (seat.occupied && seat.ready && status !== 'playing')) && (
                  <div
                    className={`absolute -inset-2.5 rounded-full blur-md pointer-events-none transition-opacity duration-300 ${
                      isActiveTurn ? 'opacity-75 animate-pulse' : 'opacity-45'
                    }`}
                    style={{
                      background: isActiveTurn
                        ? 'linear-gradient(135deg, #2A9D8F, #5A9A6E)'
                        : gradient
                    }}
                  />
                )}

                <div
                  className={`ceramic-seat-disc relative flex items-center justify-center preserve-3d transition-transform duration-200 group-hover:scale-105 ${
                    isMe ? 'w-[86px] h-[86px]' : 'w-[74px] h-[74px]'
                  } ${
                    isActiveTurn
                      ? 'ring-4 ring-[#2A9D8F]'
                      : seat.occupied && seat.ready && status !== 'playing'
                        ? 'ring-2 ring-[#5A9A6E]'
                        : ''
                  }`}
                >
                  <div
                    className={`${
                      isMe ? 'w-12 h-12' : 'w-10 h-10'
                    } rounded-full border-2 border-white/95 shadow-md transition-all duration-500`}
                    style={{
                      background: seat.occupied ? gradient : '#F7F1E8',
                      transform: 'translateZ(10px)'
                    }}
                  />
                </div>

                <div
                  className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d"
                  style={{ transform: `translate(-50%, -50%) translateZ(${isMe ? 58 : 50}px)` }}
                >
                  <div className="billboard-upright flex flex-col items-center">
                    <div
                      className={`relative rounded-2xl border-2 border-white shadow-lg flex items-center justify-center transition-all duration-500 ${
                        isMe ? 'w-12 h-12 text-2xl' : 'w-11 h-11 text-xl'
                      }`}
                      style={{
                        background: seat.occupied ? gradient : '#FFFDF9'
                      }}
                    >
                      <span>{seat.avatar}</span>
                      {seat.occupied && (
                        <span
                          className={`absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${
                            seat.online ? 'bg-[#5A9A6E]' : 'bg-[#D49A2A]'
                          }`}
                        />
                      )}
                    </div>

                    <div
                      className={`mt-1 px-2.5 py-0.5 rounded-full border shadow-sm whitespace-nowrap text-xs font-semibold flex items-center gap-1 ${
                        isMe
                          ? 'bg-[#3B312B] text-[#FFFDF9] border-[#FFFDF9]/80'
                          : 'bg-[#FFFDF9]/95 text-[#3B312B] border-white'
                      }`}
                    >
                      {isMe && <span className="text-[#FDECD8]">★ คุณ:</span>}
                      <span>{seat.name}</span>
                    </div>

                    {seat.occupied && status !== 'playing' && (
                      <div
                        className={`mt-1 px-2 py-0.5 rounded-full border border-white shadow-sm whitespace-nowrap text-[11px] font-bold flex items-center gap-1 ${
                          seat.ready
                            ? 'bg-[#DCF5F0] text-[#2A9D8F]'
                            : 'bg-[#F7F1E8]/95 text-[#7D6C5E]'
                        }`}
                      >
                        {seat.ready ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>พร้อมแล้ว</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" />
                            <span>รอกดพร้อม</span>
                          </>
                        )}
                      </div>
                    )}

                    {seat.occupied && status === 'playing' && (
                      <div
                        className={`mt-1 px-2 py-0.5 rounded-full border border-white shadow-sm whitespace-nowrap text-[11px] font-bold flex items-center gap-1 ${
                          isActiveTurn
                            ? 'bg-[#2A9D8F] text-white'
                            : 'bg-[#FEF5D6] text-[#B07A16]'
                        }`}
                      >
                        <span>🃏 {seat.cardCount} ใบ</span>
                        {isActiveTurn && <span>• ถึงตา!</span>}
                      </div>
                    )}

                    {relIdx === 0 && !seat.occupied && (
                      <span className="mt-0.5 text-[11px] font-medium text-[#7D6C5E] bg-[#FFFDF9]/85 px-2 py-0.5 rounded-full">
                        จุดประจำของคุณ
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}