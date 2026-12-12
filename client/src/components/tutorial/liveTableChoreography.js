import {
  playDealFan,
  playDrawWarp,
  playDiscardDissolve,
  playPairSparkle,
  playRuneArm,
  playNewRuneFxSound
} from '../utils/soundEngine';

const SUIT_VFX_COLORS = {
  hearts: { color: '#D94B5A', spark: '#FF9AA8' },
  diamonds: { color: '#C44B7D', spark: '#FF94C6' },
  clubs: { color: '#3B7FB8', spark: '#7FD1FF' },
  spades: { color: '#6A4FA3', spark: '#C5A6FF' }
};

/**
 * ตารางเวลาจังหวะ Beat ของแต่ละบท (บทที่ 4 ใช้ 7 จังหวะเพื่อโชว์ครบลูป จั่ว->ทิ้ง->เพื่อน->เก็บกองทิ้ง->ทิ้ง)
 */
export function getTutorialStepBeatSchedule(stepIndex = 0) {
  if (stepIndex === 3) {
    return {
      delaysMs: [0, 2000, 4400, 6800, 9000, 11400, 13800],
      loopIntervalMs: 2400,
      count: 7
    };
  }
  return {
    delaysMs: [0, 3000, 6200],
    loopIntervalMs: 3400,
    count: 3
  };
}

const FALLBACK_ACTORS = [
  {
    playerId: 'demo_actor_1',
    name: 'มีนา (เพื่อนจำลอง)',
    avatar: '🦊',
    outfit: 'mage-robe',
    staff: 'berry-wand',
    theme: { start: '#2A9D8F', end: '#3B9AB2', angle: 135 }
  },
  {
    playerId: 'demo_actor_2',
    name: 'ก้อง (เพื่อนจำลอง)',
    avatar: '🐻',
    outfit: 'berry-knight',
    staff: 'crescent-moon',
    theme: { start: '#8A6BC1', end: '#C46D8A', angle: 140 }
  }
];

function makeCard(id, rank, suit, extra = {}) {
  return { id, rank, suit, ...extra };
}

/**
 * สร้างที่นั่งบนโต๊ะ 3D สำหรับโหมดสาธิต:
 * - ใช้ตัวละครจริงของเรากับเพื่อนที่นั่งในห้องอยู่แล้ว
 * - ถ้าในห้องมีคนเดียว จะเติมเพื่อนจำลองมานั่งฝั่งตรงข้ามให้ครบ 2 คนอัตโนมัติ
 */
function buildDemoSeats(realSnapshot, player) {
  const realSeats = Array.isArray(realSnapshot?.seats) ? realSnapshot.seats : [];
  const myPlayerId = player?.playerId || 'demo_me';

  const seats = Array.from({ length: 4 }, (_, idx) => {
    const src = realSeats[idx];
    if (src && src.occupied) {
      return {
        ...src,
        online: true,
        ready: true,
        waitingNextRound: false,
        hasGoldenWild: false,
        cardCount: 5
      };
    }
    return {
      seatIndex: idx,
      occupied: false,
      online: false,
      ready: false,
      playerId: null,
      name: 'ที่นั่งว่าง',
      avatar: '🪑',
      avatarImage: '',
      outfit: 'mage-robe',
      staff: 'crystal-orb',
      wins: 0,
      coins: 500,
      cardCount: 0,
      waitingNextRound: false,
      hasGoldenWild: false,
      theme: { start: '#2A9D8F', end: '#3B9AB2', angle: 135 }
    };
  });

  // หาที่นั่งของเรา ถ้ายังไม่ได้นั่งให้ลงที่นั่ง 0
  let mySeatIndex = seats.findIndex((s) => s.occupied && s.playerId === myPlayerId);
  if (mySeatIndex < 0) {
    mySeatIndex = 0;
    seats[0] = {
      ...seats[0],
      seatIndex: 0,
      occupied: true,
      online: true,
      ready: true,
      playerId: myPlayerId,
      name: player?.name || 'คุณ',
      avatar: player?.avatar || '✨',
      avatarImage: player?.avatarImage || '',
      outfit: player?.outfit || 'mage-robe',
      staff: player?.staff || 'crystal-orb',
      wins: player?.wins ?? 0,
      coins: player?.coins ?? 500,
      cardCount: 5,
      theme: player?.theme || { start: '#D98A4E', end: '#D49A2A', angle: 135 }
    };
  }

  // หาที่นั่งคู่แข่งฝั่งตรงข้าม (ถ้ามีเพื่อนจริงใช้เพื่อนจริง ถ้ายังไม่มีเติมเพื่อนจำลอง)
  let oppSeatIndex = seats.findIndex((s) => s.occupied && s.seatIndex !== mySeatIndex);
  if (oppSeatIndex < 0) {
    oppSeatIndex = (mySeatIndex + 2) % 4;
    const actor = FALLBACK_ACTORS[0];
    seats[oppSeatIndex] = {
      ...seats[oppSeatIndex],
      seatIndex: oppSeatIndex,
      occupied: true,
      online: true,
      ready: true,
      playerId: actor.playerId,
      name: actor.name,
      avatar: actor.avatar,
      avatarImage: '',
      outfit: actor.outfit,
      staff: actor.staff,
      wins: 6,
      coins: 920,
      cardCount: 5,
      theme: actor.theme
    };
  }

  return {
    seats,
    mySeatIndex,
    oppSeatIndex,
    myPlayerId,
    mySeat: seats[mySeatIndex],
    oppSeat: seats[oppSeatIndex]
  };
}

