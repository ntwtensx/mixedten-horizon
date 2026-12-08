import { GAME_CONFIG, isValidMixedTenPair } from '../config/gameConfig.js';
import { memoryStore, pushActivityLog } from '../models/db.js';
import { recordRoundOutcome } from './playerService.js';
import { gameActionQueue } from './actionQueue.js';

const BERRY_LABEL = {
  hearts: 'สตรอเบอร์รี่',
  diamonds: 'ราสเบอร์รี่',
  clubs: 'บลูเบอร์รี่',
  spades: 'แบล็กเบอร์รี่'
};

const BERRY_COLORS = {
  hearts: { colorA: '#D94B5A', colorB: '#FF9AA8' },
  diamonds: { colorA: '#C44B7D', colorB: '#FF94C6' },
  clubs: { colorA: '#3B7FB8', colorB: '#7FD1FF' },
  spades: { colorA: '#6A4FA3', colorB: '#C5A6FF' }
};

const VALID_RPS = ['rock', 'paper', 'scissors'];

let duelAsyncNotifier = null;
const duelTimers = new Set();

export function registerDuelNotifier(fn) {
  duelAsyncNotifier = fn;
}

export function clearDuelTimers() {
  for (const t of duelTimers) {
    clearTimeout(t);
  }
  duelTimers.clear();
}

function scheduleDuelStep(ms, taskName, fn) {
  const timer = setTimeout(() => {
    duelTimers.delete(timer);
    gameActionQueue.enqueue(taskName, fn).catch((err) => {
      console.warn(`⚠️  [DuelTimer] ${taskName}:`, err.message);
    });
  }, ms);
  duelTimers.add(timer);
  return timer;
}

function makeActionId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatCardLabel(card) {
  if (!card) return '';
  return `${card.rank} ${BERRY_LABEL[card.suit] || ''}`.trim();
}

export function createShuffledDeck() {
  const deck = [];
  for (const suit of GAME_CONFIG.CARDS.SUITS) {
    for (const rank of GAME_CONFIG.CARDS.RANKS) {
      deck.push({
        id: `${rank}-${suit}`,
        rank,
        suit
      });
    }
  }
  return shuffleArray(deck);
}

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function findWinningPairs(cards) {
  if (!Array.isArray(cards) || cards.length !== GAME_CONFIG.TABLE.WINNING_HAND_SIZE) {
    return null;
  }

  function backtrack(remaining, matched) {
    if (remaining.length === 0) return matched;
    const [first, ...rest] = remaining;

    for (let i = 0; i < rest.length; i += 1) {
      if (isValidMixedTenPair(first.rank, rest[i].rank)) {
        const nextRemaining = [...rest.slice(0, i), ...rest.slice(i + 1)];
        const solved = backtrack(nextRemaining, [...matched, [first, rest[i]]]);
        if (solved) return solved;
      }
    }
    return null;
  }

  return backtrack(cards, []);
}

export function getNextOccupiedSeatIndex(currentSeatIndex) {
  const seats = memoryStore.room.seats;
  for (let offset = 1; offset <= seats.length; offset += 1) {
    const idx = (currentSeatIndex + offset) % seats.length;
    if (seats[idx]?.occupied) return idx;
  }
  return currentSeatIndex;
}

/**
 * แปลงข้อมูลดวลเป็นรูปแบบสาธารณะ (ซ่อนตัวเลือกเป่ายิ้งฉุบจนกว่าจะเลือกครบทั้งสองฝ่าย)
 */
export function getPublicDuelState() {
  const d = memoryStore.room.duel;
  if (!d) return null;

  return {
    id: d.id,
    phase: d.phase, // 'offer' | 'choosing' | 'round_reveal' | 'finished'
    triggerRank: d.triggerRank,
    prevCard: d.prevCard,
    newCard: d.newCard,
    challenger: {
      playerId: d.challengerId,
      seatIndex: d.challengerSeatIndex,
      name: d.challengerName,
      avatar: d.challengerAvatar,
      theme: d.challengerTheme
    },
    defender: {
      playerId: d.defenderId,
      seatIndex: d.defenderSeatIndex,
      name: d.defenderName,
      avatar: d.defenderAvatar,
      theme: d.defenderTheme
    },
    round: d.round,
    scores: { ...d.scores },
    beamBalance: d.beamBalance,
    hasChosen: {
      [d.challengerId]: Boolean(d.choices[d.challengerId]),
      [d.defenderId]: Boolean(d.choices[d.defenderId])
    },
    lastReveal: d.lastReveal ? { ...d.lastReveal } : null,
    winnerId: d.winnerId,
    loserId: d.loserId,
    winnerName: d.winnerName,
    loserName: d.loserName,
    swappedDone: Boolean(d.swappedDone),
    updatedAt: d.updatedAt
  };
}

