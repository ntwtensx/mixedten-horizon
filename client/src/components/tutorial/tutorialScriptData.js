/**
 * ชุดข้อมูลและฉากล็อกผล (Locked Scripted Seed) สำหรับทูทอเรียลไกด์นางฟ้าสีทอง 7 บท
 */

export const ALL_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const ALL_SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];

export const PAIR_EXAMPLES = {
  sumTen: [
    { a: { rank: 'A', suit: 'hearts' }, b: { rank: '9', suit: 'clubs' }, formula: '1 + 9 = 10' },
    { a: { rank: '2', suit: 'diamonds' }, b: { rank: '8', suit: 'spades' }, formula: '2 + 8 = 10' },
    { a: { rank: '3', suit: 'clubs' }, b: { rank: '7', suit: 'hearts' }, formula: '3 + 7 = 10' },
    { a: { rank: '4', suit: 'spades' }, b: { rank: '6', suit: 'diamonds' }, formula: '4 + 6 = 10' },
    { a: { rank: '5', suit: 'hearts' }, b: { rank: '5', suit: 'spades' }, formula: '5 + 5 = 10' }
  ],
  sameFace: [
    { a: { rank: '10', suit: 'hearts' }, b: { rank: '10', suit: 'clubs' }, formula: '10 คู่ 10' },
    { a: { rank: 'J', suit: 'diamonds' }, b: { rank: 'J', suit: 'spades' }, formula: 'J คู่ J' },
    { a: { rank: 'Q', suit: 'clubs' }, b: { rank: 'Q', suit: 'hearts' }, formula: 'Q คู่ Q' },
    { a: { rank: 'K', suit: 'spades' }, b: { rank: 'K', suit: 'diamonds' }, formula: 'K คู่ K' }
  ]
};

// ฉากล็อกผลบทที่ 3 & 4: ผู้เล่น 3 คน (คนแรกได้ 6 ใบ ทิ้ง J สตรอว์เบอร์รี -> คนที่สองถือ 5 ใบ เลือกกองจั่วหรือเก็บ J ลงมือ)
export const LOCKED_DEMO_TABLE = {
  players: [
    { id: 'demo-1', name: 'มีนา (คนแรก)', avatar: '🦊', role: 'เริ่มก่อน 6 ใบ' },
    { id: 'demo-2', name: 'ก้อง (คนที่ 2)', avatar: '🐻', role: 'เริ่มต้น 5 ใบ' },
    { id: 'demo-3', name: 'ฟ้า (คนที่ 3)', avatar: '🐰', role: 'เริ่มต้น 5 ใบ' }
  ],
  firstPlayerSixHand: [
    { id: 'fp-1', rank: 'A', suit: 'hearts', pairTag: 'คู่ 1' },
    { id: 'fp-2', rank: '9', suit: 'clubs', pairTag: 'คู่ 1' },
    { id: 'fp-3', rank: '4', suit: 'diamonds', pairTag: 'คู่ 2' },
    { id: 'fp-4', rank: '6', suit: 'spades', pairTag: 'คู่ 2' },
    { id: 'fp-5', rank: '8', suit: 'diamonds', pairTag: null },
    { id: 'fp-6', rank: 'J', suit: 'hearts', pairTag: null, willDiscard: true }
  ],
  discardedByFirst: { id: 'fp-6', rank: 'J', suit: 'hearts' },
  secondPlayerFiveHand: [
    { id: 'sp-1', rank: '2', suit: 'spades', pairTag: 'คู่ 1' },
    { id: 'sp-2', rank: '8', suit: 'clubs', pairTag: 'คู่ 1' },
    { id: 'sp-3', rank: '10', suit: 'hearts', pairTag: 'คู่ 2' },
    { id: 'sp-4', rank: '10', suit: 'diamonds', pairTag: 'คู่ 2' },
    { id: 'sp-5', rank: 'J', suit: 'spades', pairTag: null, matchesDiscard: true }
  ],
  deckMysteryPreview: { id: 'dk-1', rank: '3', suit: 'hearts' }
};

