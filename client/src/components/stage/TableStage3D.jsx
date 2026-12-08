import React, { useMemo, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Layers, CheckCircle2, Clock, Hand } from 'lucide-react';
import Css3DPrism from './Css3DPrism';
import BerryIcon from '../utils/BerryIcon';
import { buildGradientCss } from '../utils/theme';
import { SUIT_META } from '../utils/cardHelpers';

const TABLE_SEAT_RADIUS_PCT = 39.8;

function getSymmetricalPosition(relIdx, totalCount) {
  const safeTotal = Math.max(1, totalCount);
  const angleDeg = 45 + (relIdx * 360) / safeTotal;
  const rad = (angleDeg * Math.PI) / 180;
  const left = 50 + TABLE_SEAT_RADIUS_PCT * Math.cos(rad);
  const top = 50 + TABLE_SEAT_RADIUS_PCT * Math.sin(rad);
  return {
    left: `${left.toFixed(2)}%`,
    top: `${top.toFixed(2)}%`,
    angleDeg
  };
}

/**
 * วงแหวนเวทมนตร์บนหน้าโต๊ะ 3D:
 * - state='spinning'  : ขึ้นมาแล้วหมุนตามเข็มช้าๆ ค้างอยู่บนโต๊ะตลอดจนกว่าจะทิ้งไพ่
 * - state='reversing' : หมุนย้อนกลับ (ทวนเข็ม) แล้วสลายเป็นละอองแสงหายไป
 */
function PersistentTabletopMagicRing({ tableRing }) {
  const [hiddenAfterReverse, setHiddenAfterReverse] = useState(false);

  useEffect(() => {
    if (tableRing?.state === 'reversing') {
      const age = Date.now() - (tableRing.updatedAt || 0);
      if (age > 1500) {
        setHiddenAfterReverse(true);
        return undefined;
      }
      setHiddenAfterReverse(false);
      const t = setTimeout(() => setHiddenAfterReverse(true), Math.max(120, 1420 - age));
      return () => clearTimeout(t);
    }
    setHiddenAfterReverse(false);
    return undefined;
  }, [tableRing?.id, tableRing?.state, tableRing?.updatedAt]);

  if (!tableRing || hiddenAfterReverse) return null;

  const isReversing = tableRing.state === 'reversing';
  const gradId = `persist-ring-grad-${tableRing.id}`;
  const glowId = `persist-ring-glow-${tableRing.id}`;
  const moteAngles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

  return (
    <div
      key={tableRing.id}
      className={`absolute inset-3 pointer-events-none preserve-3d ${
        isReversing ? 'magic-ring-shell-reversing' : 'magic-ring-shell-spinning'
      }`}
      aria-hidden="true"
    >
      <div
        className={`w-full h-full ${
          isReversing ? 'magic-ring-rotor-reversing' : 'magic-ring-rotor-spinning'
        }`}
      >
        <svg viewBox="0 0 400 400" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={tableRing.colorA} />
              <stop offset="50%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor={tableRing.colorB} />
            </linearGradient>
            <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g filter={`url(#${glowId})`} fill="none">
            <circle
              cx="200"
              cy="200"
              r="186"
              stroke={`url(#${gradId})`}
              strokeWidth="3"
              strokeDasharray="18 10 6 10"
              strokeLinecap="round"
            />
            <circle
              cx="200"
              cy="200"
              r="172"
              stroke={tableRing.colorB}
              strokeWidth="1.5"
              strokeOpacity="0.78"
            />

            {[0, 90, 180, 270].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 200 200)`}>
                {!isReversing ? (
                  <>
                    <path
                      d="M 200 20 A 180 180 0 0 1 327 73"
                      stroke={`url(#${gradId})`}
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      strokeOpacity="0.86"
                    />
                    <polygon points="334,78 318,75 328,62" fill="#FFFDF9" />
                  </>
                ) : (
                  <>
                    <path
                      d="M 200 20 A 180 180 0 0 0 73 73"
                      stroke={`url(#${gradId})`}
                      strokeWidth="4.2"
                      strokeLinecap="round"
                      strokeOpacity="0.92"
                    />
                    <polygon points="66,78 82,75 72,62" fill="#FFFDF9" />
                  </>
                )}
              </g>
            ))}

            <polygon
              points="200,48 238,162 352,200 238,238 200,352 162,238 48,200 162,162"
              stroke={`url(#${gradId})`}
              strokeWidth="2"
              strokeOpacity="0.68"
            />
            <polygon
              points="200,48 238,162 352,200 238,238 200,352 162,238 48,200 162,162"
              transform="rotate(45 200 200)"
              stroke={tableRing.colorA}
              strokeWidth="1.3"
              strokeOpacity="0.48"
            />

            <circle
              cx="200"
              cy="200"
              r="112"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
              strokeDasharray="8 8"
            />

            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <g key={`rune-${deg}`} transform={`rotate(${deg} 200 200)`}>
                <polygon
                  points="200,11 206,20 200,29 194,20"
                  fill="#FFFDF9"
                  stroke={tableRing.colorA}
                  strokeWidth="1.2"
                />
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* ละอองแสงแตกสลายลอยขึ้นเฉพาะจังหวะหมุนกลับตอนทิ้งไพ่ */}
      {isReversing &&
        moteAngles.map((deg, i) => {
          const rad = (deg * Math.PI) / 180;
          const left = 50 + 44 * Math.cos(rad);
          const top = 50 + 44 * Math.sin(rad);
          return (
            <span
              key={deg}
              className="magic-ring-dissolve-mote absolute w-2.5 h-2.5 rounded-full"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                animationDelay: `${(i % 4) * 55}ms`,
                background: `radial-gradient(circle, #FFFFFF 10%, ${i % 2 === 0 ? tableRing.colorA : tableRing.colorB} 65%, transparent 100%)`,
                boxShadow: `0 0 10px ${tableRing.colorA}`
              }}
            />
          );
        })}
    </div>
  );
}

