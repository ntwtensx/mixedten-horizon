import React, { useMemo, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Layers, CheckCircle2, Clock, Hand, Eye } from 'lucide-react';
import Css3DPrism from './Css3DPrism';
import ChibiPuppet from './ChibiPuppet';
import CardLightAssembly from '../vfx/CardLightAssembly';
import BerryIcon from '../utils/BerryIcon';
import RuneIcon from '../utils/RuneIcon';
import { playCeramicTap } from '../utils/soundEngine';
import { buildGradientCss } from '../utils/theme';
import { SUIT_META } from '../utils/cardHelpers';

const TABLE_SEAT_RADIUS_PCT = 62;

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
 * วงแหวนมหาเวท 2 ชั้นสุดอลังบนหน้าโต๊ะ 3D:
 * - ตอนจั่ว: วงนอกหมุนตามเข็มช้าๆ + วงในหมุนสวนทวนเข็ม + แสงออร่ากลางโต๊ะเรืองรองค้างไว้
 * - ตอนทิ้ง: ทั้งสองวงหมุนย้อนกลับอย่างสง่างามและแตกสลายเป็นละอองแสง 24 จุดลอยขึ้นช้าๆ (2.2 วิ)
 */
function PersistentTabletopMagicRing({ tableRing }) {
  const [hiddenAfterReverse, setHiddenAfterReverse] = useState(false);

  useEffect(() => {
    if (tableRing?.state === 'reversing') {
      // ใช้อายุวงแหวนจาก Server (ageMs) แทนการเอา Date.now() ไปลบ updatedAt ของ Server (กัน Clock Skew)
      const age =
        typeof tableRing.ageMs === 'number'
          ? tableRing.ageMs
          : 0;
      if (age > 2400) {
        setHiddenAfterReverse(true);
        return undefined;
      }
      setHiddenAfterReverse(false);
      const t = setTimeout(() => setHiddenAfterReverse(true), Math.max(150, 2240 - age));
      return () => clearTimeout(t);
    }
    setHiddenAfterReverse(false);
    return undefined;
  }, [tableRing?.id, tableRing?.state, tableRing?.updatedAt]);

  if (!tableRing || hiddenAfterReverse) return null;

  const isReversing = tableRing.state === 'reversing';
  const gradOuterId = `grand-ring-outer-${tableRing.id}`;
  const gradInnerId = `grand-ring-inner-${tableRing.id}`;
  const glowId = `grand-ring-glow-${tableRing.id}`;
  const moteAngles = Array.from({ length: 24 }, (_, i) => i * 15);
  const twelveAngles = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <div
      key={tableRing.id}
      className={`absolute inset-1.5 pointer-events-none preserve-3d ${
        isReversing ? 'magic-ring-shell-reversing' : 'magic-ring-shell-spinning'
      }`}
      aria-hidden="true"
    >
      {/* แสงออร่าเวทมนตร์เรืองรองพื้นโต๊ะ */}
      <div
        className="magic-ring-floor-aura absolute left-1/2 top-1/2 w-[92%] h-[92%] rounded-full pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${tableRing.colorB}32 0%, ${tableRing.colorA}24 44%, transparent 72%)`
        }}
      />

      {/* ชั้นนอก: วงแหวนรูน 12 ราศี + ศรเวท + เส้นอักขระ */}
      <div
        className={`absolute inset-0 ${
          isReversing ? 'magic-ring-outer-reversing' : 'magic-ring-outer-spinning'
        }`}
      >
        <svg viewBox="0 0 420 420" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={gradOuterId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={tableRing.colorA} />
              <stop offset="50%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor={tableRing.colorB} />
            </linearGradient>
          </defs>

          {/* Dual-Stroke Halo (แทน feGaussianBlur เพื่อความลื่น 60 FPS บนมือถือ) */}
          <g fill="none" strokeOpacity="0.28">
            <circle cx="210" cy="210" r="202" stroke={tableRing.colorA} strokeWidth="9" />
            <circle cx="210" cy="210" r="181" stroke={tableRing.colorB} strokeWidth="7" />
          </g>

          <g fill="none">
            {/* ขอบนอกคู่เรืองแสง */}
            <circle cx="210" cy="210" r="202" stroke={`url(#${gradOuterId})`} strokeWidth="2.8" strokeOpacity="0.9" />
            <circle
              cx="210"
              cy="210"
              r="194"
              stroke={tableRing.colorB}
              strokeWidth="1.6"
              strokeDasharray="16 8 4 8"
              strokeLinecap="round"
            />
            <circle cx="210" cy="210" r="181" stroke={`url(#${gradOuterId})`} strokeWidth="2.2" strokeOpacity="0.82" />

            {/* หางศรเวทบอกทิศทางการหมุน (4 มุม) */}
            {[0, 90, 180, 270].map((deg) => (
              <g key={`arc-${deg}`} transform={`rotate(${deg} 210 210)`}>
                {!isReversing ? (
                  <>
                    <path
                      d="M 210 14 A 196 196 0 0 1 348 71"
                      stroke={`url(#${gradOuterId})`}
                      strokeWidth="4.4"
                      strokeLinecap="round"
                      strokeOpacity="0.92"
                    />
                    <polygon points="356,77 338,73 349,59" fill="#FFFFFF" />
                  </>
                ) : (
                  <>
                    <path
                      d="M 210 14 A 196 196 0 0 0 72 71"
                      stroke={`url(#${gradOuterId})`}
                      strokeWidth="4.6"
                      strokeLinecap="round"
                      strokeOpacity="0.95"
                    />
                    <polygon points="64,77 82,73 71,59" fill="#FFFFFF" />
                  </>
                )}
              </g>
            ))}

            {/* หมุดอักขระและดวงดาว 12 ทิศรอบวงแหวน */}
            {twelveAngles.map((deg, idx) => (
              <g key={`glyph-${deg}`} transform={`rotate(${deg} 210 210)`}>
                <line
                  x1="210"
                  y1="14"
                  x2="210"
                  y2="29"
                  stroke={idx % 2 === 0 ? '#FFFFFF' : tableRing.colorB}
                  strokeWidth="1.8"
                />
                {idx % 2 === 0 ? (
                  <polygon
                    points="210,10 216,19 210,28 204,19"
                    fill="#FFFFFF"
                    stroke={tableRing.colorA}
                    strokeWidth="1.2"
                  />
                ) : (
                  <circle cx="210" cy="21" r="3.6" fill={tableRing.colorB} stroke="#FFFFFF" strokeWidth="1" />
                )}
                {/* วงกลมรูนย่อย */}
                <circle
                  cx="210"
                  cy="41"
                  r="6.5"
                  stroke={`url(#${gradOuterId})`}
                  strokeWidth="1.3"
                  strokeOpacity="0.72"
                />
              </g>
            ))}

            {/* รูปหกเหลี่ยมคู่ (12 แฉก Sacred Star) */}
            <polygon
              points="210,36 360,123 360,297 210,384 60,297 60,123"
              stroke={`url(#${gradOuterId})`}
              strokeWidth="1.8"
              strokeOpacity="0.65"
            />
            <polygon
              points="210,36 360,123 360,297 210,384 60,297 60,123"
              transform="rotate(30 210 210)"
              stroke={tableRing.colorA}
              strokeWidth="1.4"
              strokeOpacity="0.5"
            />
          </g>
        </svg>
      </div>

      {/* ชั้นใน: แมนดาลาเวทมนตร์หมุนสวนทิศทางกับชั้นนอก */}
      <div
        className={`absolute inset-0 ${
          isReversing ? 'magic-ring-inner-reversing' : 'magic-ring-inner-spinning'
        }`}
      >
        <svg viewBox="0 0 420 420" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={gradInnerId} x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={tableRing.colorB} />
              <stop offset="50%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor={tableRing.colorA} />
            </linearGradient>
          </defs>

          <g fill="none">
            {/* วงแหวนชั้นใน 2 วง */}
            <circle
              cx="210"
              cy="210"
              r="142"
              stroke={`url(#${gradInnerId})`}
              strokeWidth="2.4"
              strokeDasharray="10 6 3 6"
              strokeOpacity="0.86"
            />
            <circle
              cx="210"
              cy="210"
              r="116"
              stroke={tableRing.colorA}
              strokeWidth="2.2"
              strokeOpacity="0.78"
            />

            {/* ดาว 8 แฉกกลางโต๊ะซ้อน 2 ชั้น */}
            <polygon
              points="210,72 246,174 348,210 246,246 210,348 174,246 72,210 174,174"
              stroke={`url(#${gradInnerId})`}
              strokeWidth="2.2"
              strokeOpacity="0.82"
            />
            <polygon
              points="210,88 238,182 332,210 238,238 210,332 182,238 88,210 182,182"
              transform="rotate(45 210 210)"
              stroke={tableRing.colorB}
              strokeWidth="1.6"
              strokeOpacity="0.68"
            />

            {/* เสี้ยวพระจันทร์ประดับ 4 ทิศ */}
            {[45, 135, 225, 315].map((deg) => (
              <g key={`cres-${deg}`} transform={`rotate(${deg} 210 210)`}>
                <circle cx="210" cy="116" r="5" fill="#FFFFFF" fillOpacity="0.9" />
                <circle cx="210" cy="142" r="3" fill={tableRing.colorB} />
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* ละอองแสง 24 จุดแตกสลายลอยขึ้นสูงเมื่อหมุนย้อนกลับตอนทิ้งการ์ด */}
      {isReversing &&
        moteAngles.map((deg, i) => {
          const rad = (deg * Math.PI) / 180;
          const radius = i % 2 === 0 ? 46 : 33;
          const left = 50 + radius * Math.cos(rad);
          const top = 50 + radius * Math.sin(rad);
          return (
            <span
              key={deg}
              className="magic-ring-dissolve-mote absolute rounded-full"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: i % 3 === 0 ? 11 : 7,
                height: i % 3 === 0 ? 11 : 7,
                animationDelay: `${(i % 6) * 75}ms`,
                background: `radial-gradient(circle, #FFFFFF 12%, ${i % 2 === 0 ? tableRing.colorA : tableRing.colorB} 65%, transparent 100%)`,
                boxShadow: `0 0 12px ${tableRing.colorA}`
              }}
            />
          );
        })}
    </div>
  );
}