export function getPrivateHandPayload(playerId) {
  const room = memoryStore.room;
  const cards = room.hands[playerId] ? [...room.hands[playerId]] : [];
  const mySeat = room.seats.find((s) => s.occupied && s.playerId === playerId) || null;
  const duelActive = Boolean(room.duel);
  const isMyTurn =
    room.status === 'playing' &&
    !duelActive &&
    Boolean(mySeat) &&
    room.activeSeatIndex === mySeat.seatIndex;
  const winningPairs = cards.length === 6 ? findWinningPairs(cards) : null;

  return {
    cards,
    isMyTurn,
    turnPhase: isMyTurn ? room.turnPhase : null,
    canDrawDeck:
      isMyTurn && room.turnPhase === 'draw' && (room.deck.length > 0 || room.discardPile.length > 1),
    canTakeDiscard: isMyTurn && room.turnPhase === 'draw' && room.discardPile.length > 0,
    canDiscard: isMyTurn && room.turnPhase === 'discard' && cards.length === 6,
    canKnock: isMyTurn && room.turnPhase === 'discard' && Boolean(winningPairs),
    winningPairs,
    myDuelChoice: room.duel?.choices?.[playerId] || null
  };
}

export function dealRoundHands(firstSeatIndex) {
  clearDuelTimers();
  const room = memoryStore.room;
  const deck = createShuffledDeck();
  const hands = {};

  for (const seat of room.seats) {
    if (!seat.occupied || !seat.playerId) {
      seat.cardCount = 0;
      continue;
    }

    const dealCount =
      seat.seatIndex === firstSeatIndex
        ? GAME_CONFIG.TABLE.FIRST_PLAYER_HAND_SIZE
        : GAME_CONFIG.TABLE.INITIAL_HAND_SIZE;

    const hand = deck.splice(0, dealCount);
    hands[seat.playerId] = hand;
    seat.cardCount = hand.length;
  }

  const firstSeat = room.seats[firstSeatIndex];

  room.deck = deck;
  room.deckCount = deck.length;
  room.discardPile = [];
  room.hands = hands;
  room.activeSeatIndex = firstSeatIndex;
  room.turnPhase = 'discard';
  room.lastDrawSource = 'initial';
  room.lastDrawCard = null;
  room.lastRoundResult = null;
  room.duel = null;
  // คนเริ่มก่อนถือ 6 ใบแล้ว เปิดวงแหวนเวทหมุนช้าๆ รอจนกว่าจะทิ้งไพ่ใบแรก
  room.tableRing = {
    id: makeActionId('ring'),
    state: 'spinning',
    colorA: firstSeat?.theme?.start || '#D98A4E',
    colorB: firstSeat?.theme?.end || '#FEF5D6',
    seatIndex: firstSeatIndex,
    updatedAt: Date.now()
  };
  room.lastAction = {
    id: makeActionId('deal'),
    type: 'deal',
    seatIndex: firstSeatIndex,
    at: Date.now()
  };

  return { deckCount: room.deckCount };
}

function assertMyTurn(playerId, expectedPhase) {
  const room = memoryStore.room;
  if (room.status !== 'playing') {
    throw new Error('ยังไม่ได้เริ่มรอบเกม');
  }
  if (room.duel) {
    throw new Error('กำลังอยู่ในช่วงดวลพลังเวท กรุณาดำเนินการดวลให้จบก่อน');
  }

  const seat = room.seats.find((s) => s.occupied && s.playerId === playerId);
  if (!seat) {
    throw new Error('คุณไม่ได้นั่งอยู่ในรอบเกมนี้');
  }

  if (room.activeSeatIndex !== seat.seatIndex) {
    const activeSeat = room.seats[room.activeSeatIndex];
    throw new Error(`ยังไม่ถึงตาคุณ (ตอนนี้ถึงตา ${activeSeat?.name || 'ผู้เล่นอื่น'})`);
  }

  if (expectedPhase && room.turnPhase !== expectedPhase) {
    if (expectedPhase === 'draw') {
      throw new Error('คุณหยิบไพ่ครบ 6 ใบแล้ว กรุณาทิ้งไพ่ 1 ใบหรือประกาศน็อก');
    }
    throw new Error('กรุณาจั่วจากกองกลางหรือเก็บไพ่ทิ้งล่าสุดก่อนทิ้งไพ่');
  }

  return seat;
}

