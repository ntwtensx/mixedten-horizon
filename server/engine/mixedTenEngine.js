import { GAME_CONFIG, isValidMixedTenPair } from '../config/gameConfig.js';
import { memoryStore, pushActivityLog } from '../models/db.js';
import { recordRoundOutcome } from './playerService.js';

const BERRY_LABEL = {
  hearts: 'สตรอเบอร์รี่',
  diamonds: 'ราสเบอร์รี่',
  clubs: 'บลูเบอร์รี่',
  spades: 'แบล็กเบอร์รี่'
};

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

export function getPrivateHandPayload(playerId) {
  const room = memoryStore.room;
  const cards = room.hands[playerId] ? [...room.hands[playerId]] : [];
  const mySeat = room.seats.find((s) => s.occupied && s.playerId === playerId) || null;
  const isMyTurn =
    room.status === 'playing' &&
    Boolean(mySeat) &&
    room.activeSeatIndex === mySeat.seatIndex;
  const winningPairs = cards.length === 6 ? findWinningPairs(cards) : null;

  return {
    cards,
    isMyTurn,
    turnPhase: isMyTurn ? room.turnPhase : null,
    canDrawDeck: isMyTurn && room.turnPhase === 'draw' && (room.deck.length > 0 || room.discardPile.length > 1),
    canTakeDiscard: isMyTurn && room.turnPhase === 'draw' && room.discardPile.length > 0,
    canDiscard: isMyTurn && room.turnPhase === 'discard' && cards.length === 6,
    canKnock: isMyTurn && room.turnPhase === 'discard' && Boolean(winningPairs),
    winningPairs
  };
}

export function dealRoundHands(firstSeatIndex) {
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

  room.deck = deck;
  room.deckCount = deck.length;
  room.discardPile = [];
  room.hands = hands;
  room.activeSeatIndex = firstSeatIndex;
  room.turnPhase = 'discard';
  room.lastDrawSource = 'initial';
  room.lastDrawCard = null;
  room.lastRoundResult = null;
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
    room.deck = shuffleArray(room.discardPile);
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

  const takenCard = room.discardPile.pop();
  hand.push(takenCard);
  room.hands[playerId] = hand;
  seat.cardCount = hand.length;
  room.turnPhase = 'discard';
  room.lastDrawSource = 'discard';
  room.lastDrawCard = takenCard;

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

  const [discarded] = hand.splice(cardIdx, 1);
  room.hands[playerId] = hand;
  seat.cardCount = hand.length;
  room.discardPile.push(discarded);

  const nextSeatIdx = getNextOccupiedSeatIndex(seat.seatIndex);
  room.activeSeatIndex = nextSeatIdx;
  room.turnPhase = 'draw';
  room.lastDrawSource = null;
  room.lastDrawCard = null;

  const actionId = makeActionId('discard');
  room.lastAction = {
    id: actionId,
    type: 'discard',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    nextSeatIndex: nextSeatIdx,
    card: discarded,
    at: Date.now()
  };

  const label = formatCardLabel(discarded);
  const nextSeat = room.seats[nextSeatIdx];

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
    log,
    toastText: `${seat.name} ทิ้ง [${label}] • ถึงตา ${nextSeat?.name || 'คนถัดไป'}`
  };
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

  room.status = 'round_over';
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

  const remaining = room.seats.filter((s) => s.occupied);
  if (remaining.length < GAME_CONFIG.TABLE.MIN_PLAYERS) {
    room.status = 'waiting';
    room.deck = [];
    room.deckCount = 52;
    room.discardPile = [];
    room.hands = {};
    remaining.forEach((s) => {
      s.ready = false;
      s.cardCount = 0;
    });
    return { aborted: true };
  }

  if (room.activeSeatIndex === vacatedSeatIndex) {
    room.activeSeatIndex = getNextOccupiedSeatIndex(vacatedSeatIndex);
    room.turnPhase = 'draw';
  }

  return { aborted: false };
}