// ฉากล็อกผลบทที่ 5: มือครบ 3 คู่เต็ม (6 ใบ) -> ปุ่มน็อกสีทองเด้งขึ้นทันที
export const LOCKED_WINNING_HAND = [
  { id: 'win-1', rank: 'A', suit: 'hearts', pairIndex: 0, pairLabel: 'คู่ 1 (1+9)' },
  { id: 'win-2', rank: '9', suit: 'clubs', pairIndex: 0, pairLabel: 'คู่ 1 (1+9)' },
  { id: 'win-3', rank: '3', suit: 'diamonds', pairIndex: 1, pairLabel: 'คู่ 2 (3+7)' },
  { id: 'win-4', rank: '7', suit: 'spades', pairIndex: 1, pairLabel: 'คู่ 2 (3+7)' },
  { id: 'win-5', rank: 'Q', suit: 'hearts', pairIndex: 2, pairLabel: 'คู่ 3 (Q-Q)' },
  { id: 'win-6', rank: 'Q', suit: 'clubs', pairIndex: 2, pairLabel: 'คู่ 3 (Q-Q)' }
];

// ฉากบทที่ 6: โชว์เฉพาะหน้าตาและชื่อการ์ดพิเศษ (ห้ามเฉลยอีเวนต์! ให้ผู้เล่นไปลุ้นเองในเกม)
export const MYSTERY_SPECIAL_CARDS = [
  {
    id: 'spec-wild',
    kind: 'golden_wild',
    name: 'เบอร์รี่ทองคำ',
    badge: '???',
    colorA: '#F59E0B',
    colorB: '#FEF08A',
    bg: 'linear-gradient(155deg, #FFFDF2 0%, #FFF3C4 52%, #FCE08B 100%)',
    border: '#E6A817'
  },
  {
    id: 'spec-burn',
    kind: 'rainbow_burn',
    name: 'เพลิงสีรุ้ง',
    badge: '???',
    colorA: '#EC4899',
    colorB: '#38BDF8',
    bg: 'linear-gradient(145deg, #2D124D 0%, #6D28D9 46%, #EC4899 100%)',
    border: '#F0ABFC'
  },
  {
    id: 'spec-witch',
    kind: 'berry_witch',
    name: 'แม่มดเบอร์รี่ทั้ง 4',
    badge: '???',
    colorA: '#7C3AED',
    colorB: '#C4B5FD',
    bg: 'linear-gradient(150deg, #1E1038 0%, #4C1D95 58%, #7C3AED 100%)',
    border: '#DDD6FE'
  },
  {
    id: 'spec-fairy',
    kind: 'berry_fairy',
    name: 'นางฟ้าเบอร์รี่ทั้ง 4',
    badge: '???',
    colorA: '#0EA5E9',
    colorB: '#F472B6',
    bg: 'linear-gradient(150deg, #0F274A 0%, #1D4ED8 48%, #EC4899 100%)',
    border: '#BAE6FD'
  },
  {
    id: 'spec-cat',
    kind: 'black_cat',
    name: 'แมวดำตามติด',
    badge: '???',
    colorA: '#F59E0B',
    colorB: '#4C1D95',
    bg: 'linear-gradient(160deg, #24163D 0%, #110A1E 54%, #2E1448 100%)',
    border: '#F59E0B'
  }
];