// เฉดสีหินเซรามิก-ทองคำไล่ตามองศาแสงของผิวทรงกระบอก (คำนวณครั้งเดียวตอนโหลดโมดูล)
function buildCastleStoneShade(angleDeg) {
  const light = Math.cos(((angleDeg - 15) * Math.PI) / 180); // +1 ด้านหน้ารับแสง, -1 ด้านหลังเงา
  const t = (light + 1) * 0.5;
  const lerp = (a, b) => Math.round(a + (b - a) * t);
  const topCol = `rgb(${lerp(205, 252)}, ${lerp(187, 245)}, ${lerp(162, 232)})`;
  const midCol = `rgb(${lerp(178, 237)}, ${lerp(156, 224)}, ${lerp(129, 203)})`;
  const botCol = `rgb(${lerp(138, 198)}, ${lerp(116, 178)}, ${lerp(92, 150)})`;
  return `linear-gradient(180deg, ${topCol} 0%, ${midCol} 56%, ${botCol} 100%)`;
}

const CASTLE_TABLE_WALL_SEGMENTS = Array.from({ length: 24 }, (_, idx) => {
  const angleDeg = idx * 15;
  return {
    idx,
    angleDeg,
    bg: buildCastleStoneShade(angleDeg),
    hasWindow: idx % 3 === 1
  };
});

const CASTLE_TABLE_MERLONS = Array.from({ length: 24 }, (_, idx) => {
  const angleDeg = idx * 15;
  return {
    idx,
    angleDeg,
    bg: buildCastleStoneShade(angleDeg)
  };
});

function CastleMerlonBox({ angleDeg, radiusExpr, baseZ = 0.2, width, height, depth, outerBg }) {
  const halfW = width / 2;
  const halfD = depth / 2;
  return (
    <div
      className="absolute left-0 top-0 w-0 h-0 preserve-3d"
      style={{
        transform: `rotateZ(${angleDeg}deg) translateY(${radiusExpr}) translateZ(${baseZ}px)`
      }}
    >
      {/* ฝาด้านบนทรงสี่เหลี่ยมคมชัด */}
      <div
        className="castle-merlon-face castle-merlon-top"
        style={{
          width: `${width}px`,
          height: `${depth}px`,
          left: `-${halfW}px`,
          top: `-${depth}px`,
          transform: `translateZ(${height}px)`
        }}
      />
      {/* หน้าด้านนอก */}
      <div
        className="castle-merlon-face castle-merlon-outer"
        style={{
          width: `${width}px`,
          height: `${height}px`,
          left: `-${halfW}px`,
          top: `-${height}px`,
          transformOrigin: '50% 100%',
          transform: 'rotateX(-90deg)',
          background: outerBg
        }}
      />
      {/* หน้าด้านใน */}
      <div
        className="castle-merlon-face castle-merlon-inner"
        style={{
          width: `${width}px`,
          height: `${height}px`,
          left: `-${halfW}px`,
          top: `-${height}px`,
          transformOrigin: '50% 100%',
          transform: `translateY(-${depth}px) rotateX(-90deg) rotateY(180deg)`
        }}
      />
      {/* ด้านข้างขวา */}
      <div
        className="castle-merlon-face castle-merlon-side-lit"
        style={{
          width: `${depth}px`,
          height: `${height}px`,
          left: `-${halfD}px`,
          top: `-${height}px`,
          transformOrigin: '50% 100%',
          transform: `translate3d(${halfW}px, -${halfD}px, 0) rotateZ(-90deg) rotateX(-90deg)`
        }}
      />
      {/* ด้านข้างซ้าย */}
      <div
        className="castle-merlon-face castle-merlon-side-shade"
        style={{
          width: `${depth}px`,
          height: `${height}px`,
          left: `-${halfD}px`,
          top: `-${height}px`,
          transformOrigin: '50% 100%',
          transform: `translate3d(-${halfW}px, -${halfD}px, 0) rotateZ(90deg) rotateX(-90deg)`
        }}
      />
    </div>
  );
}

const CASTLE_TOWER_SEGMENTS = Array.from({ length: 12 }, (_, idx) => {
  const angleDeg = idx * 30;
  return {
    idx,
    angleDeg,
    bg: buildCastleStoneShade(angleDeg),
    hasWindow: idx % 3 === 0
  };
});

const CASTLE_TOWER_MERLONS = Array.from({ length: 8 }, (_, idx) => {
  const angleDeg = idx * 45 + 12;
  return {
    idx,
    angleDeg,
    bg: buildCastleStoneShade(angleDeg)
  };
});

const CastleTableStructure = React.memo(function CastleTableStructure() {
  return (
    <>
      {/* ฐานหินวงแหวนชั้นล่างของปราสาทกลาง */}
      <div
        aria-hidden="true"
        className="castle-table-plinth pointer-events-none absolute -inset-2.5 rounded-full"
        style={{ transform: 'translateZ(-42px)' }}
      />

      {/* ผนังปราสาททรงกระบอก 24 เหลี่ยม (แขวนจากขอบโต๊ะ Z=0 ลงฐาน Z=-42px) */}
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 w-0 h-0 preserve-3d">
        {CASTLE_TABLE_WALL_SEGMENTS.map((seg) => (
          <div
            key={`ct-wall-${seg.idx}`}
            className="castle-wall-panel absolute top-0 left-0"
            style={{
              width: 'calc(var(--castle-table-r) * 0.272 + 2px)',
              height: '44px',
              marginLeft: 'calc(var(--castle-table-r) * -0.136 - 1px)',
              transformOrigin: '50% 0%',
              transform: `rotateZ(${seg.angleDeg}deg) translateY(calc(var(--castle-table-r) * 0.992)) rotateX(-90deg)`,
              background: seg.bg
            }}
          >
            <div className="castle-wall-cornice" />
            <div className="castle-wall-masonry" />
            {seg.hasWindow && <div className="castle-arch-window" />}
          </div>
        ))}
      </div>

      {/* ทางเดินหินรอบขอบกำแพงปราสาทด้านบน */}
      <div
        aria-hidden="true"
        className="castle-parapet-ring pointer-events-none absolute inset-[3px] rounded-full"
        style={{ transform: 'translateZ(0.1px)' }}
      />

      {/* เชิงเทินปราสาททรงกล่องสี่เหลี่ยม 3D 24 บล็อกเรียงรอบขอบโต๊ะ */}
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 w-0 h-0 preserve-3d">
        {CASTLE_TABLE_MERLONS.map((m) => (
          <CastleMerlonBox
            key={`ct-merlon-${m.idx}`}
            angleDeg={m.angleDeg}
            radiusExpr="calc(var(--castle-table-r) * 0.992)"
            baseZ={0.3}
            width={28}
            height={19}
            depth={13}
            outerBg={m.bg}
          />
        ))}
      </div>
    </>
  );
});

