import React, { useRef } from 'react';
import { Sparkles, Layers } from 'lucide-react';
import Css3DPrism from './Css3DPrism';
import { buildGradientCss } from '../utils/theme';

const SEAT_POSITIONS = [
  { id: 0, label: 'South', style: { bottom: 26, left: '50%', transform: 'translateX(-50%) translateZ(8px)' } },
  { id: 1, label: 'West', style: { left: 26, top: '50%', transform: 'translateY(-50%) translateZ(8px)' } },
  { id: 2, label: 'North', style: { top: 26, left: '50%', transform: 'translateX(-50%) translateZ(8px)' } },
  { id: 3, label: 'East', style: { right: 26, top: '50%', transform: 'translateY(-50%) translateZ(8px)' } }
];

export default function TableStage3D({ snapshot, onInspectDeck, onInspectDiscard, onInspectSeat }) {
  const boardRef = useRef(null);

  const handleMouseMove = (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2; // -1 to 1
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    // Mouse Parallax เอียงรับเมาส์เบาๆ ±2deg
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

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="stage-viewport relative z-10 w-full h-full flex items-center justify-center overflow-hidden"
    >
      <div
        ref={boardRef}
        className="stage-board-3d relative w-[430px] h-[430px] sm:w-[500px] sm:h-[500px] md:w-[540px] md:h-[540px]"
      >
        {/* ชั้นเงาเบลอลอยเหนือพื้นระดับ translateZ(-48px) */}
        <div className="board-ambient-shadow absolute -inset-8 rounded-[56px] pointer-events-none" />

        {/* แผ่นโต๊ะเซรามิกหลัก (Warm Ceramic Tabletop) */}
        <div className="ceramic-slab relative w-full h-full rounded-[44px] preserve-3d p-7">
          {/* ร่องวงกลมผ้าสักหลาดอุ่นตรงกลางโต๊ะ */}
          <div
            className="absolute inset-8 rounded-[34px] border border-[#EFE7DB] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 38% 35%, rgba(255, 253, 249, 0.92), rgba(247, 241, 232, 0.95) 68%, rgba(239, 231, 219, 0.9))',
              boxShadow: 'inset 0 4px 18px rgba(91, 77, 66, 0.08)'
            }}
          />

          {/* โซนกลางโต๊ะ: กองจั่ว (3D Prism Deck) + แท่นทิ้งไพ่ (Discard Pedestal) */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-8 preserve-3d"
            style={{ transform: 'translate(-50%, -50%) translateZ(10px)' }}
          >
            {/* กองจั่วไพ่ 3D Prism */}
            <div className="relative preserve-3d">
              <Css3DPrism
                width={78}
                length={108}
                height={deckPrismHeight}
                topBackground="linear-gradient(145deg, #D98A4E 0%, #D49A2A 100%)"
                sideColor="#E6D7C3"
                borderRadius={14}
                onClick={onInspectDeck}
                title="กองจั่วกลาง (Draw Pile)"
              >
                <div className="w-[62px] h-[90px] rounded-[10px] border border-white/60 bg-white/15 flex flex-col items-center justify-center text-white">
                  <Layers className="w-5 h-5 mb-1 drop-shadow-sm" />
                  <span className="text-[11px] font-bold tracking-wider">DECK</span>
                  <span className="text-lg font-extrabold leading-none mt-0.5">{deckCount}</span>
                </div>
              </Css3DPrism>

              {/* ป้าย Upright Billboarding เหนือกองจั่ว */}
              <div
                className="absolute left-1/2 -top-7 pointer-events-none preserve-3d"
                style={{ transform: `translateX(-50%) translateZ(${deckPrismHeight + 18}px)` }}
              >
                <div className="billboard-upright px-2.5 py-1 rounded-full bg-[#FFFDF9]/95 border border-white shadow-sm whitespace-nowrap text-[11px] font-semibold text-[#5B4D42]">
                  กองจั่ว • {deckCount} ใบ
                </div>
              </div>
            </div>

            {/* แท่นวางไพ่ทิ้งล่าสุด (Discard Pedestal) */}
            <div className="relative preserve-3d">
              <Css3DPrism
                width={78}
                length={108}
                height={12}
                topBackground="linear-gradient(145deg, #FFFDF9 0%, #F7F1E8 100%)"
                sideColor="#D7C8B4"
                borderRadius={14}
                onClick={onInspectDiscard}
                title="กองทิ้งไพ่ล่าสุด (Latest Discard)"
              >
                {snapshot?.discardTop ? (
                  <div className="flex flex-col items-center justify-center text-[#3B312B]">
                    <span className="text-2xl font-extrabold">{snapshot.discardTop.rank}</span>
                    <span className="text-xs text-[#7D6C5E]">ล่าสุด</span>
                  </div>
                ) : (
                  <div className="w-[62px] h-[90px] rounded-[10px] border-2 border-dashed border-[#DFD2BE] flex flex-col items-center justify-center text-[#8C7A6B]">
                    <Sparkles className="w-4 h-4 mb-1 text-[#2A9D8F]" />
                    <span className="text-[10px] font-semibold">DISCARD</span>
                  </div>
                )}
              </Css3DPrism>

              <div
                className="absolute left-1/2 -top-7 pointer-events-none preserve-3d"
                style={{ transform: 'translateX(-50%) translateZ(30px)' }}
              >
                <div className="billboard-upright px-2.5 py-1 rounded-full bg-[#DCF5F0]/95 border border-white shadow-sm whitespace-nowrap text-[11px] font-semibold text-[#2A9D8F]">
                  ไพ่ทิ้งล่าสุด
                </div>
              </div>
            </div>
          </div>

          {/* 4 ที่นั่งผู้เล่นรอบโต๊ะ (Ceramic Plinth + 3D Totem + Upright Billboarding) */}
          {SEAT_POSITIONS.map((pos, idx) => {
            const seat = seats[idx] || {
              seatIndex: idx,
              occupied: false,
              name: `ที่นั่ง #${idx + 1}`,
              avatar: '🪑',
              cardCount: 0,
              theme: { start: '#D98A4E', end: '#D49A2A', angle: 135 }
            };
            const isActive = snapshot?.status === 'playing' && snapshot?.activeSeatIndex === idx;

            return (
              <div
                key={pos.id}
                onClick={() => onInspectSeat?.(seat)}
                className="absolute preserve-3d cursor-pointer group"
                style={pos.style}
              >
                {/* แท่นเซรามิกที่นั่ง */}
                <div
                  className={`ceramic-tile w-[88px] h-[64px] rounded-2xl flex items-center justify-center preserve-3d transition-transform duration-200 group-hover:translate-y-[-2px] ${
                    isActive ? 'ring-2 ring-[#2A9D8F]' : ''
                  }`}
                >
                  {/* โทเท็ม 3D ประจำสีผู้เล่น */}
                  <div
                    className="w-9 h-9 rounded-xl border border-white/90 shadow-md preserve-3d"
                    style={{
                      background: seat.occupied ? buildGradientCss(seat.theme) : '#F7F1E8',
                      transform: 'translateZ(10px)'
                    }}
                  />
                </div>

                {/* ป้ายชื่อ + อวตารแบบ Upright Billboarding ตั้งตรงหาผู้เล่น */}
                <div
                  className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d"
                  style={{ transform: 'translate(-50%, -50%) translateZ(46px)' }}
                >
                  <div className="billboard-upright flex flex-col items-center">
                    <div
                      className="w-11 h-11 rounded-2xl border-2 border-white shadow-md flex items-center justify-center text-xl mb-1"
                      style={{
                        background: seat.occupied ? buildGradientCss(seat.theme) : '#FFFDF9'
                      }}
                    >
                      <span>{seat.avatar}</span>
                    </div>
                    <div className="px-2.5 py-0.5 rounded-full bg-[#FFFDF9]/95 border border-white shadow-sm whitespace-nowrap text-[11px] font-semibold text-[#3B312B]">
                      {seat.name}
                    </div>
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