// ฉากบทที่ 7: ระบบรูน 12 ชนิดแบ่งระดับความหายาก
export const TUTORIAL_RUNE_GROUPS = [
  {
    rarity: 'common',
    label: 'ระดับทั่วไป',
    badgeBg: 'rgba(148, 163, 184, 0.22)',
    badgeColor: '#475569',
    items: [
      { type: 'astral_peek', name: 'เนตรคริสตัล', short: 'ส่อง 2 ใบ' },
      { type: 'sticky_honey', name: 'น้ำผึ้งสุดเหนียว', short: 'กับดักกองจั่ว' },
      { type: 'inferno_chili', name: 'พริกเผาปาก', short: 'เร่งทิ้ง 2 วิ' }
    ]
  },
  {
    rarity: 'rare',
    label: 'ระดับหายาก',
    badgeBg: 'rgba(14, 165, 233, 0.18)',
    badgeColor: '#0369A1',
    items: [
      { type: 'carousel', name: 'วงเวียนสลับ', short: 'ส่งวนทั้งโต๊ะ' },
      { type: 'acidic_brew', name: 'น้ำยากรด', short: 'ละลายการ์ด' },
      { type: 'phantom_bloom', name: 'กุหลาบหลอน', short: 'คว่ำวิ่งสลับ' },
      { type: 'spore_veil', name: 'หมอกสปอร์', short: 'พรางกองทิ้ง 2 เทิร์น' },
      { type: 'frost_seal', name: 'ผนึกน้ำแข็ง', short: 'ห้ามเก็บกองทิ้ง' },
      { type: 'chrono_sandglass', name: 'นาฬิกาทรายย้อนกระแส', short: 'สลับทิศเทิร์น' }
    ]
  },
  {
    rarity: 'epic',
    label: 'ระดับตำนาน',
    badgeBg: 'rgba(245, 158, 11, 0.22)',
    badgeColor: '#B45309',
    items: [
      { type: 'black_hole', name: 'หลุมดำดูด', short: 'ยำคืนกองจั่ว' },
      { type: 'mischief_tea', name: 'ชาปั่นป่วน', short: 'สับมือใหม่ 5 ใบ' },
      { type: 'news_owl', name: 'นกฮูกบอกข่าว', short: 'ส่องครบทุกใบ' }
    ]
  }
];