/**
 * สร้างเฟรมข้อมูลสดสำหรับสวมลง TableStage3D และ CardHandTray ในแต่ละบท (0..6) และแต่ละจังหวะย่อย (0..2)
 */
export function buildDemoStageFrame({ stepIndex = 0, beatIndex = 0, realSnapshot = null, player = null }) {
  const { seats, mySeatIndex, oppSeatIndex, myPlayerId, mySeat, oppSeat } = buildDemoSeats(
    realSnapshot,
    player
  );
  const maxBeat = getTutorialStepBeatSchedule(stepIndex).count - 1;
  const beat = Math.max(0, Math.min(maxBeat, beatIndex));

  // ค่าเริ่มต้นของโต๊ะจำลอง
  let status = 'playing';
  let activeSeatIndex = mySeatIndex;
  let turnPhase = 'discard';
  let deckCount = 41;
  let discardTop = null;
  let discardCount = 0;
  let myCards = [];
  let canDrawDeck = false;
  let canTakeDiscard = false;
  let canDiscard = false;
  let canKnock = false;
  let newlyDrawnCardId = null;
  let recentRuneId = null;
  let secretRuneCardReveal = null;
  let tableTraps = { stickyHoney: null, acidDeck: null, acidDiscard: null };
  let playerCurses = {};
  let runeOrbStatus = 'idle';
  let runeBag = [];
  let runeArmed = [];
  let tableRing = {
    id: `demo-ring-${stepIndex}-${beat}`,
    state: 'spinning',
    colorA: mySeat.theme?.start || '#D98A4E',
    colorB: mySeat.theme?.end || '#FEF5D6',
    seatIndex: mySeatIndex,
    updatedAt: stepIndex * 10 + beat
  };
  let beatBanner = '';
  let vfxCue = null;
  let pointerCue = null;
  let anticipationCardId = null;

  // -------------------------------------------------------------------------
  // บท 0: รู้จักการ์ดหลัก 52 ใบ (โต๊ะ 3D สงบเป็นฉากหลัง + แผงเรียง 52 ใบ)
  // -------------------------------------------------------------------------
  if (stepIndex === 0) {
    status = 'waiting';
    tableRing = null;
    myCards = [];
    beatBanner =
      beat % 2 === 0
        ? 'สำรับหลัก 52 ใบ ครบ 4 เบอร์รี่ — กลุ่มเลข A(1)–9 บวกกันให้ได้ 10'
        : 'กลุ่มหน้าเหมือน 10, J, Q, K ต้องจับคู่กับหน้าการ์ดเดียวกันเท่านั้น';
  }

  // -------------------------------------------------------------------------
  // บท 1: กติกาการจับคู่ — โชว์การ์ดจริง 6 ใบเข้าคู่เปล่งออร่าบนมือผู้เล่นเลย!
  // -------------------------------------------------------------------------
  else if (stepIndex === 1) {
    status = 'playing';
    activeSeatIndex = mySeatIndex;
    deckCount = 40;
    discardTop = makeCard('demo-s1-disc', '5', 'diamonds');
    discardCount = 2;
    myCards = [
      makeCard('demo-s1-1', 'A', 'hearts'),
      makeCard('demo-s1-2', '9', 'clubs'),
      makeCard('demo-s1-3', '4', 'diamonds'),
      makeCard('demo-s1-4', '6', 'spades'),
      makeCard('demo-s1-5', '10', 'hearts'),
      makeCard('demo-s1-6', '10', 'clubs')
    ];
    seats[mySeatIndex].cardCount = 6;
    seats[oppSeatIndex].cardCount = 5;
    beatBanner =
      beat % 2 === 0
        ? 'ดูที่มือด้านล่าง! A+9=10, 4+6=10 และ 10+10 เปล่งออร่าจับคู่อัตโนมัติ'
        : 'จำง่ายๆ: A–9 บวกได้ 10 • ส่วน 10, J, Q, K คู่หน้าเดียวกัน (ต่างเบอร์รี่คู่ได้!)';
    if (beat === 0) {
      pointerCue = {
        anchor: '[data-vfx-anchor="hand"]',
        label: '3 คู่อัตโนมัติในมือ!',
        gesture: 'none',
        fairySide: 'left',
        color: '#2A9D8F'
      };
    } else {
      anticipationCardId = 'demo-s1-5';
      pointerCue = {
        anchor: '[data-card-id="demo-s1-5"]',
        fallbackAnchor: '[data-vfx-anchor="hand"]',
        label: '10 คู่ 10 • เปล่งออร่าคู่เหมือน!',
        gesture: 'none',
        fairySide: 'right',
        color: '#D97706'
      };
      vfxCue = { type: 'pair_sparkle' };
    }
  }

  // -------------------------------------------------------------------------
  // บท 2: แจกการ์ดจริง & เทิร์นคนแรก (ได้ 6 ใบ -> ทิ้ง J สตรอว์เบอร์รี ลงกองทิ้ง 3D)
  // -------------------------------------------------------------------------
  else if (stepIndex === 2) {
    status = 'playing';
    activeSeatIndex = mySeatIndex;
    seats[oppSeatIndex].cardCount = 5;

    const handSix = [
      makeCard('demo-fp-1', 'A', 'hearts'),
      makeCard('demo-fp-2', '9', 'clubs'),
      makeCard('demo-fp-3', '4', 'diamonds'),
      makeCard('demo-fp-4', '6', 'spades'),
      makeCard('demo-fp-5', '8', 'diamonds'),
      makeCard('demo-fp-6', 'J', 'hearts')
    ];

    if (beat === 0) {
      deckCount = 41;
      myCards = handSix;
      seats[mySeatIndex].cardCount = 6;
      discardTop = null;
      discardCount = 0;
      beatBanner = '▶ แจกการ์ดจริงบนโต๊ะ! คุณเริ่มคนแรกได้ 6 ใบ • เพื่อนฝั่งตรงข้ามได้ 5 ใบ';
      vfxCue = { type: 'deal' };
      pointerCue = {
        anchor: '[data-vfx-anchor="hand"]',
        label: 'คนแรกได้ 6 ใบ!',
        gesture: 'none',
        fairySide: 'left',
        color: '#F59E0B'
      };
    } else if (beat === 1) {
      deckCount = 41;
      myCards = handSix;
      seats[mySeatIndex].cardCount = 6;
      discardTop = null;
      discardCount = 0;
      beatBanner = '▶ ในมือมี 2 คู่ (A+9, 4+6) ยังไม่ครบ 3 คู่ ➔ คนแรกไม่ต้องจั่ว เลือกทิ้งเศษ J สตรอว์เบอร์รี!';
      anticipationCardId = 'demo-fp-6';
      pointerCue = {
        anchor: '[data-card-id="demo-fp-6"]',
        fallbackAnchor: '[data-vfx-anchor="hand"]',
        label: 'ปัดขึ้นหรือแตะ 2 ครั้งเพื่อทิ้ง J ↑',
        gesture: 'swipe_up',
        fairySide: 'right',
        color: '#D94B5A'
      };
    } else {
      deckCount = 41;
      myCards = handSix.slice(0, 5);
      seats[mySeatIndex].cardCount = 5;
      discardTop = makeCard('demo-fp-6', 'J', 'hearts');
      discardCount = 1;
      activeSeatIndex = oppSeatIndex;
      tableRing = {
        ...tableRing,
        state: 'reversing',
        colorA: '#D94B5A',
        colorB: '#FF9AA8',
        seatIndex: mySeatIndex
      };
      beatBanner = '▶ ทิ้ง J สตรอว์เบอร์รี ลงกองทิ้ง 3D แล้ว! มือคุณเหลือ 5 ใบ ➔ ส่งเทิร์นให้เพื่อน';
      vfxCue = { type: 'my_discard', suit: 'hearts', cardId: 'demo-fp-6' };
      pointerCue = {
        anchor: '[data-vfx-anchor="discard"]',
        label: 'J ลงกองทิ้ง 3D แล้ว!',
        gesture: 'none',
        fairySide: 'right',
        color: '#D94B5A'
      };
    }
  }

  // -------------------------------------------------------------------------
  // บท 3: ลูปจั่วและทิ้งจริงบนฝั่งผู้เล่นทุกคน (จั่วกองจั่ว -> ทิ้ง -> เพื่อนเล่น -> เก็บกองทิ้งล่าสุด -> ทิ้งล่าสุด)
  // -------------------------------------------------------------------------
  else if (stepIndex === 3) {
    status = 'playing';
    const baseFour = [
      makeCard('demo-s3-1', 'A', 'hearts'),
      makeCard('demo-s3-2', '9', 'clubs'),
      makeCard('demo-s3-3', '3', 'diamonds'),
      makeCard('demo-s3-4', '7', 'spades')
    ];
    const card8d = makeCard('demo-s3-8d', '8', 'diamonds');
    const card5h = makeCard('demo-s3-5h', '5', 'hearts');
    const cardQc = makeCard('demo-s3-qc', 'Q', 'clubs');
    const cardJh = makeCard('demo-fp-6', 'J', 'hearts');

    if (beat === 0) {
      // จังหวะ 1: ถึงตาเรา (5 ใบ) พร้อมจั่วจากกองจั่ว
      activeSeatIndex = mySeatIndex;
      turnPhase = 'draw';
      deckCount = 41;
      myCards = [...baseFour, card8d];
      seats[mySeatIndex].cardCount = 5;
      seats[oppSeatIndex].cardCount = 5;
      discardTop = cardJh;
      discardCount = 1;
      canDrawDeck = true;
      canTakeDiscard = true;
      beatBanner = '1/7 ▶ ถึงตาคุณ (ถือ 5 ใบ): เริ่มจากจั่วการ์ดใหม่ 1 ใบจาก [กองจั่วกลาง 3D]';
      pointerCue = {
        anchor: '[data-vfx-anchor="deck"]',
        label: 'แตะจั่วจากกองกลาง +1',
        gesture: 'tap',
        fairySide: 'left',
        color: '#D98A4E'
      };
    } else if (beat === 1) {
      // จังหวะ 2: เราจั่ว 5 สตรอว์เบอร์รี จากกองจั่วเข้ามือ (5 -> 6 ใบ)
      activeSeatIndex = mySeatIndex;
      turnPhase = 'discard';
      deckCount = 40;
      myCards = [...baseFour, card8d, card5h];
      newlyDrawnCardId = card5h.id;
      seats[mySeatIndex].cardCount = 6;
      seats[oppSeatIndex].cardCount = 5;
      discardTop = cardJh;
      discardCount = 1;
      beatBanner = '2/7 ▶ จั่วได้ [5 สตรอว์เบอร์รี] จากกองจั่ว! มือเป็น 6 ใบ ➔ เตรียมทิ้งการ์ดเศษ 1 ใบ';
      vfxCue = { type: 'my_draw_deck', suit: 'hearts' };
      anticipationCardId = 'demo-s3-8d';
      pointerCue = {
        anchor: '[data-card-id="demo-s3-8d"]',
        fallbackAnchor: '[data-vfx-anchor="hand"]',
        label: 'เตรียมปัด 8 ราสป์เบอร์รีทิ้ง ↑',
        gesture: 'swipe_up',
        fairySide: 'right',
        color: '#C44B7D'
      };
    } else if (beat === 2) {
      // จังหวะ 3: เราทิ้ง 8 ราสป์เบอร์รี ลงกองทิ้ง 3D (6 -> 5 ใบ) วนไปหาเพื่อน
      activeSeatIndex = oppSeatIndex;
      turnPhase = 'draw';
      deckCount = 40;
      myCards = [...baseFour, card5h];
      seats[mySeatIndex].cardCount = 5;
      seats[oppSeatIndex].cardCount = 5;
      discardTop = card8d;
      discardCount = 2;
      tableRing = {
        ...tableRing,
        state: 'reversing',
        colorA: '#C44B7D',
        colorB: '#FF94C6',
        seatIndex: mySeatIndex
      };
      beatBanner = `3/7 ▶ คุณทิ้ง [8 ราสป์เบอร์รี] ลงกองทิ้ง (เหลือ 5 ใบ) ➔ วนเทิร์นไปหา ${oppSeat.name}!`;
      vfxCue = { type: 'my_discard', suit: 'diamonds' };
      pointerCue = {
        anchor: '[data-vfx-anchor="discard"]',
        label: '8 ลงกองทิ้ง ➔ ส่งตาให้เพื่อน',
        gesture: 'none',
        fairySide: 'right',
        color: '#C44B7D'
      };
    } else if (beat === 3) {
      // จังหวะ 4: วนไปตาเพื่อน — เพื่อนจั่วจากกองจั่วกลาง (5 -> 6 ใบ)
      activeSeatIndex = oppSeatIndex;
      turnPhase = 'discard';
      deckCount = 39;
      myCards = [...baseFour, card5h];
      seats[mySeatIndex].cardCount = 5;
      seats[oppSeatIndex].cardCount = 6;
      discardTop = card8d;
      discardCount = 2;
      tableRing = {
        ...tableRing,
        colorA: oppSeat.theme?.start || '#2A9D8F',
        colorB: oppSeat.theme?.end || '#3B9AB2',
        seatIndex: oppSeatIndex
      };
      beatBanner = `4/7 ▶ ตาของ ${oppSeat.name}: จั่วการ์ดจากกองจั่วกลาง (5 ➔ 6 ใบ)`;
      vfxCue = { type: 'opp_draw', oppSeatIndex, theme: oppSeat.theme };
      pointerCue = {
        anchor: `[data-seat-index="${oppSeatIndex}"]`,
        label: 'ตาเพื่อนจั่วจากกองกลาง',
        gesture: 'none',
        fairySide: 'left',
        color: '#2A9D8F'
      };
    } else if (beat === 4) {
      // จังหวะ 5: เพื่อนทิ้ง Q บลูเบอร์รี ลงกองทิ้ง ➔ วนกลับมาหาเรา!
      activeSeatIndex = mySeatIndex;
      turnPhase = 'draw';
      deckCount = 39;
      myCards = [...baseFour, card5h];
      seats[mySeatIndex].cardCount = 5;
      seats[oppSeatIndex].cardCount = 5;
      discardTop = cardQc;
      discardCount = 3;
      canDrawDeck = true;
      canTakeDiscard = true;
      tableRing = {
        ...tableRing,
        state: 'reversing',
        colorA: '#3B7FB8',
        colorB: '#7FD1FF',
        seatIndex: oppSeatIndex
      };
      beatBanner = `5/7 ▶ ${oppSeat.name} ทิ้ง [Q บลูเบอร์รี] ลงกองทิ้ง ➔ วนกลับมาถึงตาคุณแล้ว!`;
      vfxCue = { type: 'opp_discard', oppSeatIndex, suit: 'clubs' };
      pointerCue = {
        anchor: '[data-vfx-anchor="discard"]',
        label: 'แตะเก็บ Q กองทิ้งล่าสุด!',
        gesture: 'tap',
        fairySide: 'right',
        color: '#3B7FB8'
      };
    } else if (beat === 5) {
      // จังหวะ 6: เราเลือกเก็บ Q บลูเบอร์รี จากกองทิ้งล่าสุดเข้ามือ (5 -> 6 ใบ)
      activeSeatIndex = mySeatIndex;
      turnPhase = 'discard';
      deckCount = 39;
      myCards = [...baseFour, card5h, cardQc];
      newlyDrawnCardId = cardQc.id;
      seats[mySeatIndex].cardCount = 6;
      seats[oppSeatIndex].cardCount = 5;
      discardTop = card8d;
      discardCount = 2;
      tableRing = {
        ...tableRing,
        colorA: '#3B7FB8',
        colorB: '#7FD1FF',
        seatIndex: mySeatIndex
      };
      beatBanner = '6/7 ▶ รอบนี้คุณเลือกเก็บ [Q บลูเบอร์รี] จากกองทิ้งล่าสุดขึ้นมือ! (5 ➔ 6 ใบ)';
      vfxCue = { type: 'my_take_discard', suit: 'clubs' };
      anticipationCardId = 'demo-s3-5h';
      pointerCue = {
        anchor: '[data-card-id="demo-s3-5h"]',
        fallbackAnchor: '[data-vfx-anchor="hand"]',
        label: 'ปัด 5 ทิ้งปิดเทิร์น ↑',
        gesture: 'swipe_up',
        fairySide: 'right',
        color: '#D94B5A'
      };
    } else {
      // จังหวะ 7: แล้วเราทิ้ง 5 สตรอว์เบอร์รี ลงกองทิ้งล่าสุดจบเทิร์น (6 -> 5 ใบ)
      activeSeatIndex = oppSeatIndex;
      turnPhase = 'draw';
      deckCount = 39;
      myCards = [...baseFour, cardQc];
      seats[mySeatIndex].cardCount = 5;
      seats[oppSeatIndex].cardCount = 5;
      discardTop = card5h;
      discardCount = 3;
      tableRing = {
        ...tableRing,
        state: 'reversing',
        colorA: '#D94B5A',
        colorB: '#FF9AA8',
        seatIndex: mySeatIndex
      };
      beatBanner = '7/7 ✓ แล้วทิ้ง [5 สตรอว์เบอร์รี] ลงกองทิ้งล่าสุด (เหลือ 5 ใบ) — ครบลูปจั่วและทิ้ง!';
      vfxCue = { type: 'my_discard', suit: 'hearts' };
      pointerCue = {
        anchor: '[data-vfx-anchor="discard"]',
        label: 'จบเทิร์นเหลือ 5 ใบเป๊ะ!',
        gesture: 'none',
        fairySide: 'right',
        color: '#2A9D8F'
      };
    }
  }

  // -------------------------------------------------------------------------
  // บท 4: เก็บการ์ดกองทิ้ง -> ครบ 3 คู่เต็ม -> ปุ่มสีทอง "ประกาศน็อก!" เด้งจริง!
  // -------------------------------------------------------------------------
  else if (stepIndex === 4) {
    status = 'playing';
    activeSeatIndex = mySeatIndex;
    deckCount = 40;
    seats[oppSeatIndex].cardCount = 5;

    const baseFive = [
      makeCard('demo-w-1', 'A', 'hearts'),
      makeCard('demo-w-2', '9', 'clubs'),
      makeCard('demo-w-3', '3', 'diamonds'),
      makeCard('demo-w-4', '7', 'spades'),
      makeCard('demo-w-5', 'Q', 'hearts')
    ];

    if (beat === 0) {
      turnPhase = 'draw';
      myCards = baseFive;
      seats[mySeatIndex].cardCount = 5;
      discardTop = makeCard('demo-opp-q', 'Q', 'clubs');
      discardCount = 2;
      canDrawDeck = true;
      canTakeDiscard = true;
      beatBanner = '▶ ถึงตาคุณ! กองทิ้ง 3D มี Q บลูเบอร์รี — แท่นกองทิ้งเรืองแสงทองแจ้งว่า "เก็บแล้วน็อกเลย!"';
      pointerCue = {
        anchor: '[data-vfx-anchor="discard"]',
        label: 'แตะเก็บ Q ใบนี้แล้วน็อกเลย!',
        gesture: 'tap',
        fairySide: 'right',
        color: '#D49A2A'
      };
    } else {
      turnPhase = 'discard';
      myCards = [...baseFive, makeCard('demo-opp-q', 'Q', 'clubs')];
      seats[mySeatIndex].cardCount = 6;
      discardTop = makeCard('demo-fp-6', 'J', 'hearts');
      discardCount = 1;
      newlyDrawnCardId = beat === 1 ? 'demo-opp-q' : null;
      canKnock = true;
      canDiscard = false; // ปิดลากทิ้งในโหมดสาธิตเพื่อโชว์ปุ่มน็อกสีทองเด่นๆ
      tableRing = {
        ...tableRing,
        colorA: '#D49A2A',
        colorB: '#FEF08A',
        seatIndex: mySeatIndex
      };
      beatBanner =
        beat === 1
          ? '👑 เก็บ Q บลูเบอร์รี เข้ามือ! ครบ 3 คู่เต็ม (A+9, 3+7, Q+Q) ➔ ปุ่มสีทอง "ประกาศน็อก!" เด้งขึ้นแล้ว!'
          : '🎉 กดปุ่มน็อกสีทองปิดรอบรับเหรียญ! (เสริม: ทิ้งเลขชนเพื่อน = ดวลเวท • ทิ้งเบอร์รี่ซ้ำ 3 ครั้ง = พายุเบอร์รี่)';
      if (beat === 1) {
        vfxCue = { type: 'my_take_discard_knock', suit: 'clubs' };
        pointerCue = {
          anchor: '[data-vfx-anchor="hand"]',
          label: 'ครบ 3 คู่! กดปุ่มน็อกสีทอง 👑',
          gesture: 'tap',
          fairySide: 'left',
          color: '#F59E0B'
        };
      } else {
        pointerCue = {
          anchor: '[data-vfx-anchor="discard"]',
          label: 'ระวังดวลเวท & พายุเบอร์รี่!',
          gesture: 'none',
          fairySide: 'right',
          color: '#8A6BC1'
        };
      }
    }
  }

  // -------------------------------------------------------------------------
  // บท 5: การ์ดพิเศษปริศนา 5 กลุ่ม (No Spoiler — โต๊ะ 3D สงบเป็นฉากหลัง)
  // -------------------------------------------------------------------------
  else if (stepIndex === 5) {
    status = 'waiting';
    tableRing = null;
    myCards = [];
    beatBanner = '🤫 การ์ดลับ 5 กลุ่มซ่อนอยู่ในกองจั่ว — ขออุบความสามารถไว้ให้ไปลุ้นเจอกันเองนะ!';
  }

  // -------------------------------------------------------------------------
  // บท 6: ระบบรูนอักขระ & โชว์แอนิเมชันสด (โหลน้ำผึ้งหยุดเท + นกฮูกบินวนรอบโต๊ะ 3D!)
  // -------------------------------------------------------------------------
  else if (stepIndex === 6) {
    status = 'playing';
    activeSeatIndex = mySeatIndex;
    deckCount = 38;
    discardTop = makeCard('demo-r-disc', '7', 'hearts');
    discardCount = 4;
    seats[mySeatIndex].cardCount = 5;
    seats[oppSeatIndex].cardCount = 5;
    myCards = [
      makeCard('demo-r-1', '2', 'hearts'),
      makeCard('demo-r-2', '8', 'clubs'),
      makeCard('demo-r-3', '5', 'diamonds'),
      makeCard('demo-r-4', 'K', 'spades'),
      makeCard('demo-r-5', '9', 'hearts')
    ];

    runeBag = [
      { id: 'demo-rune-honey', type: 'sticky_honey', name: 'น้ำผึ้งสุดเหนียว', tier: '4', armed: beat === 1 },
      { id: 'demo-rune-chili', type: 'inferno_chili', name: 'พริกปีศาจเผาปาก', tier: '4' },
      { id: 'demo-rune-owl', type: 'news_owl', name: 'นกฮูกบอกข่าว', tier: '4', armed: beat === 2 }
    ];
    runeOrbStatus = beat >= 1 ? 'armed' : 'idle';
    recentRuneId = beat === 0 ? 'demo-rune-honey' : null;

    if (beat === 0) {
      secretRuneCardReveal = {
        cardId: 'demo-r-5',
        rune: { id: 'demo-rune-honey', type: 'sticky_honey', colorA: '#F59E0B', colorB: '#FEF08A' }
      };
      beatBanner = '▶ จั่วการ์ดปกติมีโอกาสแอบแนบรูนเข้ากระเป๋าขวา (สูงสุด 3 ช่อง • ไม่มีทางซ้ำชนิดกัน!)';
      vfxCue = { type: 'rune_attach' };
      pointerCue = {
        anchor: '[data-vfx-anchor="rune-slots"]',
        label: 'กระเป๋ารูน 3 ช่อง (ไม่ซ้ำ!)',
        gesture: 'tap',
        fairySide: 'left',
        color: '#F59E0B'
      };
    } else if (beat === 1) {
      runeArmed = [{ id: 'demo-rune-honey', type: 'sticky_honey', tier: '4' }];
      tableTraps = {
        stickyHoney: {
          id: 'demo-trap-honey',
          suit: 'hearts',
          suitName: 'สตรอว์เบอร์รี',
          casterName: mySeat.name,
          createdAt: Date.now()
        },
        acidDeck: null,
        acidDiscard: null
      };
      beatBanner = '🍯 ตัวอย่างรูนสดบนโต๊ะ 3D: โหลน้ำผึ้งสุดเหนียวหยุดเทราดลงบนกองจั่วให้ทุกคนเห็น!';
      vfxCue = { type: 'honey_pour', mySeatIndex, suit: 'hearts' };
      pointerCue = {
        anchor: '[data-vfx-anchor="deck"]',
        label: '🍯 โหลน้ำผึ้งหยุดเทลงกองจั่ว!',
        gesture: 'none',
        fairySide: 'left',
        color: '#F59E0B'
      };
    } else {
      runeArmed = [{ id: 'demo-rune-owl', type: 'news_owl', tier: '4' }];
      tableTraps = {
        stickyHoney: {
          id: 'demo-trap-honey',
          suit: 'hearts',
          suitName: 'สตรอว์เบอร์รี',
          casterName: mySeat.name,
          createdAt: Date.now()
        },
        acidDeck: null,
        acidDiscard: null
      };
      beatBanner = '🦉 ตัวอย่างรูนตำนานสด: นกฮูกบอกข่าวกางปีกบินวนรอบโต๊ะ 3D โฉบส่องครบทุกใบ!';
      vfxCue = { type: 'owl_orbit', oppSeatIndex };
      pointerCue = {
        anchor: `[data-seat-index="${oppSeatIndex}"]`,
        label: '🦉 นกฮูกบินวนโฉบส่องหมดมือ!',
        gesture: 'none',
        fairySide: 'left',
        color: '#38BDF8'
      };
    }
  }

  const demoSnapshot = {
    ...(realSnapshot || {}),
    status,
    roundNumber: realSnapshot?.roundNumber || 1,
    activeSeatIndex,
    firstPlayerSeatIndex: mySeatIndex,
    turnPhase,
    tableRing,
    duel: null,
    activeRuneEvent: null,
    activeFairyPick: null,
    banishedWitches: [],
    banishedFairies: [],
    tableTraps: { ...tableTraps, sporeVeil: null, frostSeal: null },
    playerCurses,
    // ล้างสถานะของห้องจริงไม่ให้รั่วเข้าฉาก Tutorial (เช่น หมอกเห็ดบังกองทิ้ง / ป้ายทวนเข็ม)
    activeFoxMarket: null,
    resetVote: null,
    turnDirection: 1,
    eventState: {
      ...(realSnapshot?.eventState || {}),
      runeOrb: { status: runeOrbStatus, locked: false }
    },
    berryStreak: { suit: null, count: 0 },
    lastAction: null,
    lastRoundResult: null,
    deckCount,
    discardTop,
    discardCount,
    seats
  };

  const demoPrivateHand = {
    cards: myCards,
    isMyTurn: activeSeatIndex === mySeatIndex && status === 'playing',
    waitingNextRound: false,
    turnPhase: activeSeatIndex === mySeatIndex ? turnPhase : null,
    canDrawDeck,
    canTakeDiscard,
    canDiscard,
    canKnock,
    winningPairs: null,
    lastDrawnCardId: newlyDrawnCardId,
    myDuelChoice: null,
    activeChiliDeadline: null,
    activeChiliRemainingMs: null,
    phantomBloomActive: false,
    hasMischiefTea: false,
    stickySuit: null
  };

  const demoRuneState = {
    bag: runeBag,
    armed: runeArmed,
    peekSession: null,
    activePickCardId: null,
    maxSlots: 3
  };

  return {
    snapshot: demoSnapshot,
    privateHand: demoPrivateHand,
    runeState: demoRuneState,
    newlyDrawnCardId,
    recentRuneId,
    secretRuneCardReveal,
    beatBanner,
    vfxCue,
    pointerCue,
    anticipationCardId,
    meta: {
      mySeatIndex,
      oppSeatIndex,
      myPlayerId
    }
  };
}