function ensureDeckHasCards() {
  const room = memoryStore.room;
  if (room.deck.length > 0) return false;

  if (room.discardPile.length > 1) {
    const latest = room.discardPile.pop();
    const cleaned = room.discardPile.map(({ id, rank, suit }) => ({ id, rank, suit }));
    room.deck = shuffleArray(cleaned);
    room.discardPile = [latest];
    room.deckCount = room.deck.length;
    return true;
  }

  return false;
}

export async function performDrawFromDeck(playerId) {
  const seat = assertMyTurn(playerId, 'draw');
  const room = memoryStore.room;
  const hand = room.hands[playerId] || [];

  if (hand.length !== 5) {
    throw new Error('จำนวนไพ่ในมือไม่ถูกต้องสำหรับการจั่ว');
  }

  const reshuffled = ensureDeckHasCards();
  if (room.deck.length === 0) {
    throw new Error('ไม่มีไพ่เหลือในกองจั่วแล้ว กรุณาเก็บไพ่ทิ้งล่าสุด');
  }

  const drawnCard = room.deck.pop();
  hand.push(drawnCard);
  room.hands[playerId] = hand;
  seat.cardCount = hand.length;
  room.deckCount = room.deck.length;
  room.turnPhase = 'discard';
  room.lastDrawSource = 'deck';
  room.lastDrawCard = drawnCard;

  // เปิดวงแหวนเวทมนตร์บนโต๊ะหมุนตามเข็มช้าๆ ค้างไว้จนกว่าจะทิ้งไพ่
  room.tableRing = {
    id: makeActionId('ring'),
    state: 'spinning',
    colorA: seat.theme?.start || '#D98A4E',
    colorB: seat.theme?.end || '#FEF5D6',
    seatIndex: seat.seatIndex,
    updatedAt: Date.now()
  };

  const actionId = makeActionId('draw');
  room.lastAction = {
    id: actionId,
    type: 'draw_deck',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    playerTheme: seat.theme,
    at: Date.now()
  };

  const log = await pushActivityLog({
    type: 'draw',
    actorName: seat.name,
    actorAvatar: seat.avatar,
    message: reshuffled
      ? `${seat.name} สับกองไพ่เก่าแล้วจั่วไพ่ 1 ใบจากกองกลาง`
      : `${seat.name} จั่วไพ่ 1 ใบจากกองกลาง`,
    accent: '#D98A4E'
  });

  return {
    actionId,
    seat,
    drawnCard,
    reshuffled,
    log,
    toastText: reshuffled
      ? `กองจั่วหมด! สับกองไพ่ทิ้งกลับมาแล้ว • ${seat.name} จั่วไพ่ 1 ใบ`
      : `${seat.name} จั่วไพ่จากกองกลาง`
  };
}

export async function performTakeLatestDiscard(playerId) {
  const seat = assertMyTurn(playerId, 'draw');
  const room = memoryStore.room;
  const hand = room.hands[playerId] || [];

  if (hand.length !== 5) {
    throw new Error('จำนวนไพ่ในมือไม่ถูกต้องสำหรับการเก็บไพ่');
  }
  if (room.discardPile.length === 0) {
    throw new Error('ยังไม่มีไพ่ทิ้งให้เก็บ กรุณาจั่วจากกองกลาง');
  }

  const rawTaken = room.discardPile.pop();
  const takenCard = { id: rawTaken.id, rank: rawTaken.rank, suit: rawTaken.suit };
  hand.push(takenCard);
  room.hands[playerId] = hand;
  seat.cardCount = hand.length;
  room.turnPhase = 'discard';
  room.lastDrawSource = 'discard';
  room.lastDrawCard = takenCard;

  const fruitCol = BERRY_COLORS[takenCard.suit] || { colorA: '#2A9D8F', colorB: '#DCF5F0' };
  room.tableRing = {
    id: makeActionId('ring'),
    state: 'spinning',
    colorA: fruitCol.colorA,
    colorB: fruitCol.colorB,
    seatIndex: seat.seatIndex,
    updatedAt: Date.now()
  };

  const actionId = makeActionId('take');
  room.lastAction = {
    id: actionId,
    type: 'take_discard',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    card: takenCard,
    playerTheme: seat.theme,
    at: Date.now()
  };

  const label = formatCardLabel(takenCard);
  const log = await pushActivityLog({
    type: 'take',
    actorName: seat.name,
    actorAvatar: seat.avatar,
    message: `${seat.name} เก็บไพ่ทิ้งล่าสุด [${label}] ขึ้นมือ`,
    accent: '#2A9D8F'
  });

  return {
    actionId,
    seat,
    takenCard,
    log,
    toastText: `${seat.name} เก็บไพ่ [${label}] จากกองทิ้ง!`
  };
}