/**
 * ไพ่ 5-6 ใบบินวนรอบตัวผู้เล่นคนอื่น — ยกสูงขึ้นและเอียงระนาบหมุนวนขวางขึ้นนิดหน่อย
 */
function OpponentOrbitingCards({ seat, isActiveTurn }) {
  const count = Math.max(0, Math.min(8, Number(seat.cardCount) || 0));
  if (count === 0) return null;

  const gradient = buildGradientCss(seat.theme);
  const accentColor = seat.theme?.start || '#D98A4E';

  return (
    <div className="absolute left-1/2 top-1/2 w-[124px] h-[124px] pointer-events-none opponent-orbit-plane">
      {/* เส้นวงโคจรเวทมนตร์ที่เอียงขวาง */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          border: `1.5px dashed ${isActiveTurn ? '#2A9D8F' : accentColor}`,
          opacity: isActiveTurn ? 0.78 : 0.45,
          boxShadow: isActiveTurn ? '0 0 18px rgba(42, 157, 143, 0.4)' : `0 0 12px ${accentColor}30`
        }}
      />

      {/* ตัวหมุนวงโคจรที่มีไพ่ทั้ง 5-6 ใบตั้งตรงบินวน */}
      <div
        className="absolute left-1/2 top-1/2 w-0 h-0 pointer-events-none opponent-orbit-ring"
        style={{ '--orbit-speed': isActiveTurn ? '8.5s' : '14s' }}
      >
        {Array.from({ length: count }).map((_, idx) => {
          const deg = (360 / count) * idx;
          return (
            <div
              key={`${seat.seatIndex}-orb-${idx}`}
              className="absolute left-0 top-0 preserve-3d"
              style={{
                transform: `rotateZ(${deg}deg) translateY(62px)`
              }}
            >
              <div
                className="opponent-orbit-card-body -ml-[11px] -mt-[16px] w-[22px] h-[33px] rounded-[5px] border border-white/95 flex items-center justify-center"
                style={{
                  animationDelay: `${idx * 0.25}s`,
                  background: gradient,
                  boxShadow: isActiveTurn
                    ? '0 0 12px rgba(42, 157, 143, 0.75), 0 4px 10px rgba(59, 49, 43, 0.3)'
                    : `0 0 9px ${accentColor}65, 0 4px 8px rgba(59, 49, 43, 0.25)`
                }}
              >
                <div className="w-[14px] h-[25px] rounded-[3px] border border-white/65 bg-white/15 flex items-center justify-center">
                  <span className="w-2 h-2 rotate-45 bg-[#FFFDF9]/90 rounded-[1px]" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * อนูเวทเล็กๆ ลอยวนเหนือศีรษะของคนที่กำลังถึงเทิร์น
 */
function ActiveTurnHeadMotes({ theme }) {
  const cA = theme?.start || '#2A9D8F';
  const cB = theme?.end || '#FEF5D6';

  const orbitingMotes = [
    { r: '22px', dur: '2.4s', delay: '0s', size: 6, color: '#FFFFFF' },
    { r: '26px', dur: '3.1s', delay: '-0.8s', size: 5, color: cA },
    { r: '19px', dur: '2.7s', delay: '-1.5s', size: 5.5, color: cB },
    { r: '28px', dur: '3.5s', delay: '-2.1s', size: 4.5, color: '#FEF5D6' }
  ];

  const risingMotes = [
    { left: '24%', dur: '1.8s', delay: '0s', size: 4.5, color: cA },
    { left: '52%', dur: '2.2s', delay: '0.55s', size: 5, color: '#FFFFFF' },
    { left: '74%', dur: '1.9s', delay: '1.1s', size: 4, color: cB }
  ];

  return (
    <div
      className="relative w-14 h-7 -mb-1 pointer-events-none flex items-center justify-center"
      aria-hidden="true"
    >
      {/* วงแสงอ่อนๆ เหนือหัว */}
      <div
        className="w-10 h-3.5 rounded-full blur-[3px] opacity-65"
        style={{ background: `radial-gradient(circle, #FFFFFF 10%, ${cA} 70%, transparent 100%)` }}
      />

      {/* อนูเวทหมุนวนรอบศีรษะ */}
      {orbitingMotes.map((m, idx) => (
        <span
          key={`orb-${idx}`}
          className="turn-head-mote-orbit absolute left-1/2 top-1/2 rounded-full"
          style={{
            width: m.size,
            height: m.size,
            '--mote-r': m.r,
            '--mote-dur': m.dur,
            animationDelay: m.delay,
            background: `radial-gradient(circle, #FFFFFF 15%, ${m.color} 70%, transparent 100%)`,
            boxShadow: `0 0 8px ${m.color}`
          }}
        />
      ))}

      {/* อนูเวทเล็กๆ ลอยขึ้นด้านบน */}
      {risingMotes.map((m, idx) => (
        <span
          key={`rise-${idx}`}
          className="turn-head-mote-rise absolute bottom-1 rounded-full"
          style={{
            left: m.left,
            width: m.size,
            height: m.size,
            '--mote-dur': m.dur,
            animationDelay: m.delay,
            background: `radial-gradient(circle, #FFFFFF 20%, ${m.color} 75%, transparent 100%)`,
            boxShadow: `0 0 6px ${m.color}`
          }}
        />
      ))}
    </div>
  );
}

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
  const duel = snapshot?.duel || null;

  const canDrawDeck = Boolean(privateHand?.canDrawDeck);
  const canTakeDiscard = Boolean(privateHand?.canTakeDiscard);

  const symmetricalNodes = useMemo(() => {
    const occupied = seats
      .filter((s) => s.occupied)
      .sort((a, b) => a.seatIndex - b.seatIndex);

    if (occupied.length === 0) {
      const placeholder0 = seats[0] || {
        seatIndex: 0,
        occupied: false,
        name: 'จุดประจำของคุณ',
        avatar: '🪑',
        cardCount: 0,
        theme: { start: '#D98A4E', end: '#D49A2A', angle: 135 }
      };
      const placeholder1 = seats[1] || {
        seatIndex: 1,
        occupied: false,
        name: 'รอเพื่อนเข้าร่วม',
        avatar: '🪑',
        cardCount: 0,
        theme: { start: '#2A9D8F', end: '#3B9AB2', angle: 135 }
      };
      return [
        { key: 'empty-0', relIdx: 0, seat: placeholder0, slot: getSymmetricalPosition(0, 2) },
        { key: 'empty-1', relIdx: 1, seat: placeholder1, slot: getSymmetricalPosition(1, 2) }
      ];
    }

    const myPosInOccupied = myPlayerId
      ? occupied.findIndex((s) => s.playerId === myPlayerId)
      : -1;
    const pivot = myPosInOccupied >= 0 ? myPosInOccupied : 0;

    const orderedOccupied = occupied.map((_, idx) => occupied[(pivot + idx) % occupied.length]);

    if (orderedOccupied.length === 1) {
      const emptySeat = seats.find((s) => !s.occupied) || {
        seatIndex: (orderedOccupied[0].seatIndex + 1) % 4,
        occupied: false,
        online: false,
        ready: false,
        name: 'รอเพื่อนเข้าร่วม',
        avatar: '🪑',
        cardCount: 0,
        theme: { start: '#2A9D8F', end: '#3B9AB2', angle: 135 }
      };
      return [
        {
          key: `seat-${orderedOccupied[0].seatIndex}`,
          relIdx: 0,
          seat: orderedOccupied[0],
          slot: getSymmetricalPosition(0, 2)
        },
        {
          key: `waiting-invite-${emptySeat.seatIndex}`,
          relIdx: 1,
          seat: { ...emptySeat, name: 'รอเพื่อนเข้าร่วม' },
          slot: getSymmetricalPosition(1, 2)
        }
      ];
    }

    const total = orderedOccupied.length;
    return orderedOccupied.map((seat, relIdx) => ({
      key: `seat-${seat.seatIndex}`,
      relIdx,
      seat,
      slot: getSymmetricalPosition(relIdx, total)
    }));
  }, [seats, myPlayerId]);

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
              duel
                ? 'border-[#8A6BC1]/80'
                : status === 'playing'
                  ? 'border-[#2A9D8F]/60'
                  : status === 'starting'
                    ? 'border-[#D98A4E]/80'
                    : 'border-[#DFD2BE]/80'
            }`}
          />

          {/* วงแหวนเวทมนตร์ค้างหมุนช้าๆ ตอนจั่ว -> หมุนทวนเข็มและสลายตอนทิ้ง */}
          <PersistentTabletopMagicRing tableRing={snapshot?.tableRing} />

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

          {/* กองจั่วกลาง 3D Prism */}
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

          {/* แท่นไพ่ทิ้งล่าสุด 3D Prism */}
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

          {/* ที่นั่งผู้เล่นแบบสมมาตร */}
          {symmetricalNodes.map(({ key, relIdx, seat, slot }) => {
            const isMe = Boolean(myPlayerId && seat.occupied && seat.playerId === myPlayerId);
            const isActiveTurn =
              status === 'playing' &&
              !duel &&
              seat.occupied &&
              snapshot?.activeSeatIndex === seat.seatIndex;
            const isDuelingSeat =
              Boolean(duel) &&
              seat.occupied &&
              (duel.challenger?.seatIndex === seat.seatIndex ||
                duel.defender?.seatIndex === seat.seatIndex);
            const gradient = buildGradientCss(seat.theme);

            return (
              <div
                key={key}
                data-seat-index={seat.occupied ? seat.seatIndex : undefined}
                onClick={() => onInspectSeat?.(seat, isMe)}
                className="absolute preserve-3d cursor-pointer group transition-all duration-700 ease-out"
                style={{
                  left: slot.left,
                  top: slot.top,
                  transform: 'translate(-50%, -50%) translateZ(8px)'
                }}
              >
                {/* จุดอ้างอิงพิกัด VFX ของวงโคจรไพ่ผู้เล่นคนอื่น (ยกสูงตามวงโคจรใหม่) */}
                {seat.occupied && (
                  <div
                    data-seat-orbit={seat.seatIndex}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78px] h-[102px] pointer-events-none"
                    style={{ transform: 'translate(-50%, -50%) translateZ(56px)' }}
                  />
                )}

                {/* ไพ่ 5-6 ใบบินวนรอบตัวเพื่อน (ยกสูงและเอียงระนาบขวางขึ้นเล็กน้อย) */}
                {status === 'playing' && seat.occupied && !isMe && (
                  <OpponentOrbitingCards seat={seat} isActiveTurn={isActiveTurn} />
                )}

                {(isMe ||
                  isActiveTurn ||
                  isDuelingSeat ||
                  (seat.occupied && seat.ready && status !== 'playing')) && (
                  <div
                    className={`absolute -inset-2.5 rounded-full blur-md pointer-events-none transition-opacity duration-300 ${
                      isActiveTurn || isDuelingSeat ? 'opacity-80 animate-pulse' : 'opacity-45'
                    }`}
                    style={{
                      background: isDuelingSeat
                        ? 'linear-gradient(135deg, #8A6BC1, #D98A4E)'
                        : isActiveTurn
                          ? 'linear-gradient(135deg, #2A9D8F, #5A9A6E)'
                          : gradient
                    }}
                  />
                )}

                <div
                  className={`ceramic-seat-disc relative flex items-center justify-center preserve-3d transition-transform duration-200 group-hover:scale-105 ${
                    isMe ? 'w-[86px] h-[86px]' : 'w-[74px] h-[74px]'
                  } ${
                    isDuelingSeat
                      ? 'ring-4 ring-[#8A6BC1]'
                      : isActiveTurn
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

                {/* ป้ายตัวละคร & ชื่อ + อนูเวทเล็กๆ บนหัวคนที่ถึงเทิร์น */}
                <div
                  className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d"
                  style={{ transform: `translate(-50%, -50%) translateZ(${isMe ? 62 : 76}px)` }}
                >
                  <div className="billboard-upright flex flex-col items-center">
                    {/* อนูเวทมนตร์เล็กๆ ลอยวนบนหัวผู้เล่นที่ถึงเทิร์น (หรือกำลังดวลเวท) */}
                    {(isActiveTurn || isDuelingSeat) && <ActiveTurnHeadMotes theme={seat.theme} />}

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
                          isDuelingSeat
                            ? 'bg-[#8A6BC1] text-white'
                            : isActiveTurn
                              ? 'bg-[#2A9D8F] text-white'
                              : 'bg-[#FEF5D6] text-[#B07A16]'
                        }`}
                      >
                        {seat.waitingNextRound ? (
                          <span>⏳ รอรอบถัดไป</span>
                        ) : (
                          <>
                            <span>🃏 {seat.cardCount} ใบ</span>
                            {isDuelingSeat ? (
                              <span>• ดวลเวท!</span>
                            ) : (
                              isActiveTurn && <span>• ถึงตา!</span>
                            )}
                          </>
                        )}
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