export const TUTORIAL_STEPS = [
  {
    id: 'core-deck',
    index: 0,
    badge: 'บทที่ 1/7 • รู้จักสำรับการ์ด',
    title: 'การ์ดเบอร์รี่หลัก 52 ใบ',
    subtitle: 'ครบ 4 รสเบอร์รี่ ตั้งแต่ A ถึง K',
    mood: 'wave',
    autoDurationMs: 8500,
    fairySpeech:
      'สวัสดีจ้า! เราคือนางฟ้าสีทอง ✨ เกมจับคู่ผสมสิบใช้การ์ดหลัก 52 ใบ แบ่งเป็น 4 ชนิดเบอร์รี่ และมีหน้าการ์ดตั้งแต่ A (เท่ากับ 1), 2–10 ไปจนถึง J, Q, K เลยนะ!',
    highlights: [
      'A มีค่าเท่ากับ 1 และ 2–9 มีค่าตามตัวเลขบนหน้าการ์ด',
      '10, J, Q, K เป็นกลุ่มการ์ดคู่เหมือนที่จับคู่กับหน้าเดียวกัน',
      'ชนิดของผลเบอร์รี่ทั้ง 4 สามารถจับคู่ข้ามกันได้อย่างอิสระ'
    ]
  },
  {
    id: 'pairing-rules',
    index: 1,
    badge: 'บทที่ 2/7 • กติกาการจับคู่',
    title: 'บวกกันให้ได้ 10 • หรือคู่หน้าเหมือน',
    subtitle: 'จำง่ายๆ แค่ 2 กฎหลักเท่านั้น',
    mood: 'point',
    autoDurationMs: 9500,
    fairySpeech:
      'เป้าหมายคือจับคู่ให้ครบ 3 คู่ (6 ใบ)! เลข A–9 ให้บวกกันได้ 10 ส่วน 10 ต้องคู่ 10 และ J, Q, K ก็ต้องคู่การ์ดหน้าเดียวกันของมันเองเท่านั้นนะ!',
    highlights: [
      'คู่บวกได้ 10: A+9, 2+8, 3+7, 4+6 และ 5+5 (ต่างเบอร์รี่คู่กันได้)',
      'คู่หน้าเหมือน: 10 คู่ 10 • J คู่ J • Q คู่ Q • K คู่ K เท่านั้น',
      'การ์ดที่เข้าคู่แล้วในมือจะเรียงชิดกันพร้อมเปล่งออร่าให้ดูง่ายอัตโนมัติ'
    ]
  },
  {
    id: 'deal-and-first-turn',
    index: 2,
    badge: 'บทที่ 3/7 • แจกการ์ด & คนแรก',
    title: 'แจกคนละ 5 ใบ • คนแรกได้ 6 ใบ',
    subtitle: 'ดูตัวอย่างล็อกผลตั้งแต่เปิดเกมจริง',
    mood: 'point',
    autoDurationMs: 10000,
    fairySpeech:
      'เริ่มเกมระบบจะแจกการ์ดวนรอบโต๊ะ คนทั่วไปได้ 5 ใบ ส่วนคนแรกได้ 6 ใบ! ถ้าคนแรกยังไม่ครบ 3 คู่ ไม่ต้องจั่วเพิ่ม—เลือกทิ้งการ์ดเศษ 1 ใบลงกองทิ้งแล้วจบเทิร์นได้เลย',
    highlights: [
      'ผู้เล่นคนแรกได้ 6 ใบ: ถ้าเปิดมาครบ 3 คู่พอดีสามารถ "ประกาศน็อกทันที" ได้โบนัสเพิ่ม!',
      'ถ้ายังไม่ครบ 3 คู่ (ตัวอย่างนี้มี 2 คู่ + เศษ 2 ใบ) ให้เลือกทิ้ง 1 ใบเพื่อเหลือ 5 ใบ',
      'ใบที่ทิ้งจะวางหงายอยู่บนสุดของ "กองทิ้ง" เพื่อให้คนถัดไปเห็นชัดเจน'
    ]
  },
  {
    id: 'draw-vs-discard',
    index: 3,
    badge: 'บทที่ 4/7 • จังหวะจั่วและทิ้งจริง',
    title: 'จั่วจากกองจั่ว ➔ ทิ้ง ➔ วนกลับมาเก็บกองทิ้งล่าสุด',
    subtitle: 'ดูลูปการเล่นจริงบนฝั่งของคุณ (ทุกคนเห็นบนหน้าจอตัวเอง)',
    mood: 'point',
    autoDurationMs: 16800,
    fairySpeech:
      'ดูบนฝั่งมือคุณเลยนะ! รอบแรกจั่วจาก "กองจั่ว" แล้วทิ้ง 1 ใบ พอวนไปเพื่อนแล้วกลับมาหาเรา รอบสองลองเก็บใบล่าสุดจาก "กองทิ้ง" แล้วทิ้งจบเทิร์นดูสิ!',
    highlights: [
      'กองจั่ว (การ์ดคว่ำ): จั่วการ์ดใหม่จากสำรับเดิม มีลุ้นเจอการ์ดพิเศษและรูนลับ',
      'กองทิ้ง (การ์ดหงาย): เก็บใบล่าสุดที่คนก่อนเพิ่งทิ้ง รู้หน้าการ์ดชัวร์ๆ (เช่น เก็บ J มาคู่ J ในมือ!)',
      'หลังหยิบครบ 6 ใบ หากยังไม่ชนะให้แตะ 2 ครั้งหรือปัดการ์ดขึ้นเพื่อทิ้ง 1 ใบจบเทิร์น'
    ]
  },
  {
    id: 'winning-knock',
    index: 4,
    badge: 'บทที่ 5/7 • วิธีชนะ & กติกาปั่นบนโต๊ะ',
    title: 'ครบ 3 คู่เมื่อไร กด "ประกาศน็อก!"',
    subtitle: 'ปิดรอบรับเหรียญ + ระวังคอมโบพิเศษบนกองทิ้ง',
    mood: 'celebrate',
    autoDurationMs: 10000,
    fairySpeech:
      'เย้! ทันทีที่ในมือ 6 ใบเข้าคู่ครบ 3 คู่เต็ม ปุ่มสีทอง "ประกาศน็อก!" จะเด้งขึ้นมา กดปุ๊บชนะรอบทันที! แถมบนโต๊ะยังมีศึกดวลเวทและพายุเบอร์รี่ให้ลุ้นด้วยนะ',
    highlights: [
      'ครบ 3 คู่ (6 ใบ) ในเทิร์นตัวเอง ➔ กดปุ่มสีทอง "ประกาศน็อก!" ปิดเกมรับเหรียญรางวัล',
      '⚡ ดวลเวท: ทิ้งเลขเดียวกับใบล่าสุดของเพื่อน = เปิดศึกเป่ายิ้งฉุบแย่งการ์ด!',
      '🌪️ พายุเบอร์รี่: ทิ้งผลเบอร์รี่ชนิดเดียวกันติดกันครบ 3 ครั้ง = ยำการ์ดเบอร์รี่นั้นทั้งโต๊ะ!'
    ]
  },
  {
    id: 'mystery-special-cards',
    index: 5,
    badge: 'บทที่ 6/7 • การ์ดพิเศษปริศนา',
    title: '5 การ์ดลับที่ซ่อนอยู่ในกองจั่ว',
    subtitle: 'ขออุบความสามารถไว้เป็นความลับนะ 🤫',
    mood: 'mystery',
    autoDurationMs: 9000,
    fairySpeech:
      'จุ๊ๆ... ในกองจั่วยังมีการ์ดพิเศษ 5 กลุ่มนี้ซ่อนกระจายอยู่ด้วยนะ! แต่เราขอโชว์แค่หน้าตากับชื่อไว้ก่อน ส่วนอีเวนต์สุดปั่นจะเป็นยังไง... ต้องไปจั่วเจอกันเองบนโต๊ะจ้า!',
    highlights: [
      'การ์ดพิเศษจะถูกสับกระจายจังหวะไว้ในกองจั่ว ไม่โผล่ติดกันรัวๆ',
      'หน้าตาและเอฟเฟกต์แต่ละใบไม่เหมือนกันเลย เตรียมรับมือให้ดี!',
      'อยากรู้ว่าแต่ละใบทำอะไรได้บ้าง ลองกดพร้อมแล้วไปจั่วเจอกันจริงได้เลย'
    ]
  },
  {
    id: 'rune-system',
    index: 6,
    badge: 'บทที่ 7/7 • ระบบรูนอักขระ',
    title: 'กระเป๋ารูน 3 ช่อง & รูน 12 ชนิด',
    subtitle: 'สุ่มแนบตอนจั่ว • แบ่งระดับความหายาก • ไม่มีทางซ้ำในกระเป๋า',
    mood: 'celebrate',
    autoDurationMs: 10500,
    fairySpeech:
      'สุดท้ายคือระบบรูน! เวลากดจั่วการ์ดปกติจะมีโอกาสสุ่มได้รูนเก็บไว้ในกระเป๋าขวา 3 ช่อง (ไม่ซ้ำชนิดกัน) กดใช้ได้เลย รูนจะทำงานทันทีเมื่อจบเทิร์นนั้น พร้อมแล้วไปลุยกันเลย!',
    highlights: [
      'รูนแบ่งความหายาก 3 ระดับ (ทั่วไป / หายาก / ตำนาน) และกันรูนซ้ำในกระเป๋า 100%',
      'กดใช้รูนจากกระเป๋าได้ตลอด (กดซ้ำเพื่อยกเลิกได้) บางรูนเลือกชนิดเบอร์รี่หรือกองที่จะวางกับดักได้',
      '✦ ดาวสี่แฉกสีรุ้งเหนือกระเป๋ารูนจะส่องแสงเตือนทั้งโต๊ะเมื่อมีคนตั้งรูนอีเวนต์ใหญ่รอทำงาน'
    ]
  }
];
