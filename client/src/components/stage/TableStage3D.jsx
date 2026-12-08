import React, { useMemo } from 'react';
import { Sparkles, Layers, CheckCircle2, Clock } from 'lucide-react';
import Css3DPrism from './Css3DPrism';
import { buildGradientCss } from '../utils/theme';

const RELATIVE_SEAT_SLOTS = [
  { key: 'bottom-center', left: '78.2%', top: '78.2%' },
  { key: 'left-center', left: '21.8%', top: '78.2%' },
  { key: 'top-center', left: '21.8%', top: '21.8%' },
  { key: 'right-center', left: '78.2%', top: '21.8%' }
];

export default function TableStage3D({
  snapshot,
  myPlayerId,
  onInspectDeck,
  onInspectDiscard,
  onInspectSeat
}) {
  const handleMouseMove = (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    document.documentElement.style.setProperty('--parallax-x', `${(-nx * 2).toFixed(2)}deg`);
    document.documentElement.style.setProperty('--parallax-y', `${(-ny * 2).toFixed(2)}deg`);
  };

  const handleMouseLeave = () => {
    document.documentElement.style.setProperty('--parallax-x', '0deg');
    document.documentElement.style.setProperty('--parallax-y', '0deg');
  };

  const deckCount = snapshot?.deckCount ?? 52;
  const deckPrismHeight = Math.max(10, Math.round((deckCount / 52) * 34));
  const seats = snapshot?.seats || [];
  const status = snapshot?.status || 'waiting';
  const countdownSec = snapshot?.countdownSec;

  // หมุนโต๊ะให้ที่นั่งของผู้เล่นปัจจุบันอยู่กลางล่างหน้าจอเสมอ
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
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="stage-viewport relative z-10 w-full h-full flex items-center justify-center overflow-hidden"
    >
      <div className="stage-board-3d relative w-[430px] h-[430px] sm:w-[510px] sm:h-[510px] md:w-[560px] md:h-[560px]">
        {/* เงาเบลอทรงกลมใต้โต๊ะระดับ translateZ(-48px) */}
        <div className="board-ambient-shadow-round absolute -inset-8 pointer-events-none" />

        {/* แผ่นโต๊ะเซรามิกทรงกลม */}
        <div className="ceramic-slab-round relative w-full h-full preserve-3d">
          <div
            className="absolute inset-6 rounded-full border border-[#EFE7DB] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 38% 34%, rgba(255, 253, 249, 0.94), rgba(247, 241, 232, 0.96) 66%, rgba(238, 229, 216, 0.92))',
              boxShadow: 'inset 0 6px 22px rgba(91, 77, 66, 0.08)'
            }}
          />

          {/* วงแหวนประตกแต่งกลางโต๊ะ (เปลี่ยนสีเขียวมิ้นต์เมื่อกำลังเล่น) */}
          <div
            className={`absolute inset-[24%] rounded-full border border-dashed pointer-events-none transition-colors duration-500 ${
              status === 'playing'
                ? 'border-[#2A9D8F]/60'
                : status === 'starting'
                  ? 'border-[#D98A4E]/80'
                  : 'border-[#DFD2BE]/80'
            }`}
          />

          {/* ป้ายนับถอยหลัง 3-2-1 ลอยเหนือกลางโต๊ะแบบ Upright Billboarding */}
          {status === 'starting' && countdownSec && (
            <div
              className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d z-20"
              style={{ transform: 'translate(-50%, -50%) translateZ(92px)' }}
            >
              <div className="billboard-upright flex flex-col items-center">
                <div className="w-20 h-20 rounded-full bg-[#FFFDF9]/95 border-4 border-[#D98A4E] shadow-2xl flex flex-col items-center justify-center animate-bounce">
                  <span className="text-[10px] font-bold text-[#7D6C5E] leading-none">เริ่มใน</span>
                  <span className="text-3xl font-extrabold text-[#D98A4E] leading-none mt-0.5">
                    {countdownSec}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* กองจั่ว 3D Prism */}
          <div
            className="absolute preserve-3d"
            style={{
              left: '40.5%',
              top: '59.5%',
              transform: 'translate(-50%, -50%) translateZ(10px)'
            }}
          >
            <Css3DPrism
              width={74}
              length={102}
              height={deckPrismHeight}
              topBackground="linear-gradient(145deg, #D98A4E 0%, #D49A2A 100%)"
              sideColor="#E6D7C3"
              borderRadius={14}
              onClick={onInspectDeck}
              title="กองจั่วกลาง"
            >
              <div className="w-[58px] h-[84px] rounded-[10px] border border-white/60 bg-white/15 flex flex-col items-center justify-center text-white">
                <Layers className="w-5 h-5 mb-1 drop-shadow-sm" />
                <span className="text-[10px] font-bold tracking-wider">กองจั่ว</span>
                <span className="text-lg font-extrabold leading-none mt-0.5">{deckCount}</span>
              </div>
            </Css3DPrism>

            <div
              className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d"
              style={{ transform: `translate(-50%, -50%) translateZ(${deckPrismHeight + 34}px)` }}
            >
              <div className="billboard-upright px-2.5 py-0.5 rounded-full bg-[#FFFDF9]/95 border border-white shadow-sm whitespace-nowrap text-[11px] font-semibold text-[#5B4D42]">
                กองจั่ว • {deckCount} ใบ
              </div>
            </div>
          </div>

          {/* แท่นไพ่ทิ้งล่าสุด 3D Prism */}
          <div
            className="absolute preserve-3d"
            style={{
              left: '59.5%',
              top: '40.5%',
              transform: 'translate(-50%, -50%) translateZ(10px)'
            }}
          >
            <Css3DPrism
              width={74}
              length={102}
              height={12}
              topBackground="linear-gradient(145deg, #FFFDF9 0%, #F7F1E8 100%)"
              sideColor="#D7C8B4"
              borderRadius={14}
              onClick={onInspectDiscard}
              title="กองไพ่ทิ้งล่าสุด"
            >
              {snapshot?.discardTop ? (
                <div className="flex flex-col items-center justify-center text-[#3B312B]">
                  <span className="text-2xl font-extrabold">{snapshot.discardTop.rank}</span>
                  <span className="text-[10px] text-[#7D6C5E]">ใบล่าสุด</span>
                </div>
              ) : (
                <div className="w-[58px] h-[84px] rounded-[10px] border-2 border-dashed border-[#DFD2BE] flex flex-col items-center justify-center text-[#8C7A6B]">
                  <Sparkles className="w-4 h-4 mb-1 text-[#2A9D8F]" />
                  <span className="text-[10px] font-semibold">ไพ่ทิ้ง</span>
                </div>
              )}
            </Css3DPrism>

            <div
              className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d"
              style={{ transform: 'translate(-50%, -50%) translateZ(46px)' }}
            >
              <div className="billboard-upright px-2.5 py-0.5 rounded-full bg-[#DCF5F0]/95 border border-white shadow-sm whitespace-nowrap text-[11px] font-semibold text-[#2A9D8F]">
                ไพ่ทิ้งล่าสุด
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
                onClick={() => onInspectSeat?.(seat, isMe)}
                className="absolute preserve-3d cursor-pointer group"
                style={{
                  left: slot.left,
                  top: slot.top,
                  transform: 'translate(-50%, -50%) translateZ(8px)'
                }}
              >
                {/* แสงออร่าใต้ที่นั่ง (สีผู้เล่น หรือเขียวมิ้นต์ตอนถึงตา) */}
                {(isMe || isActiveTurn || (seat.occupied && seat.ready && status !== 'playing')) && (
                  <div
                    className={`absolute -inset-2.5 rounded-full blur-md pointer-events-none transition-opacity duration-300 ${
                      isActiveTurn ? 'opacity-70 animate-pulse' : 'opacity-45'
                    }`}
                    style={{
                      background: isActiveTurn
                        ? 'linear-gradient(135deg, #2A9D8F, #5A9A6E)'
                        : gradient
                    }}
                  />
                )}

                {/* แท่นเซรามิกทรงกลม */}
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

                {/* ป้าย Upright Billboarding */}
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
                      className={`mt-1 px-2.5 py-0.5 rounded-full border shadow-sm whitespace-nowrap text-[11px] font-semibold flex items-center gap-1 ${
                        isMe
                          ? 'bg-[#3B312B] text-[#FFFDF9] border-[#FFFDF9]/80'
                          : 'bg-[#FFFDF9]/95 text-[#3B312B] border-white'
                      }`}
                    >
                      {isMe && <span className="text-[#FDECD8]">★ คุณ:</span>}
                      <span>{seat.name}</span>
                    </div>

                    {/* แท็กสถานะ: กดพร้อม / จำนวนไพ่ในรอบ */}
                    {seat.occupied && status !== 'playing' && (
                      <div
                        className={`mt-1 px-2 py-0.5 rounded-full border border-white shadow-sm whitespace-nowrap text-[10px] font-bold flex items-center gap-1 ${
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
                        className={`mt-1 px-2 py-0.5 rounded-full border border-white shadow-sm whitespace-nowrap text-[10px] font-bold flex items-center gap-1 ${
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
                      <span className="mt-0.5 text-[10px] font-medium text-[#7D6C5E] bg-[#FFFDF9]/85 px-2 py-0.5 rounded-full">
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