function getAnchorCenterSafe(selector, fallbackX, fallbackY) {
  if (typeof document === 'undefined') return { x: fallbackX, y: fallbackY };
  const el = document.querySelector(selector);
  if (!el) return { x: fallbackX, y: fallbackY };
  const r = el.getBoundingClientRect();
  if (!r || (r.width === 0 && r.height === 0)) return { x: fallbackX, y: fallbackY };
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/**
 * สั่งยิงแอนิเมชัน Canvas VFX + เสียง SFX จริงบนโต๊ะ 3D ตามคิวของแต่ละจังหวะ
 */
export function fireTutorialBeatVfx(vfxCue, meta, vfxRef) {
  if (!vfxCue || typeof window === 'undefined') return;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const cx = w * 0.5;
  const cy = h * 0.44;
  const deckPos = getAnchorCenterSafe('[data-vfx-anchor="deck"]', cx - 64, cy);
  const discPos = getAnchorCenterSafe('[data-vfx-anchor="discard"]', cx + 64, cy - 14);
  const handPos = getAnchorCenterSafe('[data-vfx-anchor="hand"]', cx, h * 0.82);

  if (vfxCue.type === 'deal') {
    playDealFan();
    return;
  }

  if (vfxCue.type === 'pair_sparkle') {
    playPairSparkle(3);
    return;
  }

  if (vfxCue.type === 'rune_attach') {
    playRuneArm();
    return;
  }

  if (vfxCue.type === 'my_draw_deck') {
    const col = SUIT_VFX_COLORS[vfxCue.suit] || SUIT_VFX_COLORS.hearts;
    playDrawWarp(false);
    vfxRef?.current?.triggerDeckWarp({
      fromX: deckPos.x,
      fromY: deckPos.y,
      toX: handPos.x + 36,
      toY: handPos.y - 10,
      targetSelector: '[data-vfx-anchor="hand"]',
      skipOriginFlash: false,
      colorA: col.color,
      colorB: col.spark
    });
    return;
  }

  if (vfxCue.type === 'my_take_discard') {
    const col = SUIT_VFX_COLORS[vfxCue.suit] || SUIT_VFX_COLORS.clubs;
    playDrawWarp(false);
    vfxRef?.current?.triggerDeckWarp({
      fromX: discPos.x,
      fromY: discPos.y,
      toX: handPos.x + 36,
      toY: handPos.y - 10,
      targetSelector: '[data-vfx-anchor="hand"]',
      skipOriginFlash: true,
      colorA: col.color,
      colorB: col.spark
    });
    return;
  }

  if (vfxCue.type === 'my_discard') {
    const col = SUIT_VFX_COLORS[vfxCue.suit] || SUIT_VFX_COLORS.hearts;
    playDiscardDissolve(false);
    vfxRef?.current?.triggerDiscardDissolve({
      rect: null,
      fromX: handPos.x + 56,
      fromY: handPos.y - 16,
      toX: discPos.x,
      toY: discPos.y,
      targetSelector: '[data-vfx-anchor="discard"]',
      color: col.color,
      sparkColor: col.spark
    });
    return;
  }

  if (vfxCue.type === 'opp_draw') {
    const oppSelector = `[data-seat-orbit="${vfxCue.oppSeatIndex}"]`;
    const oppPos = getAnchorCenterSafe(
      oppSelector,
      getAnchorCenterSafe(`[data-seat-index="${vfxCue.oppSeatIndex}"]`, cx, h * 0.24).x,
      h * 0.24
    );
    playDrawWarp(true);
    vfxRef?.current?.triggerDeckWarp({
      fromX: deckPos.x,
      fromY: deckPos.y,
      toX: oppPos.x,
      toY: oppPos.y,
      targetSelector: oppSelector,
      skipOriginFlash: false,
      colorA: vfxCue.theme?.start || '#2A9D8F',
      colorB: vfxCue.theme?.end || '#DCF5F0'
    });
    return;
  }

  if (vfxCue.type === 'opp_discard') {
    const oppSelector = `[data-seat-orbit="${vfxCue.oppSeatIndex}"]`;
    const oppPos = getAnchorCenterSafe(
      oppSelector,
      getAnchorCenterSafe(`[data-seat-index="${vfxCue.oppSeatIndex}"]`, cx, h * 0.24).x,
      h * 0.24
    );
    playDiscardDissolve(true);
    vfxRef?.current?.triggerDiscardDissolve({
      rect: null,
      fromX: oppPos.x,
      fromY: oppPos.y,
      toX: discPos.x,
      toY: discPos.y,
      targetSelector: '[data-vfx-anchor="discard"]',
      color: '#3B7FB8',
      sparkColor: '#7FD1FF'
    });
    return;
  }

  if (vfxCue.type === 'my_take_discard_knock') {
    playDrawWarp(false);
    vfxRef?.current?.triggerDeckWarp({
      fromX: discPos.x,
      fromY: discPos.y,
      toX: handPos.x,
      toY: handPos.y,
      targetSelector: '[data-vfx-anchor="hand"]',
      skipOriginFlash: true,
      colorA: '#D49A2A',
      colorB: '#FEF08A'
    });
    setTimeout(() => playPairSparkle(3), 480);
    return;
  }

  if (vfxCue.type === 'honey_pour') {
    const myPos = getAnchorCenterSafe(`[data-seat-index="${vfxCue.mySeatIndex}"]`, cx, h * 0.65);
    playNewRuneFxSound('sticky_honey_place');
    vfxRef?.current?.triggerNewRuneFx({
      type: 'sticky_honey_place',
      suit: vfxCue.suit || 'hearts',
      fromX: myPos.x,
      fromY: myPos.y,
      toX: deckPos.x,
      toY: deckPos.y
    });
    return;
  }

  if (vfxCue.type === 'owl_orbit') {
    const oppPos = getAnchorCenterSafe(`[data-seat-index="${vfxCue.oppSeatIndex}"]`, cx, h * 0.24);
    playNewRuneFxSound('news_owl_peek');
    vfxRef?.current?.triggerNewRuneFx({
      type: 'news_owl_peek',
      fromX: cx,
      fromY: h * 0.8,
      toX: oppPos.x,
      toY: oppPos.y
    });
  }
}
