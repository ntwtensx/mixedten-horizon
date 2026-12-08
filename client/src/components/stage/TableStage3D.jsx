import React, { useMemo } from 'react';
import { Sparkles, Layers } from 'lucide-react';
import Css3DPrism from './Css3DPrism';
import { buildGradientCss } from '../utils/theme';

/**
 * พิกัด 4 ตำแหน่งรอบโต๊ะทรงกลมหลังหมุน rotateZ(45deg) + rotateX(48deg):
 * - relativeIndex 0 (77.6%, 77.6%) -> กลางล่างหน้าจอเสมอ (ตำแหน่งของตัวผู้เล่นเอง)
 * - relativeIndex 1 (22.4%, 77.6%) -> กลางซ้าย
 * - relativeIndex 2 (22.4%, 22.4%) -> กลางบน (ฝั่งตรงข้าม)
 * - relativeIndex 3 (77.6%, 22.4%) -> กลางขวา
 */
const RELATIVE_SEAT_SLOTS = [
  { key: 'bottom-center', left: '78.2%', top: '78.2%', label: 'หน้าจอคุณ' },
  { key: 'left-center', left: '21.8%', top: '78.2%', label: 'ซ้าย' },
  { key: 'top-center', left: '21.8%', top: '21.8%', label: 'ตรงข้าม' },
  { key: 'right-center', left: '78.2%', top: '21.8%', label: 'ขวา' }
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

  // หาที่นั่งของผู้เล่นปัจจุบัน เพื่อหมุนโต๊ะให้ตัวเราอยู่กลางล่าง (relativeIndex = 0) เสมอ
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

        {/* แผ่นโต๊ะเซรามิกทรงกลม (Round Warm Ceramic Tabletop) */}
        <div className="ceramic-slab-round relative w-full h-full preserve-3d">
          {/* วงแหวนขอบไม้/ผ้าสักหลาดชั้นนอก */}
          <div
            className="absolute inset-6 rounded-full border border-[#EFE7DB] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 38% 34%, rgba(255, 253, 249, 0.94), rgba(247, 241, 232, 0.96) 66%, rgba(238, 229, 216, 0.92))',
              boxShadow: 'inset 0 6px 22px rgba(91, 77, 66, 0.08)'
            }}
          />

          {/* วงแหวนเส้นประตกแต่งตรงกลางโต๊ะ */}
          <div className="absolute inset-[24%] rounded-full border border-dashed border-[#DFD2BE]/80 pointer-events-none" />

          {/* กองจั่ว 3D Prism (จัดวางฝั่งซ้ายของกึ่งกลางหน้าจอ) */}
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
              title="กองจั่วกลาง (52 ใบ)"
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

          {/* แท่นไพ่ทิ้งล่าสุด 3D Prism (จัดวางฝั่งขวาของกึ่งกลางหน้าจอ) */}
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

          {/* 4 ที่นั่งผู้เล่นรอบขอบโต๊ะกลม — ตำแหน่ง relIdx 0 คือผู้เล่นคนปัจจุบันอยู่กลางล่างเสมอ */}
          {orderedSeats.map(({ relIdx, slot, seat }) => {
            const isMe = Boolean(myPlayerId && seat.occupied && seat.playerId === myPlayerId);
            const isActiveTurn = snapshot?.status === 'playing' && snapshot?.activeSeatIndex === seat.seatIndex;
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
                {/* แสงออร่าวงแหวนใต้ที่นั่งของตัวเรา */}
                {isMe && (
                  <div
                    className="absolute -inset-2.5 rounded-full opacity-45 blur-md pointer-events-none"
                    style={{ background: gradient }}
                  />
                )}

                {/* แท่นรองนั่งเซรามิกทรงกลม */}
                <div
                  className={`ceramic-seat-disc relative flex items-center justify-center preserve-3d transition-transform duration-200 group-hover:scale-105 ${
                    isMe ? 'w-[86px] h-[86px]' : 'w-[74px] h-[74px]'
                  } ${isActiveTurn ? 'ring-2 ring-[#2A9D8F]' : ''}`}
                >
                  {/* โทเท็มสีไล่เฉดประจำตัวผู้เล่นบนระนาบ 3D */}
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

                {/* ป้ายตัวละคร & ชื่อแบบ Upright Billboarding ตั้งตรงหาผู้เล่นตลอดเวลา */}
                <div
                  className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d"
                  style={{ transform: `translate(-50%, -50%) translateZ(${isMe ? 54 : 46}px)` }}
                >
                  <div className="billboard-upright flex flex-col items-center">
                    <div
                      className={`relative rounded-2xl border-2 border-white shadow-lg flex items-center justify-center transition-all duration-500 ${
                        isMe ? 'w-13 h-13 px-2.5 py-2 text-2xl' : 'w-11 h-11 text-xl'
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