const CastleTowerPedestal = React.memo(function CastleTowerPedestal({
  isMe,
  isDuelingSeat,
  isActiveTurn,
  isReadyLobby,
  occupied,
  gradient
}) {
  const diameter = isMe ? 88 : 78;
  const radius = diameter / 2;
  const apothem = radius * 0.962;
  const segWidth = (diameter * 0.278).toFixed(1);
  const merlonWidth = isMe ? 16 : 14;
  const merlonHeight = isMe ? 12 : 11;
  const merlonDepth = isMe ? 8 : 7;
  const towerHeight = 42;

  return (
    <div
      className="relative preserve-3d flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
      style={{ width: `${diameter}px`, height: `${diameter}px` }}
    >
      {/* เงาลงพื้นใต้หอคอยปราสาท */}
      <div
        aria-hidden="true"
        className="castle-tower-shadow pointer-events-none absolute -inset-3 rounded-full"
        style={{ transform: `translateZ(-${towerHeight + 3}px)` }}
      />

      {/* ฐานหินวงแหวนชั้นล่างของหอคอย */}
      <div
        aria-hidden="true"
        className="castle-tower-plinth pointer-events-none absolute -inset-1.5 rounded-full"
        style={{ transform: `translateZ(-${towerHeight}px)` }}
      />

      {/* ตัวหอคอยปราสาททรงกระบอก 12 เหลี่ยม */}
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 w-0 h-0 preserve-3d">
        {CASTLE_TOWER_SEGMENTS.map((seg) => (
          <div
            key={`tw-seg-${seg.idx}`}
            className="castle-tower-panel absolute top-0 left-0"
            style={{
              width: `${segWidth}px`,
              height: `${towerHeight}px`,
              marginLeft: `${(-Number(segWidth) / 2).toFixed(1)}px`,
              transformOrigin: '50% 0%',
              transform: `rotateZ(${seg.angleDeg}deg) translateY(${apothem.toFixed(1)}px) rotateX(-90deg)`,
              background: seg.bg
            }}
          >
            <div className="castle-tower-collar" />
            {seg.hasWindow && (
              <div
                className={`castle-tower-window ${
                  isActiveTurn
                    ? 'castle-tower-window-active'
                    : occupied
                      ? 'castle-tower-window-lit'
                      : ''
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {/* ดาดฟ้าหอคอยด้านบน (รองรับวงแหวนไฟเขียวเมื่อถึงตา + ธีมประจำตัวละคร) */}
      <div
        className={`ceramic-seat-disc seat-throne-dais relative w-full h-full flex items-center justify-center preserve-3d ${
          isDuelingSeat
            ? 'ring-4 ring-[#8A6BC1]'
            : isActiveTurn
              ? 'ring-4 ring-[#34D399] active-turn-green-disc'
              : isReadyLobby
                ? 'ring-2 ring-[#5A9A6E]'
                : ''
        }`}
        style={{ transform: 'translateZ(0.4px)' }}
      >
        {/* วงขอบทองสลักบนดาดฟ้าหอคอย */}
        <div
          aria-hidden="true"
          className="seat-throne-rim pointer-events-none absolute inset-[5px] rounded-full"
          style={{ transform: 'translateZ(1.6px)' }}
        />

        {/* แท่นวงกลมสีธีมประจำตัวละครกลางดาดฟ้าหอคอย */}
        <div
          className={`${
            isMe ? 'w-[54px] h-[54px]' : 'w-[46px] h-[46px]'
          } rounded-full border-2 border-[#FFF8E7] shadow-[inset_0_2px_6px_rgba(255,255,255,0.65),0_2px_6px_rgba(91,77,66,0.22)] transition-all duration-500 flex items-center justify-center`}
          style={{
            background: occupied ? gradient : '#F4EBDD',
            transform: 'translateZ(3.2px)'
          }}
        >
          <div className="w-[74%] h-[74%] rounded-full border border-white/60 pointer-events-none" />
        </div>
      </div>

      {/* เชิงเทินทรงกล่องสี่เหลี่ยม 3D 8 บล็อกรอบขอบบนของหอคอยปราสาท */}
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 w-0 h-0 preserve-3d">
        {CASTLE_TOWER_MERLONS.map((m) => (
          <CastleMerlonBox
            key={`tw-merlon-${m.idx}`}
            angleDeg={m.angleDeg}
            radiusExpr={`${(radius - 0.8).toFixed(1)}px`}
            baseZ={0.6}
            width={merlonWidth}
            height={merlonHeight}
            depth={merlonDepth}
            outerBg={m.bg}
          />
        ))}
      </div>
    </div>
  );
});

function GoldenWildOrbit() {
  return (
    <div className="absolute left-1/2 top-1/2 w-[132px] h-[132px] pointer-events-none golden-orbit-plane">
      {/* วงแหวนแสงทองสองชั้นรอบตัวละคร */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          border: '1.8px dashed rgba(254, 240, 138, 0.92)',
          boxShadow: '0 0 22px rgba(250, 204, 21, 0.55), inset 0 0 14px rgba(254, 240, 138, 0.32)'
        }}
      />

      <div className="absolute left-1/2 top-1/2 w-0 h-0 pointer-events-none golden-orbit-ring">
        {/* การ์ดเบอร์รี่ทองคำตั้งตรงโดดเด่น */}
        <div
          className="absolute left-0 top-0 preserve-3d"
          style={{ transform: 'rotateZ(0deg) translateY(64px) rotateX(-82deg)' }}
        >
          <div
            className="golden-orbit-card-body -ml-[16px] -mt-[23px] w-[32px] h-[46px] rounded-[7px] border-2 border-[#FFFBEB] flex flex-col items-center justify-center relative"
            style={{
              background: 'linear-gradient(145deg, #FFFBEB 0%, #FDE047 36%, #F59E0B 78%, #B45309 100%)',
              boxShadow:
                '0 0 22px rgba(254, 240, 138, 1), 0 0 38px rgba(245, 158, 11, 0.85), 0 6px 14px rgba(92, 45, 12, 0.45)'
            }}
          >
            <div className="w-[24px] h-[38px] rounded-[4px] border border-white/90 bg-white/25 flex flex-col items-center justify-center gap-0.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 2L14.8 8.4L21.5 9.2L16.4 13.8L17.9 20.5L12 17L6.1 20.5L7.6 13.8L2.5 9.2L9.2 8.4L12 2Z"
                  fill="#FFFBEB"
                  stroke="#B45309"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="text-[7px] font-black tracking-tight text-[#78350F] leading-none">WILD</span>
            </div>
          </div>
        </div>

        {/* ดาวประกายทอง 2 ดวงลอยประคองวงโคจร */}
        {[125, 235].map((ang) => (
          <div
            key={`gold-mote-${ang}`}
            className="absolute left-0 top-0 preserve-3d"
            style={{ transform: `rotateZ(${ang}deg) translateY(64px) rotateX(-82deg)` }}
          >
            <div
              className="golden-orbit-card-body -ml-[6px] -mt-[6px] w-[12px] h-[12px] rounded-full flex items-center justify-center"
              style={{
                background: 'radial-gradient(circle, #FFFBEB 0%, #FDE047 55%, rgba(245, 158, 11, 0) 100%)',
                boxShadow: '0 0 12px rgba(254, 240, 138, 0.95)'
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

const ORBIT_BERRY_STYLES = {
  hearts: {
    bg: 'linear-gradient(145deg, #FF9AA8 0%, #E54861 58%, #B91C3C 100%)',
    border: '#FFE4E6',
    glow: 'rgba(229, 72, 97, 0.72)'
  },
  diamonds: {
    bg: 'linear-gradient(145deg, #FFB3DA 0%, #D9468F 58%, #A21D60 100%)',
    border: '#FCE7F3',
    glow: 'rgba(217, 70, 143, 0.72)'
  },
  clubs: {
    bg: 'linear-gradient(145deg, #93C5FD 0%, #3B82F6 58%, #1D4ED8 100%)',
    border: '#E0F2FE',
    glow: 'rgba(59, 130, 246, 0.72)'
  },
  spades: {
    bg: 'linear-gradient(145deg, #C4B5FD 0%, #7C3AED 58%, #4C1D95 100%)',
    border: '#F3E8FF',
    glow: 'rgba(124, 58, 237, 0.72)'
  }
};

function OpponentOrbitingCards({ seat, isActiveTurn }) {
  const orbitSuits = Array.isArray(seat.orbitSuits) ? seat.orbitSuits : [];
  const count = Math.max(0, Math.min(8, Number(seat.cardCount) || orbitSuits.length || 0));
  if (count === 0) return null;

  const hasGoldenWild = Boolean(seat.hasGoldenWild || orbitSuits.includes('golden'));
  const hasGoldenSlot = orbitSuits.includes('golden');
  const fallbackGradient = buildGradientCss(seat.theme);
  const accentColor = seat.theme?.start || '#D98A4E';

  return (
    <div className="absolute left-1/2 top-1/2 w-[124px] h-[124px] pointer-events-none opponent-orbit-plane">
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          border: `1.5px dashed ${isActiveTurn ? '#2A9D8F' : hasGoldenWild ? '#FACC15' : accentColor}`,
          opacity: isActiveTurn || hasGoldenWild ? 0.84 : 0.45,
          boxShadow: isActiveTurn
            ? '0 0 18px rgba(42, 157, 143, 0.4)'
            : hasGoldenWild
              ? '0 0 20px rgba(250, 204, 21, 0.55), inset 0 0 12px rgba(254, 240, 138, 0.28)'
              : `0 0 12px ${accentColor}30`
        }}
      />

      <div
        className="absolute left-1/2 top-1/2 w-0 h-0 pointer-events-none opponent-orbit-ring"
        style={{ '--orbit-speed': isActiveTurn ? '9.5s' : '15.5s' }}
      >
        {Array.from({ length: count }).map((_, idx) => {
          const deg = (360 / count) * idx;
          const rawSuit = orbitSuits[idx] || null;
          const isGoldenCard =
            rawSuit === 'golden' || (hasGoldenWild && !hasGoldenSlot && idx === 0);
          const cardSuit = isGoldenCard ? null : rawSuit;
          const berryStyle = cardSuit ? ORBIT_BERRY_STYLES[cardSuit] : null;
          return (
            <div
              key={`${seat.seatIndex}-orb-${idx}`}
              className="absolute left-0 top-0 preserve-3d"
              style={{
                transform: `rotateZ(${deg}deg) translateY(62px) rotateX(-82deg)`
              }}
            >
              {isGoldenCard ? (
                <div
                  className="opponent-orbit-card-body -ml-[14px] -mt-[20px] w-[28px] h-[40px] rounded-[7px] border-2 border-[#FFFBEB] flex items-center justify-center relative"
                  style={{
                    animationDelay: `${idx * 0.25}s`,
                    background:
                      'linear-gradient(145deg, #FFFBEB 0%, #FDE047 36%, #F59E0B 78%, #B45309 100%)',
                    boxShadow:
                      '0 0 18px rgba(254, 240, 138, 0.98), 0 0 32px rgba(245, 158, 11, 0.8), 0 5px 12px rgba(92, 45, 12, 0.42)'
                  }}
                >
                  <div className="w-[21px] h-[33px] rounded-[4px] border border-white/90 bg-white/25 flex flex-col items-center justify-center gap-0.5">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M12 2L14.8 8.4L21.5 9.2L16.4 13.8L17.9 20.5L12 17L6.1 20.5L7.6 13.8L2.5 9.2L9.2 8.4L12 2Z"
                        fill="#FFFBEB"
                        stroke="#B45309"
                        strokeWidth="1.4"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="text-[6px] font-black tracking-tight text-[#78350F] leading-none">
                      WILD
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  className="opponent-orbit-card-body -ml-[12px] -mt-[17px] w-[24px] h-[34px] rounded-[6px] border flex items-center justify-center"
                  style={{
                    animationDelay: `${idx * 0.25}s`,
                    background: berryStyle ? berryStyle.bg : fallbackGradient,
                    borderColor: berryStyle ? berryStyle.border : 'rgba(255, 255, 255, 0.95)',
                    boxShadow: berryStyle
                      ? `0 0 11px ${berryStyle.glow}, 0 4px 9px rgba(59, 49, 43, 0.28)`
                      : isActiveTurn
                        ? '0 0 12px rgba(42, 157, 143, 0.75), 0 4px 10px rgba(59, 49, 43, 0.3)'
                        : `0 0 9px ${accentColor}65, 0 4px 8px rgba(59, 49, 43, 0.25)`
                  }}
                >
                  <div
                    className={`w-[17px] h-[27px] rounded-[4px] border flex items-center justify-center ${
                      berryStyle
                        ? 'border-white/80 bg-[#FFFDF9]/90'
                        : 'border-white/70 bg-white/15'
                    }`}
                  >
                    {cardSuit ? (
                      <BerryIcon suit={cardSuit} size={13} />
                    ) : (
                      <span className="w-2 h-2 rotate-45 bg-[#FFFDF9]/90 rounded-[1px]" />
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ActiveTurnHeadMotes({ theme }) {
  const cA = theme?.start || '#2A9D8F';
  const cB = theme?.end || '#FEF5D6';

  const orbitingMotes = [
    { r: '22px', dur: '2.7s', delay: '0s', size: 6, color: '#FFFFFF' },
    { r: '26px', dur: '3.4s', delay: '-0.8s', size: 5, color: cA },
    { r: '19px', dur: '3.0s', delay: '-1.5s', size: 5.5, color: cB },
    { r: '28px', dur: '3.8s', delay: '-2.1s', size: 4.5, color: '#FEF5D6' }
  ];

  const risingMotes = [
    { left: '24%', dur: '2.0s', delay: '0s', size: 4.5, color: cA },
    { left: '52%', dur: '2.4s', delay: '0.55s', size: 5, color: '#FFFFFF' },
    { left: '74%', dur: '2.1s', delay: '1.1s', size: 4, color: cB }
  ];

  return (
    <div
      className="relative w-14 h-7 -mb-1 pointer-events-none flex items-center justify-center"
      aria-hidden="true"
    >
      <div
        className="w-12 h-4 rounded-full opacity-70"
        style={{
          background: `radial-gradient(ellipse at center, #FFFFFF 0%, ${cA}99 42%, ${cA}26 70%, transparent 100%)`
        }}
      />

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

function TableStage3D({
  snapshot,
  myPlayerId,
  privateHand,
  discardHint,
  activeBerryStorm = null,
  activeRuneEvent = null,
  onDrawDeck,
  onTakeDiscard,
  onInspectSeat,
  peekSession = null,
  runeBusy = false,
  onSelectPeekTarget,
  seatEmotes = {},
  frostShatterBurst = false
}) {
  const parallaxRafRef = React.useRef(null);
  const parallaxTargetRef = React.useRef(null);
  const parallaxPendingRef = React.useRef({ x: '0deg', y: '0deg' });

  const handlePointerMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    parallaxTargetRef.current = e.currentTarget;
    parallaxPendingRef.current = {
      x: `${(-nx * 2).toFixed(2)}deg`,
      y: `${(-ny * 2).toFixed(2)}deg`
    };
    if (parallaxRafRef.current) return;
    parallaxRafRef.current = requestAnimationFrame(() => {
      parallaxRafRef.current = null;
      const el = parallaxTargetRef.current;
      if (!el) return;
      el.style.setProperty('--parallax-x', parallaxPendingRef.current.x);
      el.style.setProperty('--parallax-y', parallaxPendingRef.current.y);
    });
  };

  const handlePointerLeave = (e) => {
    if (parallaxRafRef.current) {
      cancelAnimationFrame(parallaxRafRef.current);
      parallaxRafRef.current = null;
    }
    const el = e?.currentTarget || parallaxTargetRef.current;
    if (el) {
      el.style.setProperty('--parallax-x', '0deg');
      el.style.setProperty('--parallax-y', '0deg');
    }
  };

  const deckCount = snapshot?.deckCount ?? 57;
  const deckPrismHeight = Math.max(10, Math.round((deckCount / 57) * 36));
  const discardCount = snapshot?.discardCount ?? 0;
  const discardPrismHeight = Math.max(10, Math.min(24, 10 + Math.round(discardCount * 0.7)));
  const discardTop = snapshot?.discardTop || null;
  const isFinalStretch = Boolean(snapshot?.status === 'playing' && deckCount <= 12);
  const isDiscardVeiled = Boolean(snapshot?.tableTraps?.sporeVeil || discardTop?.hidden);
  const isDiscardFrozen = Boolean(snapshot?.tableTraps?.frostSeal);
  const discardSuit = discardTop && !isDiscardVeiled && discardTop.suit ? SUIT_META[discardTop.suit] || SUIT_META.hearts : null;

  const seats = snapshot?.seats || [];
  const status = snapshot?.status || 'waiting';
  const countdownSec = snapshot?.countdownSec;
  const duel = snapshot?.duel || null;

  const canDrawDeck = Boolean(privateHand?.canDrawDeck);
  const canTakeDiscard = Boolean(privateHand?.canTakeDiscard);
  const myHasGoldenWild = Boolean(privateHand?.cards?.some((c) => c?.rank === 'WILD' || c?.type === 'golden_wild'));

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

  const [deckBouncePulse, setDeckBouncePulse] = useState(false);
  const [discardRippleColor, setDiscardRippleColor] = useState(null);

  useEffect(() => {
    const act = snapshot?.lastAction;
    if (!act?.type) return undefined;
    if (act.type === 'draw_deck' || act.type === 'deal') {
      setDeckBouncePulse(true);
      const t = setTimeout(() => setDeckBouncePulse(false), 340);
      return () => clearTimeout(t);
    }
    if (act.type === 'discard' && act.card) {
      const sMeta = SUIT_META[act.card.suit] || SUIT_META.hearts;
      setDiscardRippleColor(sMeta.color);
      const t = setTimeout(() => setDiscardRippleColor(null), 540);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [snapshot?.lastAction?.id, snapshot?.lastAction?.at, snapshot?.lastAction?.type]);

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`stage-viewport relative z-10 w-full h-full flex items-center justify-center overflow-hidden touch-manipulation ${
        status === 'playing' ? 'stage-playing-layout' : ''
      }`}
    >
      <div className="stage-board-3d castle-table-root relative w-[490px] h-[490px] sm:w-[510px] sm:h-[510px] md:w-[560px] md:h-[560px] shrink-0">
        <div className="board-ambient-shadow-round absolute -inset-8 pointer-events-none" />

        <div className={`ceramic-slab-round relative w-full h-full preserve-3d transition-shadow duration-500 ${duel ? 'duel-table-radiance' : isFinalStretch ? 'final-stretch-table' : ''}`}>
          <CastleTableStructure />

          <div
            className="absolute inset-6 rounded-full border border-[#E5D3B8] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 38% 34%, rgba(255, 253, 249, 0.94), rgba(247, 241, 232, 0.96) 66%, rgba(238, 229, 216, 0.92))',
              boxShadow: 'inset 0 6px 22px rgba(91, 77, 66, 0.08)',
              transform: 'translateZ(0.2px)'
            }}
          />

          {/* ลายสลักเวทมนตร์บนหน้าโต๊ะเซรามิก (Carved Filigree Mandala — แยกแสงนูนใน SVG แทน CSS filter) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 400"
            className="table-carved-filigree absolute inset-6 w-[calc(100%-3rem)] h-[calc(100%-3rem)] pointer-events-none"
            style={{ transform: 'translateZ(0.45px)' }}
          >
            <defs>
              <linearGradient id="tableCarveGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#B88746" stopOpacity="0.46" />
                <stop offset="50%" stopColor="#E6C78A" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#8C6239" stopOpacity="0.44" />
              </linearGradient>
            </defs>
            <g transform="translate(0, 1.2)" fill="none" stroke="#FFFFFF" strokeOpacity="0.58">
              <circle cx="200" cy="200" r="186" strokeWidth="2.2" />
              <circle cx="200" cy="200" r="142" strokeWidth="1.2" />
              <circle cx="200" cy="200" r="96" strokeWidth="1" />
            </g>
            <circle cx="200" cy="200" r="186" fill="none" stroke="url(#tableCarveGold)" strokeWidth="2.4" />
            <circle cx="200" cy="200" r="176" fill="none" stroke="#9C7A54" strokeWidth="1" strokeDasharray="6 6" strokeOpacity="0.42" />
            <circle cx="200" cy="200" r="142" fill="none" stroke="url(#tableCarveGold)" strokeWidth="1.4" />
            <circle cx="200" cy="200" r="96" fill="none" stroke="#B88746" strokeWidth="1.2" strokeOpacity="0.32" />
            <g stroke="url(#tableCarveGold)" strokeWidth="1.3" fill="none">
              <path d="M200 18 L210 56 L200 68 L190 56 Z" />
              <path d="M200 382 L210 344 L200 332 L190 344 Z" />
              <path d="M18 200 L56 190 L68 200 L56 210 Z" />
              <path d="M382 200 L344 190 L332 200 L344 210 Z" />
              <path d="M72 72 L100 90 L90 100 Z" />
              <path d="M328 72 L300 90 L310 100 Z" />
              <path d="M72 328 L100 310 L90 300 Z" />
              <path d="M328 328 L300 310 L310 300 Z" />
            </g>
            <g stroke="#B88746" strokeWidth="1" strokeOpacity="0.28" fill="none">
              <path d="M90 150 Q200 95 310 150" />
              <path d="M90 250 Q200 305 310 250" />
              <path d="M150 90 Q95 200 150 310" />
              <path d="M250 90 Q305 200 250 310" />
            </g>
          </svg>

          {/* โทนสีบรรยากาศพื้นโต๊ะจางๆ ตามชนิดเบอร์รี่ใบล่าสุด + ออร่าโค้งสุดท้าย */}
          {status === 'playing' && discardSuit && !duel && (
            <div
              aria-hidden="true"
              className="table-discard-mood-tint absolute inset-6 rounded-full pointer-events-none transition-all duration-700"
              style={{
                background: `radial-gradient(circle at 50% 48%, ${discardSuit.color}16 0%, ${discardSuit.sparkColor}0e 46%, transparent 74%)`,
                transform: 'translateZ(0.7px)'
              }}
            />
          )}

          {/* แสงสว่างวาบเฉพาะพื้นโต๊ะตอนดวลเวท ไม่ยุบ 3D ของตัวละคร */}
          {duel && (
            <div
              className="duel-table-floor-flash absolute inset-4 rounded-full pointer-events-none"
              style={{ transform: 'translateZ(0.9px)' }}
            />
          )}

          {/* วงพายุหมุนเฉพาะพื้นโต๊ะตอนเกิดพายุเบอร์รี่ 3 เทิร์นติด */}
          {activeBerryStorm && (() => {
            const stormMeta = SUIT_META[activeBerryStorm.suit] || SUIT_META.hearts;
            return (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-5"
                style={{ transform: 'translateZ(1.05px)' }}
              >
                <div
                  className="storm-table-floor-vortex w-full h-full rounded-full"
                  style={{
                    background: `conic-gradient(from 0deg, transparent 0deg, ${stormMeta.sparkColor}55 75deg, transparent 150deg, ${stormMeta.color}48 240deg, transparent 360deg)`,
                    border: `2px dashed ${stormMeta.color}66`
                  }}
                />
              </div>
            );
          })()}

          {/* วงเวียนทอง-มรกต หรือ วังวนหลุมดำบนพื้นโต๊ะตอนรูนทำงาน (ไม่ยุบ 3D ของตัวละคร) */}
          {activeRuneEvent?.type === 'carousel' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4"
              style={{ transform: 'translateZ(1.15px)' }}
            >
              <div className="rune-carousel-floor-ring w-full h-full rounded-full" />
            </div>
          )}
          {activeRuneEvent?.type === 'black_hole' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-6"
              style={{ transform: 'translateZ(1.2px)' }}
            >
              <div className="rune-blackhole-floor-vortex w-full h-full rounded-full" />
            </div>
          )}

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
            style={{ transform: 'translateZ(1.3px)' }}
          />

          {/* ป้ายและวงแหวนแจ้งทิศทางเทิร์นเมื่อโดน ⏳ นาฬิกาทรายย้อนกระแส */}
          {status === 'playing' && snapshot?.turnDirection === -1 && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[21%]"
                style={{ transform: 'translateZ(1.45px)' }}
              >
                <div className="chrono-reverse-table-ring w-full h-full rounded-full" />
              </div>
              {/* ป้ายทิศทาง: หัน billboard ให้ตั้งตรงหน้าจอ ไม่เอียงตามระนาบโต๊ะ 45° */}
              <div
                className="pointer-events-none absolute left-[25.5%] top-[25.5%] z-20 preserve-3d"
                style={{ transform: 'translate(-50%, -50%) translateZ(16px)' }}
              >
                <div className="billboard-upright chrono-reverse-badge px-2.5 py-0.5 rounded-full bg-[#451A03]/90 border border-[#FEF08A] text-[#FEF08A] text-[9.5px] font-black shadow-[0_0_16px_rgba(245,158,11,0.75)] whitespace-nowrap">
                  ⏳ ↺ ทวนเข็มนาฬิกา
                </div>
              </div>
            </>
          )}

          {/* วงแหวนมหาเวท 2 ชั้นบนหน้าโต๊ะ 3D */}
          <PersistentTabletopMagicRing tableRing={snapshot?.tableRing} />

          {status === 'starting' && countdownSec && (
            <div
              className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d z-20"
              style={{ transform: 'translate(-50%, -50%) translateZ(92px)' }}
            >
              <div className="billboard-upright flex flex-col items-center">
                <div className="w-20 h-20 rounded-full bg-[#FFFDF9]/95 border-4 border-[#D98A4E] shadow-2xl flex flex-col items-center justify-center animate-bounce">
                  <span className="text-[10px] font-bold text-[#7D6C5E] leading-none">แจกการ์ดใน</span>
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
              left: '36%',
              top: '60%',
              transform: 'translate(-50%, -50%) translateZ(10px)'
            }}
          >
            <div
              aria-hidden="true"
              className="table-pile-pedestal pointer-events-none absolute -inset-2.5 rounded-[18px]"
              style={{ transform: 'translateZ(-2px)' }}
            />
            {isFinalStretch && (
              <div
                aria-hidden="true"
                className="final-stretch-deck-pulse pointer-events-none absolute -inset-2.5 rounded-[18px]"
                style={{ transform: 'translateZ(1px)' }}
              />
            )}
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
                  ? 'linear-gradient(145deg, #F2A154 0%, #E07A5F 52%, #D49A2A 100%)'
                  : 'linear-gradient(145deg, #6E58A6 0%, #8E6BB8 54%, #B8749E 100%)'
              }
              sideColor="#E6D6C0"
              borderRadius={14}
              onClick={onDrawDeck}
              title={canDrawDeck ? 'กดเพื่อจั่วการ์ด 1 ใบจากกองกลาง' : 'กองจั่วกลาง'}
              className={`${canDrawDeck ? 'ring-4 ring-[#FDECD8] rounded-[14px]' : ''} ${deckBouncePulse ? 'deck-pile-bounce' : ''}`.trim()}
            >
              <div
                data-vfx-anchor="deck"
                className="relative w-[62px] h-[88px] rounded-[10px] border border-white/65 bg-white/15 flex flex-col items-center justify-center text-white overflow-visible"
              >
                <Layers className="w-5 h-5 mb-1 drop-shadow-sm" />
                <span className="text-[10px] font-bold tracking-wider">กองจั่ว</span>
                <span className="text-xl font-extrabold leading-none mt-0.5">{deckCount}</span>

                {/* 🍯 กับดักน้ำผึ้งสุดเหนียวเกาะบนกองจั่ว — ทุกคนเห็นชัดว่าวางยาเบอร์รี่ชนิดไหน */}
                {snapshot?.tableTraps?.stickyHoney && (() => {
                  const hTrap = snapshot.tableTraps.stickyHoney;
                  const hSuit = SUIT_META[hTrap.suit] || SUIT_META.hearts;
                  return (
                    <div
                      title={`กับดักน้ำผึ้งสุดเหนียว (${hSuit.name})`}
                      className="pointer-events-none absolute -inset-2 z-20 rounded-[13px] overflow-visible"
                    >
                      <svg
                        viewBox="0 0 100 44"
                        preserveAspectRatio="none"
                        className="honey-trap-drip w-full h-9 drop-shadow-[0_3px_6px_rgba(120,53,15,0.45)]"
                      >
                        <path
                          d="M0 0 H100 V15 C91 15 90 36 82 36 C74 36 73 16 64 16 C55 16 54 41 46 41 C37 41 36 17 28 17 C20 17 19 32 12 32 C6 32 5 15 0 15 Z"
                          fill={hSuit.color}
                          fillOpacity="0.88"
                        />
                        <path
                          d="M0 0 H100 V10 C90 10 88 24 82 24 C75 24 73 12 64 12 C56 12 53 28 46 28 C38 28 36 12 28 12 C21 12 18 22 12 22 C7 22 5 10 0 10 Z"
                          fill="#FDE047"
                          fillOpacity="0.65"
                        />
                      </svg>
                      <div
                        className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full border border-[#FEF08A] shadow-lg flex items-center gap-0.5 whitespace-nowrap"
                        style={{ background: `linear-gradient(135deg, #D97706, ${hSuit.color})` }}
                      >
                        <span className="text-[10px] leading-none">🍯</span>
                        <BerryIcon suit={hTrap.suit} size={13} className="drop-shadow-sm" />
                      </div>
                    </div>
                  );
                })()}

                {/* 🧪 กับดักน้ำยากรดกัดกร่อนบนกองจั่ว (ควันพิษมรกต + ฟองกรดลอยปุดๆ) */}
                {snapshot?.tableTraps?.acidDeck && (
                  <div
                    title="กับดักน้ำยากรดบนกองจั่ว"
                    className="pointer-events-none absolute -inset-2 z-20 rounded-[13px] border-2 border-[#A3E635] overflow-visible"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 62%, rgba(163, 230, 53, 0.56) 0%, rgba(22, 163, 74, 0.36) 58%, transparent 100%)',
                      boxShadow: '0 0 20px rgba(132, 204, 22, 0.88), inset 0 0 14px rgba(190, 242, 100, 0.72)'
                    }}
                  >
                    {/* ควันพิษสีเขียวมรกตลอยคลุ้งขึ้นต่อเนื่อง */}
                    <span className="acid-fume-plume absolute top-1 left-0 w-10 h-10 rounded-full" style={{ '--fume-dx': '-7px', animationDelay: '0s' }} />
                    <span className="acid-fume-plume absolute -top-1 left-1/2 -ml-6 w-12 h-12 rounded-full" style={{ '--fume-dx': '4px', animationDelay: '0.75s' }} />
                    <span className="acid-fume-plume absolute top-2 right-0 w-9 h-9 rounded-full" style={{ '--fume-dx': '8px', animationDelay: '1.45s' }} />

                    {/* ฟองเดือดผุดพองบนผิวแอ่งกรด */}
                    <span className="acid-surface-boil absolute bottom-6 left-4 w-3 h-3 rounded-full" style={{ animationDelay: '0.15s' }} />
                    <span className="acid-surface-boil absolute bottom-4 right-4 w-2.5 h-2.5 rounded-full" style={{ animationDelay: '0.85s' }} />

                    {/* ฟองกรดมันเงาลอยส่ายปุดๆ แตกหลายขนาด */}
                    <span className="acid-bubble-dot absolute bottom-3 left-2 w-3 h-3 rounded-full" style={{ '--bub-dx': '-5px', animationDelay: '0s', animationDuration: '1.55s' }} />
                    <span className="acid-bubble-dot absolute bottom-6 right-2.5 w-2.5 h-2.5 rounded-full" style={{ '--bub-dx': '6px', animationDelay: '0.32s', animationDuration: '1.35s' }} />
                    <span className="acid-bubble-dot absolute bottom-2 left-1/2 -ml-1 w-2 h-2 rounded-full" style={{ '--bub-dx': '-3px', animationDelay: '0.68s', animationDuration: '1.45s' }} />
                    <span className="acid-bubble-dot absolute bottom-8 left-5 w-1.5 h-1.5 rounded-full" style={{ '--bub-dx': '4px', animationDelay: '0.96s', animationDuration: '1.2s' }} />
                    <span className="acid-bubble-dot absolute bottom-4 right-6 w-2 h-2 rounded-full" style={{ '--bub-dx': '-4px', animationDelay: '1.22s', animationDuration: '1.6s' }} />
                    <span className="acid-bubble-dot absolute bottom-10 right-3 w-1.5 h-1.5 rounded-full" style={{ '--bub-dx': '5px', animationDelay: '0.52s', animationDuration: '1.28s' }} />

                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-[#14532D]/95 border border-[#BEF264] text-[#ECFCCB] text-[9px] font-black whitespace-nowrap shadow-md">
                      🧪 กรด!
                    </div>
                  </div>
                )}
              </div>
            </Css3DPrism>

            <div
              className="absolute left-1/2 top-[calc(100%+10px)] pointer-events-none"
              style={{ transform: 'translate(-50%, 0) translateZ(1px)' }}
            >
              <div
                className={`table-flat-plaque px-3 py-1 rounded-xl border border-white shadow-md whitespace-nowrap text-[11px] font-extrabold flex items-center gap-1 ${
                  canDrawDeck
                    ? 'bg-[#D98A4E] text-white table-flat-plaque-glow'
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

          {/* แท่นการ์ดทิ้งล่าสุด 3D Prism */}
          <div
            className="absolute preserve-3d"
            style={{
              left: '60%',
              top: '36%',
              transform: 'translate(-50%, -50%) translateZ(10px)'
            }}
          >
            {/* 🌪️ สัญญาณเตือนพายุเบอร์รี่ 2/3 รอบกองทิ้ง 3D (อีกใบเดียวพายุลง) */}
            {status === 'playing' &&
              snapshot?.berryStreak?.count >= 2 &&
              snapshot?.berryStreak?.suit &&
              (() => {
                const stormPreVortexSuit = SUIT_META[snapshot.berryStreak.suit] || SUIT_META.hearts;
                return (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-9 preserve-3d"
                    style={{
                      transform: 'translateZ(3px)',
                      '--vortex-a': stormPreVortexSuit.color,
                      '--vortex-b': stormPreVortexSuit.sparkColor
                    }}
                  >
                    <div className="storm-pre-vortex-outer absolute inset-0 rounded-full" />
                    <div className="storm-pre-vortex-inner absolute inset-3 rounded-full" />
                    <span className="storm-pre-vortex-mote absolute top-1 left-1/2 w-2 h-2 rounded-full" style={{ animationDelay: '0s' }} />
                    <span className="storm-pre-vortex-mote absolute bottom-2 left-3 w-1.5 h-1.5 rounded-full" style={{ animationDelay: '0.45s' }} />
                    <span className="storm-pre-vortex-mote absolute top-4 right-2 w-2 h-2 rounded-full" style={{ animationDelay: '0.9s' }} />
                    <span className="storm-pre-vortex-mote absolute bottom-3 right-4 w-1.5 h-1.5 rounded-full" style={{ animationDelay: '1.35s' }} />
                    <div
                      className="absolute -top-4 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full border border-white/90 text-white text-[9px] font-black tracking-tight whitespace-nowrap shadow-lg animate-pulse"
                      style={{
                        background: `linear-gradient(90deg, ${stormPreVortexSuit.color}, ${stormPreVortexSuit.darkColor || stormPreVortexSuit.color})`,
                        boxShadow: `0 0 14px ${stormPreVortexSuit.color}aa`
                      }}
                    >
                      🌪️ พายุ{stormPreVortexSuit.name} {snapshot.berryStreak.count}/3!
                    </div>
                  </div>
                );
              })()}

            {/* ✨ กองทิ้งกระซิบเรียกคู่ (Discard Match Whisper) เมื่อเข้าคู่กับไพ่ในมือเรา */}
            {canTakeDiscard && (discardHint?.makesPair || discardHint?.canKnockWithIt) && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-5 rounded-[26px]"
                style={{
                  transform: 'translateZ(4px)',
                  '--whisper-a': discardHint?.canKnockWithIt ? '#F59E0B' : '#2A9D8F',
                  '--whisper-b': discardHint?.canKnockWithIt ? '#FEF08A' : '#99F6E4'
                }}
              >
                <div className="discard-whisper-ring absolute inset-0 rounded-[26px]" />
                <div className="discard-whisper-ring discard-whisper-ring-delay absolute inset-1.5 rounded-[22px]" />
              </div>
            )}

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

            <div
              aria-hidden="true"
              className="table-pile-pedestal pointer-events-none absolute -inset-2.5 rounded-[18px]"
              style={{ transform: 'translateZ(-2px)' }}
            />
            <Css3DPrism
              width={78}
              length={106}
              height={discardPrismHeight}
              topBackground={
                discardSuit
                  ? discardSuit.cardBg
                  : 'linear-gradient(155deg, #FBF2E4 0%, #EFE0CA 100%)'
              }
              sideColor={discardSuit ? discardSuit.shadowRim : '#D8C3A8'}
              borderRadius={14}
              onClick={onTakeDiscard}
              title={canTakeDiscard ? 'กดเพื่อเก็บการ์ดใบล่าสุดขึ้นมือ' : 'กองการ์ดทิ้งล่าสุด'}
              className={
                canTakeDiscard
                  ? discardHint?.canKnockWithIt
                    ? 'ring-4 ring-[#D49A2A] rounded-[14px]'
                    : 'ring-4 ring-[#2A9D8F] rounded-[14px]'
                  : ''
              }
            >
              <div data-vfx-anchor="discard" className="relative w-full h-full rounded-[14px]">
                {discardRippleColor && (
                  <span
                    aria-hidden="true"
                    className="discard-pile-ripple-ring pointer-events-none absolute -inset-3 z-20 rounded-[20px]"
                    style={{
                      borderColor: discardRippleColor,
                      boxShadow: `0 0 20px ${discardRippleColor}88`
                    }}
                  />
                )}
                {/* 🍄 หมอกสปอร์สีม่วงคลุมกองทิ้ง 2 เทิร์น (ไอดอกเห็ดลอยคลุ้ง + ละอองสปอร์เรืองแสง) */}
                {isDiscardVeiled && (
                  <div
                    title="หมอกสปอร์พรางกองทิ้ง: บังหน้าไพ่กองทิ้ง"
                    className="spore-veil-fog-overlay pointer-events-none absolute -inset-2 z-[32] rounded-[18px] border-2 border-[#E879F9] flex flex-col items-center justify-center overflow-visible"
                  >
                    {/* ไอดอกเห็ดสีม่วง-ชมพูคลุ้งลอยขึ้นต่อเนื่องเหนือหน้ากอง */}
                    <span className="spore-fume-wisp absolute top-2 -left-2 w-12 h-12 rounded-full" style={{ '--wisp-dx': '-10px', animationDelay: '0s' }} />
                    <span className="spore-fume-wisp absolute -top-1 left-1/2 -ml-7 w-14 h-14 rounded-full" style={{ '--wisp-dx': '6px', animationDelay: '0.65s' }} />
                    <span className="spore-fume-wisp absolute top-3 -right-2 w-11 h-11 rounded-full" style={{ '--wisp-dx': '10px', animationDelay: '1.3s' }} />
                    <span className="spore-fume-wisp absolute bottom-4 left-3 w-12 h-12 rounded-full" style={{ '--wisp-dx': '-6px', animationDelay: '1.95s' }} />

                    {/* ละอองเกสรสปอร์เรืองแสงลอยเอื่อยขึ้นจากกอง */}
                    <span className="spore-mote-rise absolute bottom-5 left-2.5 w-2 h-2 rounded-full" style={{ '--mote-dx': '-7px', animationDelay: '0.1s' }} />
                    <span className="spore-mote-rise absolute bottom-8 right-2.5 w-1.5 h-1.5 rounded-full" style={{ '--mote-dx': '8px', animationDelay: '0.55s' }} />
                    <span className="spore-mote-rise absolute bottom-4 left-1/2 w-2 h-2 rounded-full" style={{ '--mote-dx': '-4px', animationDelay: '1.05s' }} />
                    <span className="spore-mote-rise absolute top-6 left-4 w-1.5 h-1.5 rounded-full" style={{ '--mote-dx': '6px', animationDelay: '1.5s' }} />
                    <span className="spore-mote-rise absolute top-7 right-4 w-2 h-2 rounded-full" style={{ '--mote-dx': '-6px', animationDelay: '1.85s' }} />

                    {/* ก้อนหมอกฟูเกาะรอบขอบกอง */}
                    <span className="spore-cloud-puff absolute -top-2.5 -left-2.5 w-8 h-8 rounded-full" />
                    <span className="spore-cloud-puff absolute -bottom-2.5 -right-2.5 w-9 h-9 rounded-full" style={{ animationDelay: '0.6s' }} />
                    <span className="spore-cloud-puff absolute top-5 -right-3 w-7 h-7 rounded-full" style={{ animationDelay: '1.1s' }} />
                    <span className="spore-cloud-puff absolute bottom-4 -left-3 w-7 h-7 rounded-full" style={{ animationDelay: '1.55s' }} />

                    <span
                      className="relative z-10 text-2xl font-black text-[#FAF5FF]"
                      style={{ textShadow: '0 0 12px rgba(232,121,249,0.95), 0 1px 2px rgba(59,7,100,0.85)' }}
                    >
                      ?
                    </span>
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full bg-[#4C1D95]/95 border border-[#F5D0FE] text-[#FAF5FF] text-[8.5px] font-black whitespace-nowrap shadow-md">
                      🍄 หมอกสปอร์ ({snapshot?.tableTraps?.sporeVeil?.remainingTurns || 1} ตา)
                    </div>
                  </div>
                )}

                {/* ❄️ ตราผนึกน้ำแข็งหุ้มกองทิ้ง 1 เทิร์น (ห้ามเก็บกองทิ้ง) */}
                {isDiscardFrozen && (
                  <div
                    title="ตราผนึกน้ำแข็ง: ล็อกกองทิ้ง 1 เทิร์น ห้ามเก็บ"
                    className="frost-seal-crystal-overlay pointer-events-none absolute -inset-1.5 z-[34] rounded-[16px] border-2 border-[#BAE6FD] flex items-center justify-center"
                  >
                    <svg viewBox="0 0 80 108" className="w-full h-full opacity-75">
                      <path d="M10 18 L34 44 L16 74 M68 22 L44 52 L66 88 M34 44 L44 52" stroke="#E0F2FE" strokeWidth="2.2" fill="none" strokeLinecap="round" />
                    </svg>
                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-[#0C4A6E]/95 border border-[#BAE6FD] text-[#E0F2FE] text-[8.5px] font-black whitespace-nowrap shadow-md">
                      ❄️ ผนึกน้ำแข็ง!
                    </div>
                  </div>
                )}

                {/* ❄️💥 เอฟเฟกต์ผลึกน้ำแข็งแตกกระจายตอนคลายผนึก */}
                {frostShatterBurst && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[38]">
                    {[
                      { dx: '-34px', dy: '-26px', rot: '-42deg' },
                      { dx: '34px', dy: '-22px', rot: '38deg' },
                      { dx: '-32px', dy: '28px', rot: '-65deg' },
                      { dx: '36px', dy: '26px', rot: '54deg' },
                      { dx: '0px', dy: '-40px', rot: '18deg' },
                      { dx: '4px', dy: '38px', rot: '-24deg' }
                    ].map((sh, sIdx) => (
                      <span
                        key={`fsh-${sIdx}`}
                        className="frost-shard-fly absolute left-1/2 top-1/2 w-3.5 h-3.5"
                        style={{ '--sh-dx': sh.dx, '--sh-dy': sh.dy, '--sh-rot': sh.rot }}
                      />
                    ))}
                  </div>
                )}

                {/* 🧪 กับดักน้ำยากรดกัดกร่อนบนกองทิ้ง (ควันพิษมรกต + ฟองกรดลอยปุดๆ) */}
                {snapshot?.tableTraps?.acidDiscard && (
                  <div
                    title="กับดักน้ำยากรดบนกองทิ้ง"
                    className="pointer-events-none absolute -inset-1 z-30 rounded-[14px] border-2 border-[#A3E635] overflow-visible"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 60%, rgba(163, 230, 53, 0.54) 0%, rgba(16, 185, 129, 0.36) 58%, transparent 100%)',
                      boxShadow: '0 0 20px rgba(132, 204, 22, 0.88), inset 0 0 14px rgba(190, 242, 100, 0.68)'
                    }}
                  >
                    {/* ควันพิษสีเขียวมรกตลอยคลุ้งขึ้นต่อเนื่อง */}
                    <span className="acid-fume-plume absolute top-1 -left-1 w-10 h-10 rounded-full" style={{ '--fume-dx': '-7px', animationDelay: '0.1s' }} />
                    <span className="acid-fume-plume absolute -top-1 left-1/2 -ml-6 w-12 h-12 rounded-full" style={{ '--fume-dx': '5px', animationDelay: '0.85s' }} />
                    <span className="acid-fume-plume absolute top-2 -right-1 w-9 h-9 rounded-full" style={{ '--fume-dx': '8px', animationDelay: '1.55s' }} />

                    {/* ฟองเดือดผุดพองบนผิวแอ่งกรด */}
                    <span className="acid-surface-boil absolute bottom-6 left-3.5 w-3 h-3 rounded-full" style={{ animationDelay: '0.25s' }} />
                    <span className="acid-surface-boil absolute bottom-4 right-3.5 w-2.5 h-2.5 rounded-full" style={{ animationDelay: '0.95s' }} />

                    {/* ฟองกรดมันเงาลอยส่ายปุดๆ แตกหลายขนาด */}
                    <span className="acid-bubble-dot absolute bottom-3 left-2.5 w-3 h-3 rounded-full" style={{ '--bub-dx': '-5px', animationDelay: '0s', animationDuration: '1.5s' }} />
                    <span className="acid-bubble-dot absolute bottom-5 right-3 w-2.5 h-2.5 rounded-full" style={{ '--bub-dx': '6px', animationDelay: '0.38s', animationDuration: '1.35s' }} />
                    <span className="acid-bubble-dot absolute bottom-2 left-1/2 -ml-1 w-2 h-2 rounded-full" style={{ '--bub-dx': '-3px', animationDelay: '0.72s', animationDuration: '1.45s' }} />
                    <span className="acid-bubble-dot absolute bottom-8 left-5 w-1.5 h-1.5 rounded-full" style={{ '--bub-dx': '4px', animationDelay: '1.02s', animationDuration: '1.2s' }} />
                    <span className="acid-bubble-dot absolute bottom-4 right-6 w-2 h-2 rounded-full" style={{ '--bub-dx': '-4px', animationDelay: '1.28s', animationDuration: '1.6s' }} />
                    <span className="acid-bubble-dot absolute bottom-10 right-3.5 w-1.5 h-1.5 rounded-full" style={{ '--bub-dx': '5px', animationDelay: '0.58s', animationDuration: '1.25s' }} />

                    <div
                      className={`absolute left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full bg-[#064E3B]/95 border border-[#BEF264] text-[#ECFCCB] text-[9px] font-black whitespace-nowrap shadow-md ${
                        isDiscardVeiled ? '-top-8' : '-top-3'
                      }`}
                    >
                      🧪 กรด!
                    </div>
                  </div>
                )}
                {/* ลำแสงประกอบการ์ดตรงองศา 3D Isometric ของแท่นการ์ดทิ้ง */}
                {discardTop && discardSuit && snapshot?.lastAction?.type === 'discard' && (
                  <CardLightAssembly
                    key={`discard-asm-${snapshot.lastAction.id || discardCount}`}
                    colorA={discardSuit.color}
                    colorB={discardSuit.sparkColor}
                    delay="0.22s"
                  />
                )}

                <AnimatePresence initial={false}>
                  {discardTop && discardSuit ? (
                    <motion.div
                      key={`${discardTop.id}-${discardCount}`}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1, transition: { duration: 0.18, delay: 0.12, ease: 'easeOut' } }}
                      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.14, delay: 0, ease: 'easeIn' } }}
                      className="absolute inset-0 w-full h-full px-1.5 py-1.5 flex flex-col justify-between select-none rounded-[14px] border-2 overflow-hidden"
                      style={{ borderColor: discardSuit.borderColor }}
                    >
                      <div className="flex items-center justify-between leading-none">
                        <span className="font-black text-[15px] tracking-tighter" style={{ color: discardSuit.color }}>
                          {discardTop.rank}
                        </span>
                        <BerryIcon suit={discardTop.suit} size={12} />
                      </div>

                      <div className="flex flex-col items-center justify-center my-auto gap-0.5 min-w-0">
                        <BerryIcon suit={discardTop.suit} size={34} className="shrink-0" />
                        <span
                          className="text-[7.5px] font-extrabold leading-[1.4] py-[1px] tracking-tight whitespace-nowrap max-w-full text-center"
                          style={{ color: discardSuit.darkColor }}
                        >
                          {discardSuit.name}
                        </span>
                      </div>

                      <div className="flex items-center justify-end leading-none">
                        <span className="font-black text-xs tracking-tighter" style={{ color: discardSuit.color }}>
                          {discardTop.rank}
                        </span>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="empty-discard"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { duration: 0.16 } }}
                      exit={{ opacity: 0, transition: { duration: 0.12 } }}
                      className="absolute inset-0 w-full h-full flex items-center justify-center"
                    >
                      <div className="w-[62px] h-[88px] rounded-[10px] border-2 border-dashed border-[#DFD2BE] flex flex-col items-center justify-center text-[#8C7A6B]">
                        <Sparkles className="w-4 h-4 mb-1 text-[#2A9D8F]" />
                        <span className="text-[10px] font-semibold">รอการ์ดทิ้ง</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Css3DPrism>

            <div
              className="absolute left-1/2 top-[calc(100%+7px)] pointer-events-none"
              style={{ transform: 'translate(-44%, 0) translateZ(1px)' }}
            >
              <div
                className={`table-flat-plaque px-3 py-1 rounded-xl border border-white shadow-md whitespace-nowrap text-[11px] font-extrabold flex items-center gap-1.5 ${
                  canTakeDiscard
                    ? discardHint?.canKnockWithIt
                      ? 'bg-[#D49A2A] text-white table-flat-plaque-glow'
                      : 'text-white table-flat-plaque-glow'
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
                    {isDiscardVeiled || !discardTop.suit ? (
                      <span className="text-[10px] leading-none" aria-label="หมอกสปอร์">🍄</span>
                    ) : (
                      <BerryIcon suit={discardTop.suit} size={13} />
                    )}
                  </span>
                )}
                {canTakeDiscard ? (
                  discardHint?.canKnockWithIt ? (
                    <span>✨ เก็บใบนี้แล้วน็อก!</span>
                  ) : (
                    <span>{isDiscardVeiled ? '🍄 เก็บใบปริศนา' : `แตะเก็บ ${discardTop?.rank}`}</span>
                  )
                ) : (
                  <span>
                    การ์ดทิ้งล่าสุด{discardCount > 0 ? ` (${discardCount})` : ''}
                    {snapshot?.berryStreak?.count >= 2 && snapshot?.berryStreak?.suit
                      ? ` • 🌪️ ${snapshot.berryStreak.count}/3`
                      : ''}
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

            const isPeekTarget = Boolean(
              peekSession?.stage === 'choosing_target' &&
                seat.occupied &&
                !isMe &&
                (peekSession.targets || []).some((t) => t.seatIndex === seat.seatIndex)
            );

            return (
              <div
                key={key}
                data-seat-index={seat.occupied ? seat.seatIndex : undefined}
                onClick={() => {
                  if (isPeekTarget && !runeBusy) {
                    playCeramicTap();
                    onSelectPeekTarget?.(seat.seatIndex);
                    return;
                  }
                  onInspectSeat?.(seat, isMe);
                }}
                className="absolute preserve-3d cursor-pointer group transition-all duration-700 ease-out"
                style={{
                  left: slot.left,
                  top: slot.top,
                  transform: 'translate(-50%, -50%) translateZ(2px)'
                }}
              >
                {seat.occupied && (
                  <div
                    data-seat-orbit={seat.seatIndex}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78px] h-[102px] pointer-events-none"
                    style={{ transform: 'translate(-50%, -50%) translateZ(56px)' }}
                  />
                )}

                {status === 'playing' && seat.occupied && !isMe && (
                  <OpponentOrbitingCards seat={seat} isActiveTurn={isActiveTurn} />
                )}

                {status === 'playing' &&
                  seat.occupied &&
                  isMe &&
                  (myHasGoldenWild || Boolean(seat.hasGoldenWild)) && (
                    <GoldenWildOrbit />
                  )}

                {(isMe ||
                  isActiveTurn ||
                  isDuelingSeat ||
                  (seat.occupied && seat.ready && status !== 'playing')) && (
                  <div
                    className={`absolute -inset-4 rounded-full pointer-events-none transition-opacity duration-300 ${
                      isActiveTurn || isDuelingSeat ? 'opacity-85 animate-pulse' : 'opacity-55'
                    }`}
                    style={{
                      transform: 'translateZ(1.8px)',
                      background: isDuelingSeat
                        ? 'radial-gradient(circle, rgba(138,107,193,0.9) 0%, rgba(217,138,78,0.52) 48%, transparent 74%)'
                        : isActiveTurn
                          ? 'radial-gradient(circle, rgba(52,211,153,0.92) 0%, rgba(16,185,129,0.58) 46%, rgba(5,150,105,0.16) 66%, transparent 78%)'
                          : `radial-gradient(circle, ${seat.theme?.start || '#D98A4E'}cc 0%, ${seat.theme?.end || '#FEF5D6'}58 48%, transparent 74%)`
                    }}
                  />
                )}

                {isActiveTurn && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-4"
                    style={{ transform: 'translateZ(2.2px)' }}
                  >
                    <div
                      className="active-turn-magic-ring w-full h-full rounded-full"
                      style={{
                        '--turn-ring-a': seat.theme?.start || '#34D399',
                        '--turn-ring-b': seat.theme?.end || '#FEF08A'
                      }}
                    />
                  </div>
                )}

                <div className="preserve-3d" style={{ transform: 'translateZ(0px)' }}>
                  <CastleTowerPedestal
                    isMe={isMe}
                    isDuelingSeat={isDuelingSeat}
                    isActiveTurn={isActiveTurn}
                    isReadyLobby={Boolean(seat.occupied && seat.ready && status !== 'playing')}
                    occupied={Boolean(seat.occupied)}
                    gradient={gradient}
                  />
                </div>

                <div
                  className="absolute left-1/2 top-1/2 pointer-events-none preserve-3d"
                  style={{ transform: 'translate(-50%, -100%) translateZ(8px)' }}
                >
                  <div className="billboard-upright-grounded relative flex flex-col items-center">
                    {isPeekTarget && (() => {
                      const isOwlPeek = peekSession?.mode === 'news_owl';
                      return (
                        <button
                          type="button"
                          disabled={runeBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            playCeramicTap();
                            onSelectPeekTarget?.(seat.seatIndex);
                          }}
                          title={
                            isOwlPeek
                              ? `ส่งนกฮูกส่องการ์ดครบทุกใบในมือ ${seat.name} (6 วิ)`
                              : `ส่องการ์ดในมือ ${seat.name} (2 ใบ นาน 5 วิ)`
                          }
                          className={`peek-head-float pointer-events-auto mb-1.5 px-2.5 py-1 rounded-full peek-head-glass border flex items-center gap-1 text-[10px] sm:text-xs font-extrabold cursor-pointer hover:scale-110 active:scale-95 transition-transform disabled:opacity-50 ${
                            isOwlPeek
                              ? 'border-[#FDE047] text-[#FEF08A] shadow-[0_0_22px_rgba(245,158,11,0.82)]'
                              : 'border-[#7DD3FC] text-[#E0F2FE] shadow-[0_0_22px_rgba(56,189,248,0.75)]'
                          }`}
                        >
                          <RuneIcon type={isOwlPeek ? 'news_owl' : 'astral_peek'} size={16} className="shrink-0" />
                          {!isOwlPeek && <Eye className="w-3.5 h-3.5 text-[#7DD3FC] shrink-0" />}
                          <span className="whitespace-nowrap">{isOwlPeek ? 'นกฮูกส่องหมดมือ' : 'ส่องมือ'}</span>
                        </button>
                      );
                    })()}

                    {/* สัญลักษณ์คำสาปจากรูนใหม่บนหัวตัวละคร */}
                    {seat.occupied && snapshot?.playerCurses?.[seat.seatIndex] && (() => {
                      const sc = snapshot.playerCurses[seat.seatIndex];
                      return (
                        <div className="mb-0.5 flex items-center justify-center gap-1 pointer-events-none">
                          {sc.infernoChili && (
                            <span
                              title="ติดคำสาปพริกปีศาจเผาปาก (ทิ้งใน 2 วิ)"
                              className={`px-1.5 py-0.5 rounded-full bg-[#DC2626]/95 border border-[#FEF08A] text-white text-[8.5px] font-black shadow-md whitespace-nowrap ${
                                sc.infernoChili.stage === 'active' ? 'animate-bounce' : 'animate-pulse'
                              }`}
                            >
                              🌶️ {sc.infernoChili.stage === 'active' ? '2วิ!' : 'พริกเผา'}
                            </span>
                          )}
                          {sc.phantomBloom && (
                            <span
                              title="ติดคำสาปดอกไม้หลอนประสาท"
                              className="px-1.5 py-0.5 rounded-full bg-[#6B21A8]/95 border border-[#F5D0FE] text-[#FDF4FF] text-[8.5px] font-black shadow-md animate-pulse whitespace-nowrap"
                            >
                              🥀 หลอน
                            </span>
                          )}
                          {sc.mischiefTea && (
                            <span
                              title="ติดชาสมุนไพรปั่นป่วน (สับมือใหม่หลังทิ้ง)"
                              className="px-1.5 py-0.5 rounded-full bg-[#065F46]/95 border border-[#6EE7B7] text-[#ECFDF5] text-[8.5px] font-black shadow-md whitespace-nowrap"
                            >
                              🍵 ชาปั่นป่วน
                            </span>
                          )}
                          {sc.stickySuit && (
                            <span
                              title="ติดน้ำผึ้งเหนียวในมือ"
                              className="px-1.5 py-0.5 rounded-full bg-[#D97706]/95 border border-[#FEF08A] text-[#FFFBEB] text-[8.5px] font-black shadow-md whitespace-nowrap"
                            >
                              🍯 เหนียว
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    {(isActiveTurn || isDuelingSeat) && <ActiveTurnHeadMotes theme={seat.theme} />}

                    {/* ฟองอีโมตด่วนและรีแอ็กชันตัวละครรอบโต๊ะ */}
                    {seatEmotes?.[seat.seatIndex] && (
                      <div
                        key={seatEmotes[seat.seatIndex].id}
                        className="seat-emote-bubble pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-40 px-2 py-0.5 rounded-2xl bg-[#FFFDF9]/95 border-2 border-[#D98A4E]/75 shadow-lg flex items-center gap-1 whitespace-nowrap"
                      >
                        <span className="text-sm leading-none">{seatEmotes[seat.seatIndex].emoji}</span>
                        {seatEmotes[seat.seatIndex].label && (
                          <span className="text-[9px] font-black text-[#3B312B] leading-none">
                            {seatEmotes[seat.seatIndex].label}
                          </span>
                        )}
                      </div>
                    )}

                    {/* ชื่อตัวละครเปล่าๆ บนหัว พร้อมขอบเส้นตัดทึบ */}
                    <div className="mb-0.5 flex items-center justify-center gap-1 whitespace-nowrap pointer-events-none">
                      {seat.occupied && (
                        <span
                          title={seat.online ? 'ออนไลน์' : 'หลุดการเชื่อมต่อชั่วคราว'}
                          className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 border border-[#1F1612] ${
                            seat.online
                              ? 'bg-[#34D399] shadow-[0_0_6px_rgba(52,211,153,0.95)]'
                              : 'bg-[#F59E0B] shadow-[0_0_6px_rgba(245,158,11,0.85)]'
                          }`}
                        />
                      )}
                      <span
                        className={`puppet-name-stroke text-[9.5px] sm:text-[10.5px] font-extrabold tracking-normal leading-none ${
                          isMe ? 'text-[#FEF08A]' : 'text-white'
                        }`}
                      >
                        {isMe ? `★ ${seat.name}` : seat.name}
                      </span>
                    </div>

                    {seat.occupied ? (() => {
                      // คำนวณทิศทางการหันหน้าหุ่นเข้าหาคู่ดวล (หรือหันเข้าหากลางโต๊ะ)
                      const screenRad = ((slot.angleDeg + 45) * Math.PI) / 180;
                      const myScreenX = Math.cos(screenRad);
                      let facingDir = myScreenX > 0.2 ? 'left' : 'right';

                      let duelAdv = 0;
                      let duelOut = null;
                      if (isDuelingSeat && duel) {
                        const isChal = duel.challenger?.seatIndex === seat.seatIndex;
                        const oppSeatIdx = isChal ? duel.defender?.seatIndex : duel.challenger?.seatIndex;
                        const oppNode = symmetricalNodes.find((n) => n.seat.seatIndex === oppSeatIdx);
                        if (oppNode) {
                          const oppRad = ((oppNode.slot.angleDeg + 45) * Math.PI) / 180;
                          const dx = Math.cos(oppRad) - myScreenX;
                          if (Math.abs(dx) > 0.15) {
                            facingDir = dx >= 0 ? 'right' : 'left';
                          } else {
                            facingDir = relIdx === 0 ? 'right' : 'left';
                          }
                        }
                        duelAdv = isChal ? duel.beamBalance || 0 : -(duel.beamBalance || 0);
                        if (duel.phase === 'finished' || duel.phase === 'picking_swap') {
                          if (duel.winnerId === seat.playerId) duelOut = 'won';
                          else if (duel.loserId === seat.playerId) duelOut = 'lost';
                        }
                      }

                      return (
                        <div className="relative -mb-2">
                          <div className={seatEmotes?.[seat.seatIndex]?.reaction ? `puppet-react-${seatEmotes[seat.seatIndex].reaction}` : ''}>
                          <ChibiPuppet
                            avatar={seat.avatar}
                            avatarImage={seat.avatarImage}
                            theme={seat.theme}
                            outfit={seat.outfit}
                            staff={seat.staff}
                            seatIndex={seat.seatIndex}
                            facing={facingDir}
                            size={isMe ? 94 : 84}
                            isActiveTurn={isActiveTurn}
                            isCharging={isDuelingSeat && duel?.phase === 'charging'}
                            isDueling={isDuelingSeat && (duel?.phase === 'choosing' || duel?.phase === 'round_reveal')}
                            duelAdvantage={duelAdv}
                            duelOutcome={duelOut}
                          />
                          </div>
                        </div>
                      );
                    })() : (
                      <div className="relative w-11 h-11 rounded-2xl border-2 border-white bg-[#FFFDF9] shadow-lg flex items-center justify-center text-xl">
                        <span>{seat.avatar}</span>
                      </div>
                    )}


                    {seat.occupied && status !== 'playing' && (
                      <div
                        className={`absolute left-1/2 top-full -translate-x-1/2 mt-1 z-10 px-2 py-0.5 rounded-full border border-white shadow-sm whitespace-nowrap text-[11px] font-bold flex items-center gap-1 ${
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

                    {seat.occupied && status === 'playing' && seat.waitingNextRound && (
                      <div className="absolute left-1/2 top-full -translate-x-1/2 mt-1 z-10 px-2 py-0.5 rounded-full border border-white/80 bg-[#FEF5D6]/90 text-[#B07A16] shadow-sm whitespace-nowrap text-[10px] font-bold">
                        ⏳ รอรอบถัดไป
                      </div>
                    )}

                    {relIdx === 0 && !seat.occupied && (
                      <span className="absolute left-1/2 top-full -translate-x-1/2 mt-0.5 z-10 whitespace-nowrap text-[11px] font-medium text-[#7D6C5E] bg-[#FFFDF9]/85 px-2 py-0.5 rounded-full">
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

export default React.memo(TableStage3D);