export async function performDiscardCard(playerId, cardId) {
  const seat = assertMyTurn(playerId, 'discard');
  const room = memoryStore.room;
  const hand = room.hands[playerId] || [];

  if (hand.length !== 6) {
    throw new Error('ต้องมีไพ่ 6 ใบในมือก่อนทิ้งไพ่');
  }

  const cardIdx = hand.findIndex((c) => c.id === cardId);
  if (cardIdx < 0) {
    throw new Error('ไม่พบไพ่ใบนี้ในมือของคุณ');
  }

  // ตรวจสอบไพ่ใบบนสุดก่อนหน้า เพื่อเช็กเงื่อนไขดวลพลังเวท (วางเลข/หน้าเดียวกันทับคนก่อน)
  const prevTop = room.discardPile[room.discardPile.length - 1] || null;

  const [discarded] = hand.splice(cardIdx, 1);
  room.hands[playerId] = hand;
  seat.cardCount = hand.length;

  room.discardPile.push({
    ...discarded,
    discardedByPlayerId: seat.playerId,
    discardedBySeatIndex: seat.seatIndex
  });

  // หมุนวงแหวนบนโต๊ะย้อนกลับ (ทวนเข็ม) แล้วสลายหายไป
  const fruitCol = BERRY_COLORS[discarded.suit] || { colorA: '#D98A4E', colorB: '#FDECD8' };
  room.tableRing = {
    id: room.tableRing?.id || makeActionId('ring'),
    state: 'reversing',
    colorA: fruitCol.colorA,
    colorB: fruitCol.colorB,
    seatIndex: seat.seatIndex,
    updatedAt: Date.now()
  };

  const nextSeatIdx = getNextOccupiedSeatIndex(seat.seatIndex);
  const nextSeat = room.seats[nextSeatIdx];
  const label = formatCardLabel(discarded);
  const actionId = makeActionId('discard');

  // เช็กว่าวางหน้าไพ่ (rank) เดียวกันทับไพ่ของคนก่อนหน้าหรือไม่
  const defenderSeat =
    prevTop &&
    prevTop.rank === discarded.rank &&
    prevTop.discardedByPlayerId &&
    prevTop.discardedByPlayerId !== seat.playerId
      ? room.seats.find((s) => s.occupied && s.playerId === prevTop.discardedByPlayerId)
      : null;

  if (defenderSeat && (room.hands[defenderSeat.playerId]?.length || 0) > 0) {
    // เกิดอีเวนต์ดวลพลังเวท! พักการส่งตาไว้ก่อนเพื่อให้ผู้เล่นเลือกว่าจะปะทะหรือปฏิเสธ
    room.lastDrawSource = null;
    room.lastDrawCard = null;
    room.duel = {
      id: makeActionId('duel'),
      phase: 'offer',
      triggerRank: discarded.rank,
      prevCard: { id: prevTop.id, rank: prevTop.rank, suit: prevTop.suit },
      newCard: { id: discarded.id, rank: discarded.rank, suit: discarded.suit },
      challengerId: seat.playerId,
      challengerSeatIndex: seat.seatIndex,
      challengerName: seat.name,
      challengerAvatar: seat.avatar,
      challengerTheme: seat.theme,
      defenderId: defenderSeat.playerId,
      defenderSeatIndex: defenderSeat.seatIndex,
      defenderName: defenderSeat.name,
      defenderAvatar: defenderSeat.avatar,
      defenderTheme: defenderSeat.theme,
      pendingNextSeatIndex: nextSeatIdx,
      round: 1,
      scores: { challenger: 0, defender: 0 },
      beamBalance: 0,
      choices: {},
      lastReveal: null,
      winnerId: null,
      loserId: null,
      winnerName: null,
      loserName: null,
      swappedDone: false,
      updatedAt: Date.now()
    };

    room.lastAction = {
      id: actionId,
      type: 'discard',
      actorName: seat.name,
      seatIndex: seat.seatIndex,
      nextSeatIndex: nextSeatIdx,
      card: discarded,
      triggeredDuel: true,
      at: Date.now()
    };

    const log = await pushActivityLog({
      type: 'system',
      actorName: seat.name,
      actorAvatar: '⚡',
      message: `⚡ ${seat.name} วาง [${label}] ทับ [${formatCardLabel(prevTop)}] ของ ${defenderSeat.name}! เกิดจังหวะดวลพลังเวท`,
      accent: '#8A6BC1'
    });

    return {
      actionId,
      seat,
      nextSeat,
      discarded,
      triggeredDuel: true,
      log,
      toastText: `⚡ วางหน้า ${discarded.rank} ทับ ${defenderSeat.name}! เลือกเปิดศึกดวลเวทหรือปฏิเสธได้เลย`
    };
  }

  // ทิ้งไพ่ปกติ ส่งตาให้คนถัดไป
  room.activeSeatIndex = nextSeatIdx;
  room.turnPhase = 'draw';
  room.lastDrawSource = null;
  room.lastDrawCard = null;
  room.lastAction = {
    id: actionId,
    type: 'discard',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    nextSeatIndex: nextSeatIdx,
    card: discarded,
    at: Date.now()
  };

  const log = await pushActivityLog({
    type: 'discard',
    actorName: seat.name,
    actorAvatar: seat.avatar,
    message: `${seat.name} ทิ้งไพ่ [${label}] ➔ ถึงตา ${nextSeat?.name || 'คนถัดไป'}`,
    accent: '#3B9AB2'
  });

  return {
    actionId,
    seat,
    nextSeat,
    discarded,
    triggeredDuel: false,
    log,
    toastText: `${seat.name} ทิ้ง [${label}] • ถึงตา ${nextSeat?.name || 'คนถัดไป'}`
  };
}

// =============================================================================
// ระบบดวลพลังเวท (Offer -> Decline / Accept -> RPS Best of 3 -> Explosion & Swap)
// =============================================================================
function evaluateRps(a, b) {
  if (a === b) return 'draw';
  if (
    (a === 'rock' && b === 'scissors') ||
    (a === 'scissors' && b === 'paper') ||
    (a === 'paper' && b === 'rock')
  ) {
    return 'challenger';
  }
  return 'defender';
}

export async function respondToDuelOffer({ playerId, accept }) {
  const room = memoryStore.room;
  const duel = room.duel;
  if (!duel || duel.phase !== 'offer') {
    throw new Error('ไม่มีคำท้าดวลพลังเวทที่รอตอบรับอยู่ในขณะนี้');
  }

  const isChallenger = playerId === duel.challengerId;
  const isDefender = playerId === duel.defenderId;
  if (!isChallenger && !isDefender) {
    throw new Error('เฉพาะผู้ที่เกี่ยวข้องกับการปะทะเท่านั้นที่ตัดสินใจได้');
  }

  if (!accept) {
    // ปฏิเสธการดวลเพื่อหลีกเลี่ยงการปะทะทันที
    const declinerName = isChallenger ? duel.challengerName : duel.defenderName;
    const nextSeatIdx = duel.pendingNextSeatIndex;
    const nextSeat = room.seats[nextSeatIdx];

    room.duel = null;
    room.activeSeatIndex = nextSeatIdx;
    room.turnPhase = 'draw';

    const log = await pushActivityLog({
      type: 'system',
      actorName: declinerName,
      actorAvatar: '🕊️',
      message: `🕊️ ${declinerName} ปฏิเสธการดวลพลังเวท หลีกเลี่ยงการปะทะ ➔ ถึงตา ${nextSeat?.name || 'คนถัดไป'}`,
      accent: '#5A9A6E'
    });

    return {
      accepted: false,
      log,
      toastText: `🕊️ ${declinerName} ปฏิเสธการดวล • ถึงตา ${nextSeat?.name || 'คนถัดไป'}`
    };
  }

  // เปิดศึกดวลพลังเวท!
  duel.phase = 'choosing';
  duel.updatedAt = Date.now();

  const log = await pushActivityLog({
    type: 'system',
    actorName: duel.challengerName,
    actorAvatar: '⚡',
    message: `⚡ เปิดศึกดวลพลังเวท! ${duel.challengerName} ปะทะ ${duel.defenderName} (เป่ายิ้งฉุบ ชนะ 2 ใน 3)`,
    accent: '#8A6BC1'
  });

  return {
    accepted: true,
    log,
    toastText: `⚡ ศึกดวลพลังเวทเริ่มขึ้นแล้ว! ${duel.challengerName} ⚔️ ${duel.defenderName}`
  };
}

export async function submitDuelChoice({ playerId, choice }) {
  const room = memoryStore.room;
  const duel = room.duel;
  if (!duel || duel.phase !== 'choosing') {
    throw new Error('ยังไม่ถึงจังหวะเลือกเป่ายิ้งฉุบ');
  }
  if (!VALID_RPS.includes(choice)) {
    throw new Error('ตัวเลือกเป่ายิ้งฉุบไม่ถูกต้อง');
  }
  if (playerId !== duel.challengerId && playerId !== duel.defenderId) {
    throw new Error('คุณไม่ได้อยู่ในศึกดวลครั้งนี้');
  }

  duel.choices[playerId] = choice;
  duel.updatedAt = Date.now();

  const cChoice = duel.choices[duel.challengerId];
  const dChoice = duel.choices[duel.defenderId];

  // หากเพิ่งเลือกคนเดียว รออีกฝ่าย
  if (!cChoice || !dChoice) {
    return { bothChosen: false, toastText: null };
  }

  // เลือกครบทั้งสองฝ่าย -> คำนวณผลยกนี้
  const outcome = evaluateRps(cChoice, dChoice);
  if (outcome === 'challenger') {
    duel.scores.challenger += 1;
  } else if (outcome === 'defender') {
    duel.scores.defender += 1;
  }

  // คำนวณแรงดันลำแสง (-100 ฝั่ง Defender ชนะขาด <-> +100 ฝั่ง Challenger ชนะขาด)
  const scoreDiff = duel.scores.challenger - duel.scores.defender;
  if (duel.scores.challenger >= 2) {
    duel.beamBalance = 100;
  } else if (duel.scores.defender >= 2) {
    duel.beamBalance = -100;
  } else {
    duel.beamBalance = Math.max(-70, Math.min(70, scoreDiff * 44));
  }

  duel.lastReveal = {
    round: duel.round,
    challengerChoice: cChoice,
    defenderChoice: dChoice,
    outcome
  };
  duel.phase = 'round_reveal';
  duel.updatedAt = Date.now();

  const duelIdSnapshot = duel.id;
  const reachedVictory = duel.scores.challenger >= 2 || duel.scores.defender >= 2;

  if (reachedVictory) {
    // หน่วง 1.25 วิ ให้เห็นผลเป่ายิ้งฉุบยกตัดสิน แล้วระเบิดพลัง + สุ่มสลับไพ่
    scheduleDuelStep(1250, 'duel:resolve_victory', async () => {
      const curr = memoryStore.room.duel;
      if (!curr || curr.id !== duelIdSnapshot) return;

      const challengerWon = curr.scores.challenger >= 2;
      const winnerId = challengerWon ? curr.challengerId : curr.defenderId;
      const loserId = challengerWon ? curr.defenderId : curr.challengerId;
      const winnerName = challengerWon ? curr.challengerName : curr.defenderName;
      const loserName = challengerWon ? curr.defenderName : curr.challengerName;
      const winnerSeatIndex = challengerWon ? curr.challengerSeatIndex : curr.defenderSeatIndex;
      const loserSeatIndex = challengerWon ? curr.defenderSeatIndex : curr.challengerSeatIndex;

      // สุ่มดึงไพ่ 1 ใบจากคู่อริ (ผู้แพ้) และสุ่มดึงไพ่ 1 ใบจากผู้ชนะสลับให้กัน
      const winnerHand = memoryStore.room.hands[winnerId] || [];
      const loserHand = memoryStore.room.hands[loserId] || [];
      let privateSwapPayloads = [];

      if (winnerHand.length > 0 && loserHand.length > 0) {
        const wIdx = Math.floor(Math.random() * winnerHand.length);
        const lIdx = Math.floor(Math.random() * loserHand.length);
        const cardFromWinner = winnerHand[wIdx];
        const cardFromLoser = loserHand[lIdx];

        winnerHand[wIdx] = cardFromLoser;
        loserHand[lIdx] = cardFromWinner;
        curr.swappedDone = true;

        privateSwapPayloads = [
          {
            playerId: winnerId,
            role: 'winner',
            opponentName: loserName,
            receivedCard: cardFromLoser,
            givenCard: cardFromWinner
          },
          {
            playerId: loserId,
            role: 'loser',
            opponentName: winnerName,
            receivedCard: cardFromWinner,
            givenCard: cardFromLoser
          }
        ];
      }

      curr.phase = 'finished';
      curr.winnerId = winnerId;
      curr.loserId = loserId;
      curr.winnerName = winnerName;
      curr.loserName = loserName;
      curr.updatedAt = Date.now();

      const log = await pushActivityLog({
        type: 'system',
        actorName: winnerName,
        actorAvatar: '💥',
        message: `💥 ${winnerName} ชนะดวลพลังเวท (${curr.scores.challenger}-${curr.scores.defender}) ระเบิดพลังใส่ ${loserName} และสุ่มสลับไพ่กันคนละ 1 ใบ!`,
        accent: '#D49A2A'
      });

      duelAsyncNotifier?.({
        toast: { text: log.message, accent: '#D49A2A' },
        syncHands: true,
        duelExplosion: {
          duelId: curr.id,
          winnerSeatIndex,
          loserSeatIndex,
          winnerTheme: challengerWon ? curr.challengerTheme : curr.defenderTheme,
          loserTheme: challengerWon ? curr.defenderTheme : curr.challengerTheme
        },
        privateSwapPayloads
      });

      // แสดงฉากระเบิดและสรุปผล 3.2 วิ แล้วส่งตาให้ผู้เล่นคนถัดไปต่อทันที
      scheduleDuelStep(3200, 'duel:close_and_advance', async () => {
        const latestDuel = memoryStore.room.duel;
        if (!latestDuel || latestDuel.id !== duelIdSnapshot) return;

        const nextIdx = latestDuel.pendingNextSeatIndex;
        const nextSeat = memoryStore.room.seats[nextIdx];
        memoryStore.room.duel = null;
        memoryStore.room.activeSeatIndex = nextIdx;
        memoryStore.room.turnPhase = 'draw';

        duelAsyncNotifier?.({
          toast: {
            text: `จบศึกดวลเวท • ถึงตา ${nextSeat?.name || 'ผู้เล่นคนถัดไป'}`,
            accent: '#2A9D8F'
          },
          syncHands: true
        });
      });
    });
  } else {
    // ยังไม่ครบ 2 แต้ม -> โชว์ผลยกนี้ 1.6 วิ แล้วเริ่มยกต่อไป
    scheduleDuelStep(1600, 'duel:next_round', async () => {
      const curr = memoryStore.room.duel;
      if (!curr || curr.id !== duelIdSnapshot) return;

      curr.round += 1;
      curr.choices = {};
      curr.phase = 'choosing';
      curr.updatedAt = Date.now();

      duelAsyncNotifier?.({
        toast: null,
        syncHands: true
      });
    });
  }

  let toastText = '⚡ พลังเวทปะทะเสมอกัน! เลือกเป่ายิ้งฉุบยกต่อไป';
  if (outcome === 'challenger') {
    toastText = `⚡ ${duel.challengerName} ดันลำแสงชนะยกที่ ${duel.round}! (${duel.scores.challenger}-${duel.scores.defender})`;
  } else if (outcome === 'defender') {
    toastText = `⚡ ${duel.defenderName} ดันลำแสงสวนกลับยกที่ ${duel.round}! (${duel.scores.challenger}-${duel.scores.defender})`;
  }

  return { bothChosen: true, outcome, toastText };
}

export async function performDeclareKnock(playerId) {
  const seat = assertMyTurn(playerId, 'discard');
  const room = memoryStore.room;
  const hand = room.hands[playerId] || [];

  const winningPairs = findWinningPairs(hand);
  if (!winningPairs) {
    throw new Error('ไพ่ในมือยังไม่ครบ 3 คู่ที่ถูกต้องตามกติกาผสมสิบ');
  }

  const isInstantKnock = room.lastDrawSource === 'initial';
  const isDiscardKnock = room.lastDrawSource === 'discard';

  let rewardCoins = GAME_CONFIG.SCORING.BASE_WIN_COINS;
  let knockBadge = 'น็อกผสมสิบ!';
  if (isInstantKnock) {
    rewardCoins += GAME_CONFIG.SCORING.INSTANT_KNOCK_BONUS;
    knockBadge = 'น็อกทันทีตั้งแต่แจก 6 ใบ!';
  } else if (isDiscardKnock) {
    rewardCoins += GAME_CONFIG.SCORING.TAKE_DISCARD_KNOCK_BONUS;
    knockBadge = 'เก็บไพ่ทิ้งแล้วน็อก!';
  }

  const consolationCoins = GAME_CONFIG.SCORING.LOSER_CONSOLATION_COINS;
  const occupiedSeats = room.seats.filter((s) => s.occupied && s.playerId);
  const participantIds = occupiedSeats.map((s) => s.playerId);

  const updatedPlayers = await recordRoundOutcome({
    winnerId: playerId,
    participantIds,
    winnerReward: rewardCoins,
    consolationCoins,
    isInstantKnock
  });

  for (const s of occupiedSeats) {
    const updated = updatedPlayers.get(s.playerId);
    if (updated) {
      s.coins = updated.coins;
      s.wins = updated.wins;
    }
    s.ready = false;
  }

  const pairDescriptions = winningPairs.map(([a, b]) => {
    const isSameFace = GAME_CONFIG.CARDS.SAME_RANK_ONLY.includes(a.rank);
    return `${formatCardLabel(a)} + ${formatCardLabel(b)} (${isSameFace ? 'คู่หน้าเดียวกัน' : 'ผสมสิบ'})`;
  });

  const step1Text = isInstantKnock
    ? `${seat.name} เปิดไพ่เริ่มต้นทั้ง 6 ใบในมือแรกแล้วจับคู่ลงตัวครบทุกใบโดยไม่ต้องรอจั่ว!`
    : isDiscardKnock
      ? `${seat.name} ตาไวคว้าไพ่ทิ้งล่าสุด [${formatCardLabel(room.lastDrawCard)}] ขึ้นมือเป็นจิ๊กซอว์ชิ้นสุดท้าย`
      : `${seat.name} ลุ้นจั่วไพ่ใบเด็ดจากกองกลางได้ [${formatCardLabel(room.lastDrawCard)}] เข้าชุดพอดีเป๊ะ`;

  const step2Text = `หงายไพ่ครบ 3 คู่บนโต๊ะกลม: ${pairDescriptions.join(' • ')}`;

  const step3Text = `${seat.name} ชนะรอบที่ ${room.roundNumber} รับรางวัล +${rewardCoins} เหรียญ (เพื่อนร่วมโต๊ะรับกำลังใจคนละ +${consolationCoins} เหรียญ)`;

  const roundResult = {
    roundNumber: room.roundNumber,
    knockBadge,
    isInstantKnock,
    isDiscardKnock,
    rewardCoins,
    consolationCoins,
    winner: {
      playerId: seat.playerId,
      name: seat.name,
      avatar: seat.avatar,
      theme: seat.theme,
      coins: seat.coins,
      wins: seat.wins
    },
    winningPairs,
    storySteps: [
      { step: 1, label: 'จังหวะเริ่มต้น', text: step1Text },
      { step: 2, label: 'จังหวะหักมุม — หงาย 3 คู่', text: step2Text },
      { step: 3, label: 'ผลลัพธ์รอบนี้', text: step3Text }
    ],
    endedAt: new Date().toISOString()
  };

  clearDuelTimers();
  room.status = 'round_over';
  room.duel = null;
  room.tableRing = null;
  room.lastRoundResult = roundResult;
  room.lastAction = {
    id: makeActionId('knock'),
    type: 'knock',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    at: Date.now()
  };

  const log = await pushActivityLog({
    type: 'knock',
    actorName: seat.name,
    actorAvatar: '👑',
    message: `👑 ${seat.name} ประกาศน็อกชนะรอบที่ ${room.roundNumber}! (${knockBadge}) +${rewardCoins} เหรียญ`,
    accent: '#D49A2A'
  });

  return {
    roundResult,
    updatedPlayers,
    log,
    toastText: `👑 ${seat.name} ประกาศน็อก! ชนะรอบที่ ${room.roundNumber} (+${rewardCoins} เหรียญ)`
  };
}

export function handleSeatVacatedDuringPlay(vacatedSeatIndex, vacatedPlayerId) {
  const room = memoryStore.room;
  if (room.status !== 'playing') return { aborted: false };

  const leftCards = room.hands[vacatedPlayerId] || [];
  delete room.hands[vacatedPlayerId];
  if (leftCards.length > 0) {
    room.deck = shuffleArray([...room.deck, ...leftCards]);
    room.deckCount = room.deck.length;
  }

  // หากมีคนออกระหว่างดวลเวท ให้ยกเลิกการดวลเพื่อกันเกมค้าง
  if (
    room.duel &&
    (room.duel.challengerId === vacatedPlayerId || room.duel.defenderId === vacatedPlayerId)
  ) {
    clearDuelTimers();
    const fallbackNext = getNextOccupiedSeatIndex(vacatedSeatIndex);
    room.duel = null;
    room.activeSeatIndex = fallbackNext;
    room.turnPhase = 'draw';
  }

  const remaining = room.seats.filter((s) => s.occupied);
  if (remaining.length < GAME_CONFIG.TABLE.MIN_PLAYERS) {
    clearDuelTimers();
    room.status = 'waiting';
    room.deck = [];
    room.deckCount = 52;
    room.discardPile = [];
    room.hands = {};
    room.duel = null;
    room.tableRing = null;
    remaining.forEach((s) => {
      s.ready = false;
      s.cardCount = 0;
    });
    return { aborted: true };
  }

  if (room.activeSeatIndex === vacatedSeatIndex) {
    room.activeSeatIndex = getNextOccupiedSeatIndex(vacatedSeatIndex);
    room.turnPhase = 'draw';
    room.tableRing = null;
  }

  return { aborted: false };
}