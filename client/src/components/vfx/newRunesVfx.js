import { drawGlowSprite, drawMistSprite, drawStarSprite } from './vfxSprites';

const SUIT_HEX = {
  hearts: { a: '#E55362', b: '#FDE047', deep: '#9F1239' },
  diamonds: { a: '#D9548B', b: '#FDE047', deep: '#831843' },
  clubs: { a: '#3B7FB8', b: '#FDE047', deep: '#1E3A8A' },
  spades: { a: '#6A4FA3', b: '#FDE047', deep: '#3B0764' }
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function quadBezier(p0, p1, p2, t) {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function getTableOrbitMetrics() {
  const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const h = typeof window !== 'undefined' ? window.innerHeight : 720;
  let cx = w * 0.5;
  let cy = h * 0.43;

  if (typeof document !== 'undefined') {
    const deckEl = document.querySelector('[data-vfx-anchor="deck"]');
    const discEl = document.querySelector('[data-vfx-anchor="discard"]');
    if (deckEl && discEl) {
      const dr = deckEl.getBoundingClientRect();
      const cr = discEl.getBoundingClientRect();
      if (dr.width > 0 && cr.width > 0) {
        cx = (dr.left + dr.width / 2 + cr.left + cr.width / 2) / 2;
        cy = (dr.top + dr.height / 2 + cr.top + cr.height / 2) / 2;
      }
    }
  }

  const rx = Math.min(w * 0.34, 270);
  const ry = Math.min(h * 0.21, 150);
  return { cx, cy, rx, ry };
}

// =============================================================================
// ตัววาดวัตถุเฉพาะตัว (Canvas 2D Vector + Glow)
// =============================================================================
function drawHoneyJar(ctx, x, y, tiltRad, scale, alpha, accentColor, honeyFillRatio = 0.72) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tiltRad);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // แสงออร่าสีทองรอบโหล
  drawGlowSprite(ctx, 0, 2, 46, '#F59E0B', alpha * 0.42, '#FEF08A');

  // ตัวโหลแก้วทรงป้อม
  ctx.beginPath();
  ctx.moveTo(-13, -18);
  ctx.lineTo(13, -18);
  ctx.quadraticCurveTo(15, -13, 18, -8);
  ctx.bezierCurveTo(23, 2, 22, 18, 15, 23);
  ctx.quadraticCurveTo(0, 27, -15, 23);
  ctx.bezierCurveTo(-22, 18, -23, 2, -18, -8);
  ctx.quadraticCurveTo(-15, -13, -13, -18);
  ctx.closePath();

  const jarGrad = ctx.createLinearGradient(-18, -16, 18, 24);
  jarGrad.addColorStop(0, 'rgba(255, 251, 235, 0.92)');
  jarGrad.addColorStop(0.35, 'rgba(253, 224, 71, 0.75)');
  jarGrad.addColorStop(1, 'rgba(217, 119, 6, 0.85)');
  ctx.fillStyle = jarGrad;
  ctx.fill();

  // เนื้อน้ำผึ้งข้นผสมสีเบอร์รี่ด้านในโหล
  ctx.save();
  ctx.clip();
  const liquidTop = 24 - 40 * clamp01(honeyFillRatio);
  const liqGrad = ctx.createLinearGradient(0, liquidTop, 0, 26);
  liqGrad.addColorStop(0, '#FDE047');
  liqGrad.addColorStop(0.45, '#F59E0B');
  liqGrad.addColorStop(1, accentColor || '#B45309');
  ctx.fillStyle = liqGrad;
  ctx.fillRect(-26, liquidTop, 52, 46);
  ctx.restore();

  // ขอบโหลแก้ว + ริบบิ้นสีเบอร์รี่ที่คอโหล
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = accentColor || '#D94B5A';
  ctx.beginPath();
  ctx.roundRect(-14, -15, 28, 6, 3);
  ctx.fill();

  // ปากโหลแก้ว
  ctx.fillStyle = '#FEF3C7';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-14.5, -24, 29, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  // ไฮไลต์เงาแก้ว
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(-9, 3, 3.2, 9.5, -0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawAcidFlask(ctx, x, y, tiltRad, scale, alpha, liquidRatio = 0.75) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tiltRad);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  drawGlowSprite(ctx, 0, 6, 48, '#84CC16', alpha * 0.48, '#BEF264');

  // ขวดแก้วรูปกรวย Erlenmeyer
  ctx.beginPath();
  ctx.moveTo(-7, -23);
  ctx.lineTo(7, -23);
  ctx.lineTo(7, -10);
  ctx.lineTo(22, 16);
  ctx.quadraticCurveTo(24, 23, 16, 24);
  ctx.lineTo(-16, 24);
  ctx.quadraticCurveTo(-24, 23, -22, 16);
  ctx.lineTo(-7, -10);
  ctx.closePath();

  ctx.fillStyle = 'rgba(11, 31, 20, 0.86)';
  ctx.fill();

  ctx.save();
  ctx.clip();
  const topY = 24 - 36 * clamp01(liquidRatio);
  const acidGrad = ctx.createLinearGradient(0, topY, 0, 26);
  acidGrad.addColorStop(0, '#D9F99D');
  acidGrad.addColorStop(0.45, '#84CC16');
  acidGrad.addColorStop(1, '#15803D');
  ctx.fillStyle = acidGrad;
  ctx.fillRect(-26, topY, 52, 42);
  ctx.fillStyle = 'rgba(236, 252, 203, 0.9)';
  ctx.beginPath();
  ctx.arc(-6, 15, 3, 0, Math.PI * 2);
  ctx.arc(5, 11, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#ECFCCB';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // ปากขวด
  ctx.fillStyle = '#D9F99D';
  ctx.beginPath();
  ctx.roundRect(-10, -26, 20, 4.5, 2);
  ctx.fill();

  ctx.restore();
}

function drawFlyingOwl(ctx, x, y, headingRad, wingPhase, scale, alpha) {
  ctx.save();
  ctx.translate(x, y);
  // เอียงลำตัวตามทิศบินให้ดูโฉบสมจริง (ไม่ตีลังกากลับหัว)
  const bank = Math.sin(headingRad) * 0.24;
  const facingLeft = Math.cos(headingRad) < 0;
  ctx.rotate(bank);
  ctx.scale((facingLeft ? -1 : 1) * scale, scale);
  ctx.globalAlpha = alpha;

  const flap = Math.sin(wingPhase);
  const wingTipY = -18 + flap * 24;
  const wingMidY = -12 + flap * 14;

  // รัศมีเวทสีทอง-ฟ้าหุ้มนกฮูก
  drawGlowSprite(ctx, 0, 0, 56, '#F59E0B', alpha * 0.44, '#38BDF8');

  // หางนกฮูกด้านหลัง
  ctx.fillStyle = '#1E3A8A';
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.lineTo(-28, 12);
  ctx.lineTo(-23, 3);
  ctx.lineTo(-27, -4);
  ctx.lineTo(-10, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ปีกหลัง (สีครามอมทอง)
  ctx.fillStyle = '#1D4ED8';
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.quadraticCurveTo(-16, wingMidY - 8, -32, wingTipY - 4);
  ctx.quadraticCurveTo(-14, wingMidY + 8, 4, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ลำตัวนกฮูกสีทองอุ่น
  const bodyGrad = ctx.createLinearGradient(-12, -10, 18, 10);
  bodyGrad.addColorStop(0, '#92400E');
  bodyGrad.addColorStop(0.5, '#F59E0B');
  bodyGrad.addColorStop(1, '#FEF3C7');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(2, 0, 16, 10.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // หัวและหูนกฮูก
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(15, -5, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, -11);
  ctx.lineTo(7, -18);
  ctx.lineTo(14, -13);
  ctx.moveTo(17, -12);
  ctx.lineTo(19, -19);
  ctx.lineTo(22, -11);
  ctx.fillStyle = '#D97706';
  ctx.fill();

  // ดวงตาส่องสว่าง + จะงอยปาก
  ctx.fillStyle = '#FEF08A';
  ctx.strokeStyle = '#1E1B4B';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(18.5, -5.5, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(19.5, -5.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(23, -5);
  ctx.lineTo(28, -2.5);
  ctx.lineTo(22.5, -1);
  ctx.closePath();
  ctx.fill();

  // ซองจดหมายข่าวสารสีขาวขอบทองใต้กรงเล็บ
  ctx.save();
  ctx.translate(4, 13);
  ctx.rotate(0.12);
  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-8, -5, 16, 10, 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(0, 1.5);
  ctx.lineTo(8, -4);
  ctx.stroke();
  ctx.restore();

  // ปีกหน้า (กางกระพือกว้าง ไล่เฉดทอง-คราม)
  const wingGrad = ctx.createLinearGradient(-28, wingTipY, 10, 4);
  wingGrad.addColorStop(0, '#FEF08A');
  wingGrad.addColorStop(0.45, '#38BDF8');
  wingGrad.addColorStop(1, '#1E3A8A');
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.quadraticCurveTo(-8, wingMidY - 12, -30, wingTipY);
  ctx.quadraticCurveTo(-18, wingTipY + 12, -8, wingMidY + 11);
  ctx.quadraticCurveTo(0, 6, 8, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawChiliComet(ctx, x, y, rot, scale, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  drawGlowSprite(ctx, 0, 0, 42, '#EF4444', alpha * 0.65, '#FDE047');

  // ก้านสีเขียว
  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -10);
  ctx.quadraticCurveTo(16, -16, 20, -13);
  ctx.stroke();

  // เม็ดพริกแดงเพลิง
  const chGrad = ctx.createLinearGradient(12, -10, -16, 16);
  chGrad.addColorStop(0, '#FEF08A');
  chGrad.addColorStop(0.35, '#F97316');
  chGrad.addColorStop(0.78, '#DC2626');
  chGrad.addColorStop(1, '#7F1D1D');
  ctx.fillStyle = chGrad;
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(11, -10);
  ctx.bezierCurveTo(18, -2, 16, 12, 4, 18);
  ctx.bezierCurveTo(-6, 23, -18, 19, -20, 12);
  ctx.bezierCurveTo(-12, 11, -6, 7, -1, 0);
  ctx.bezierCurveTo(3, -6, 6, -11, 11, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawPhantomRose(ctx, x, y, bloomP, rot, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(0.4 + bloomP * 0.9, 0.4 + bloomP * 0.9);
  ctx.globalAlpha = alpha;

  drawGlowSprite(ctx, 0, 0, 56, '#9333EA', alpha * 0.62, '#F43F5E');

  // กลีบดอกชั้นนอก 6 กลีบ
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / 6);
    const pGrad = ctx.createRadialGradient(0, -10, 2, 0, -14, 18);
    pGrad.addColorStop(0, '#F5D0FE');
    pGrad.addColorStop(0.5, '#A855F7');
    pGrad.addColorStop(1, '#4C0519');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#FBCFE8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -14 * bloomP, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // วังวนสะกดจิตใจกลางดอก
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 4; a += 0.25) {
    const r = a * 1.45;
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  ctx.restore();
}

function drawTeaCup(ctx, x, y, swayRad, scale, alpha, tSec) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swayRad);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  drawGlowSprite(ctx, 0, 0, 44, '#10B981', alpha * 0.45, '#A7F3D0');

  // ควันสมุนไพรหยักโค้ง
  ctx.strokeStyle = 'rgba(167, 243, 208, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let k = -1; k <= 1; k += 1) {
    ctx.beginPath();
    const ox = k * 8;
    const wave = Math.sin(tSec * 8 + k) * 3.5;
    ctx.moveTo(ox, -10);
    ctx.quadraticCurveTo(ox + wave, -18, ox - wave, -26);
    ctx.stroke();
  }

  // หูถ้วย
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(14, 3, 6.5, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  // ตัวถ้วยชามรกต
  const cupGrad = ctx.createLinearGradient(-15, -6, 15, 18);
  cupGrad.addColorStop(0, '#6EE7B7');
  cupGrad.addColorStop(0.55, '#10B981');
  cupGrad.addColorStop(1, '#065F46');
  ctx.fillStyle = cupGrad;
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-15, -6);
  ctx.lineTo(15, -6);
  ctx.lineTo(13, 8);
  ctx.quadraticCurveTo(10, 18, 0, 18);
  ctx.quadraticCurveTo(-10, 18, -13, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#064E3B';
  ctx.beginPath();
  ctx.ellipse(0, -6, 15, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHoneycombRipple(ctx, cx, cy, r, color, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.4, 3.2 * alpha);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 0.62;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

// =============================================================================
// สร้าง Effect Object
// =============================================================================
export function createNewRuneFxEffect(payload = {}) {
  const {
    type = 'sticky_honey_place',
    fromX = window.innerWidth * 0.5,
    fromY = window.innerHeight * 0.5,
    toX = window.innerWidth * 0.5,
    toY = window.innerHeight * 0.45,
    suit = 'hearts',
    mobile = false
  } = payload;

  const sMeta = SUIT_HEX[suit] || SUIT_HEX.hearts;
  const orbit = getTableOrbitMetrics();

  let duration = 1450;
  if (type === 'sticky_honey_place') duration = 2450;
  else if (type === 'news_owl_peek') duration = 2900;
  else if (type === 'acidic_brew_place') duration = 2250;
  else if (type === 'mischief_tea_trigger') duration = 1900;
  else if (type === 'inferno_chili_explode') duration = 1850;
  else if (type === 'phantom_bloom_cast' || type === 'phantom_bloom_trigger') duration = 1750;
  else if (type === 'sticky_honey_trigger' || type === 'sticky_honey_cluster_discard') duration = 1550;

  let colorA = '#F59E0B';
  let colorB = '#FEF08A';
  if (type.startsWith('sticky_honey')) {
    colorA = sMeta.a;
    colorB = '#FBBF24';
  } else if (type.startsWith('inferno_chili')) {
    colorA = '#EF4444';
    colorB = '#FDE047';
  } else if (type.startsWith('phantom_bloom')) {
    colorA = '#A855F7';
    colorB = '#F43F5E';
  } else if (type.startsWith('acidic_brew')) {
    colorA = '#84CC16';
    colorB = '#D9F99D';
  } else if (type.startsWith('mischief_tea')) {
    colorA = '#10B981';
    colorB = '#A7F3D0';
  } else if (type === 'news_owl_peek') {
    colorA = '#F59E0B';
    colorB = '#38BDF8';
  }

  const pCount = mobile ? 20 : 34;
  const particles = Array.from({ length: pCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / pCount + (Math.random() - 0.5) * 0.38;
    return {
      ang,
      dist: 28 + Math.random() * 88,
      size: 3 + Math.random() * 5.2,
      delay: Math.random() * 0.35,
      speed: 0.75 + Math.random() * 0.9,
      spin: (Math.random() - 0.5) * 7,
      ox: (Math.random() - 0.5) * 44,
      oy: (Math.random() - 0.5) * 28,
      tint: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB
    };
  });

  // ขนนกสำหรับนกฮูกบินวนรอบโต๊ะ
  const feathers = Array.from({ length: mobile ? 14 : 24 }, (_, i) => ({
    spawnP: 0.05 + (i / (mobile ? 14 : 24)) * 0.78,
    driftX: (Math.random() - 0.5) * 46,
    driftY: 22 + Math.random() * 44,
    rot0: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 5,
    size: 5 + Math.random() * 4.5,
    gold: i % 2 === 0
  }));

  const ctrlX = (fromX + toX) / 2 + (fromX <= toX ? -45 : 45);
  const ctrlY = Math.min(fromY, toY) - 96;

  return {
    kind: 'new_rune_fx',
    fxType: type,
    startTime: performance.now(),
    duration,
    fromX,
    fromY,
    toX,
    toY,
    ctrlX,
    ctrlY,
    orbit,
    colorA,
    colorB,
    particles,
    feathers
  };
}

// =============================================================================
// เรนเดอร์แต่ละรูนแบบเฉพาะตัว
// =============================================================================
function renderHoneyJarPour(ctx, fx, p) {
  const hoverX = fx.toX + 34;
  const hoverY = fx.toY - 76;

  // เฟส 1 (0..0.24): โหลลอยมาหยุดเหนือตำแหน่งกองจั่ว
  // เฟส 2 (0.24..0.76): หยุดนิ่งเหนือตำแหน่ง เอียงโหลและเทสายธารน้ำผึ้งข้นลงกองจั่ว
  // เฟส 3 (0.76..1.0): โหลตั้งตรงและจางหายเป็นประกายทอง
  let jarX = hoverX;
  let jarY = hoverY;
  let tilt = 0;
  let scale = 1;
  let alpha = 1;
  let fillRatio = 0.8;

  if (p < 0.24) {
    const t = easeOutCubic(p / 0.24);
    jarX = quadBezier(fx.fromX, (fx.fromX + hoverX) * 0.5, hoverX, t);
    jarY = quadBezier(fx.fromY, Math.min(fx.fromY, hoverY) - 65, hoverY, t);
    scale = 0.55 + t * 0.55;
    tilt = -0.15 * t;
  } else if (p < 0.76) {
    const pt = (p - 0.24) / 0.52;
    const tiltEase = pt < 0.2 ? easeOutCubic(pt / 0.2) : pt > 0.85 ? 1 - (pt - 0.85) / 0.15 : 1;
    tilt = -2.02 * tiltEase; // เอียงเทลงทางซ้ายเข้ากลางกองจั่ว
    jarY = hoverY + Math.sin(pt * Math.PI * 3) * 2.5;
    scale = 1.1;
    fillRatio = 0.8 - pt * 0.52;

    // สายธารน้ำผึ้งไหลจากปากโหลลงกลางกองจั่ว
    if (pt > 0.12 && pt < 0.92) {
      const pourP = clamp01((pt - 0.12) / 0.22);
      const endFade = pt > 0.76 ? clamp01(1 - (pt - 0.76) / 0.16) : 1;
      const mouthX = jarX - 21;
      const mouthY = jarY - 12;
      const curEndY = mouthY + (fx.toY - mouthY) * easeOutCubic(pourP);
      const curEndX = mouthX + (fx.toX - mouthX) * easeOutCubic(pourP);

      ctx.save();
      ctx.globalAlpha = 0.92 * endFade;
      const streamGrad = ctx.createLinearGradient(mouthX, mouthY, fx.toX, fx.toY);
      streamGrad.addColorStop(0, '#FEF08A');
      streamGrad.addColorStop(0.5, '#F59E0B');
      streamGrad.addColorStop(1, fx.colorA);
      ctx.strokeStyle = streamGrad;
      ctx.lineWidth = (9 + Math.sin(pt * 24) * 2) * endFade;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.quadraticCurveTo(mouthX - 10, (mouthY + curEndY) * 0.5, curEndX, curEndY);
      ctx.stroke();

      // เส้นแสงเงาความเหนียวข้น
      ctx.strokeStyle = 'rgba(255, 253, 240, 0.78)';
      ctx.lineWidth = 2.6 * endFade;
      ctx.beginPath();
      ctx.moveTo(mouthX - 2, mouthY + 2);
      ctx.quadraticCurveTo(mouthX - 11, (mouthY + curEndY) * 0.5, curEndX - 2, curEndY);
      ctx.stroke();
      ctx.restore();

      // หยดน้ำผึ้งกลมๆ เด้งกระเซ็น + คลื่นรวงผึ้งบนกองจั่ว
      if (pourP > 0.75) {
        const splP = clamp01((pt - 0.28) / 0.64);
        drawGlowSprite(ctx, fx.toX, fx.toY, 26 + splP * 44, fx.colorA, 0.58 * endFade, '#FEF08A');
        drawHoneycombRipple(ctx, fx.toX, fx.toY, 16 + splP * 54, '#FEF08A', 0.85 * (1 - splP));
        if (splP > 0.3) {
          const spl2 = (splP - 0.3) / 0.7;
          drawHoneycombRipple(ctx, fx.toX, fx.toY, 14 + spl2 * 48, fx.colorA, 0.78 * (1 - spl2));
        }

        // แอ่งน้ำผึ้งขยายบนกองจั่ว
        ctx.save();
        ctx.globalAlpha = 0.78 * endFade;
        ctx.fillStyle = fx.colorB;
        ctx.beginPath();
        ctx.ellipse(fx.toX, fx.toY, 14 + splP * 24, 9 + splP * 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // หยดน้ำผึ้งกระเด็นเป็นเม็ดโค้ง
        for (let i = 0; i < 12; i += 1) {
          const ptItem = fx.particles[i];
          const dp = (splP * 1.45 + ptItem.delay) % 1;
          const dx = fx.toX + Math.cos(ptItem.ang) * (18 + dp * 42);
          const dy = fx.toY - Math.sin(dp * Math.PI) * 34 + dp * 14;
          ctx.save();
          ctx.globalAlpha = (1 - dp) * 0.92 * endFade;
          ctx.fillStyle = i % 2 === 0 ? '#FBBF24' : fx.colorA;
          ctx.beginPath();
          ctx.arc(dx, dy, Math.max(1.8, 4.8 * (1 - dp * 0.45)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  } else {
    const outP = (p - 0.76) / 0.24;
    tilt = 0;
    jarY = hoverY - outP * 26;
    scale = 1.1 * (1 - outP * 0.35);
    alpha = 1 - outP;
    fillRatio = 0.28;
    drawStarSprite(ctx, hoverX, jarY, 32 * (1 - outP), '#FEF08A', alpha, outP * 4);
  }

  drawHoneyJar(ctx, jarX, jarY, tilt, scale, alpha, fx.colorA, fillRatio);
}

function renderNewsOwlOrbit(ctx, fx, p) {
  const { cx, cy, rx, ry } = fx.orbit;
  const startAngle = Math.PI * 0.55; // เริ่มบินจากด้านล่างใกล้ผู้ร่าย

  const getOwlPosAt = (u) => {
    if (u <= 0.72) {
      // บินวนเป็นวงรีรอบโต๊ะ 1 รอบเต็ม (ทวนเข็มนาฬิกาสวยงาม)
      const orbP = u / 0.72;
      const ang = startAngle - orbP * Math.PI * 2;
      const x = cx + Math.cos(ang) * rx;
      const y = cy + Math.sin(ang) * ry - Math.sin(orbP * Math.PI * 2) * 14;
      const dx = Math.sin(ang) * rx;
      const dy = -Math.cos(ang) * ry;
      return { x, y, heading: Math.atan2(dy, dx), scale: 0.9 + Math.sin(ang) * 0.22 };
    }
    // โฉบพุ่งเข้าหาเป้าหมาย (0.72 -> 0.92) แล้วบินเชิดขึ้นหายไป (0.92 -> 1.0)
    const endStartAng = startAngle - Math.PI * 2;
    const sx = cx + Math.cos(endStartAng) * rx;
    const sy = cy + Math.sin(endStartAng) * ry;
    const diveP = easeInOutCubic(clamp01((u - 0.72) / 0.22));
    const ctrlX = (sx + fx.toX) * 0.5;
    const ctrlY = Math.min(sy, fx.toY) - 90;
    const x = quadBezier(sx, ctrlX, fx.toX, diveP);
    const y = quadBezier(sy, ctrlY, fx.toY - 22, diveP);
    const nextP = Math.min(1, diveP + 0.03);
    const nx = quadBezier(sx, ctrlX, fx.toX, nextP);
    const ny = quadBezier(sy, ctrlY, fx.toY - 22, nextP);
    return { x, y, heading: Math.atan2(ny - y, nx - x), scale: 1.08 - diveP * 0.12 };
  };

  // วาดเส้นหางละอองดาวทอง-ฟ้าตามเส้นทางบิน
  const trailSteps = 18;
  for (let i = trailSteps; i >= 1; i -= 1) {
    const tu = p - i * 0.011;
    if (tu <= 0) continue;
    const pos = getOwlPosAt(tu);
    const fade = (1 - i / trailSteps) * (p > 0.9 ? (1 - p) / 0.1 : 1);
    drawGlowSprite(
      ctx,
      pos.x,
      pos.y,
      10 + (1 - i / trailSteps) * 16,
      i % 2 === 0 ? '#FEF08A' : '#38BDF8',
      fade * 0.42
    );
  }

  // วาดขนนกเรืองแสงที่ร่วงพลิ้วตามทางบินรอบโต๊ะ
  for (const f of fx.feathers) {
    if (p < f.spawnP) continue;
    const age = clamp01((p - f.spawnP) / 0.34);
    if (age >= 1) continue;
    const origin = getOwlPosAt(f.spawnP);
    const sway = Math.sin(age * 9 + f.rot0) * 14;
    const fxPos = origin.x + f.driftX * age + sway;
    const fyPos = origin.y + f.driftY * age;
    const fAlpha = (1 - age) * 0.92;

    ctx.save();
    ctx.translate(fxPos, fyPos);
    ctx.rotate(f.rot0 + age * f.spin);
    ctx.globalAlpha = fAlpha;
    ctx.fillStyle = f.gold ? '#FEF08A' : '#7DD3FC';
    ctx.beginPath();
    ctx.ellipse(0, 0, f.size * 1.4, f.size * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-f.size * 1.2, 0);
    ctx.lineTo(f.size * 1.2, 0);
    ctx.stroke();
    ctx.restore();
  }

  // วาดตัวนกฮูกบินวนรอบโต๊ะ
  const cur = getOwlPosAt(p);
  const owlAlpha = p < 0.08 ? p / 0.08 : p > 0.9 ? clamp01((1 - p) / 0.1) : 1;
  const wingPhase = p * 34;
  drawFlyingOwl(ctx, cur.x, cur.y, cur.heading, wingPhase, cur.scale, owlAlpha);

  // เอฟเฟกต์วงแหวนสแกนเนตรสีทอง-ฟ้าเมื่อนกฮูกโฉบถึงหัวเป้าหมาย
  if (p > 0.78) {
    const sp = clamp01((p - 0.78) / 0.22);
    const esp = easeOutCubic(sp);
    const sFade = 1 - sp;
    drawGlowSprite(ctx, fx.toX, fx.toY, 24 + esp * 64, '#F59E0B', 0.65 * sFade, '#38BDF8');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.9 * sFade;
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = Math.max(1.5, 4 * sFade);
    ctx.beginPath();
    ctx.arc(fx.toX, fx.toY, 14 + esp * 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = Math.max(1, 2.5 * sFade);
    ctx.beginPath();
    ctx.arc(fx.toX, fx.toY, 8 + esp * 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function renderAcidFlaskPour(ctx, fx, p) {
  const hoverX = fx.toX + 32;
  const hoverY = fx.toY - 72;
  let fxX = hoverX;
  let fxY = hoverY;
  let tilt = 0;
  let scale = 1;
  let alpha = 1;
  let ratio = 0.78;

  if (p < 0.24) {
    const t = easeOutCubic(p / 0.24);
    fxX = quadBezier(fx.fromX, (fx.fromX + hoverX) * 0.5, hoverX, t);
    fxY = quadBezier(fx.fromY, Math.min(fx.fromY, hoverY) - 60, hoverY, t);
    scale = 0.5 + t * 0.55;
  } else if (p < 0.76) {
    const pt = (p - 0.24) / 0.52;
    const tiltEase = pt < 0.2 ? easeOutCubic(pt / 0.2) : pt > 0.85 ? 1 - (pt - 0.85) / 0.15 : 1;
    tilt = -2.05 * tiltEase;
    ratio = 0.78 - pt * 0.56;
    scale = 1.05;

    if (pt > 0.12 && pt < 0.9) {
      const pourP = clamp01((pt - 0.12) / 0.2);
      const endFade = pt > 0.75 ? clamp01(1 - (pt - 0.75) / 0.15) : 1;
      const mx = fxX - 20;
      const my = fxY - 12;
      const ey = my + (fx.toY - my) * easeOutCubic(pourP);
      const ex = mx + (fx.toX - mx) * easeOutCubic(pourP);

      ctx.save();
      ctx.globalAlpha = 0.92 * endFade;
      ctx.strokeStyle = '#A3E635';
      ctx.lineWidth = 6.5 * endFade;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx - 8, (my + ey) * 0.5, ex, ey);
      ctx.stroke();
      ctx.restore();

      if (pourP > 0.7) {
        const bp = clamp01((pt - 0.25) / 0.65);
        drawMistSprite(ctx, fx.toX, fx.toY - bp * 18, 28 + bp * 46, '#84CC16', 0.5 * endFade);
        drawGlowSprite(ctx, fx.toX, fx.toY, 22 + bp * 42, '#84CC16', 0.7 * endFade, '#ECFCCB');

        // ฟองกรดเดือดปุดๆ พุ่งขึ้น
        for (let i = 0; i < 14; i += 1) {
          const item = fx.particles[i];
          const bAge = (bp * 1.6 + item.delay) % 1;
          const bx = fx.toX + item.ox * (0.6 + bAge * 0.5);
          const by = fx.toY - bAge * 48;
          ctx.save();
          ctx.globalAlpha = (1 - bAge) * 0.92 * endFade;
          ctx.fillStyle = i % 2 === 0 ? '#BEF264' : '#4ADE80';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(bx, by, 2.5 + bAge * 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  } else {
    const outP = (p - 0.76) / 0.24;
    fxY = hoverY - outP * 24;
    scale = 1.05 * (1 - outP * 0.3);
    alpha = 1 - outP;
    ratio = 0.22;
  }

  drawAcidFlask(ctx, fxX, fxY, tilt, scale, alpha, ratio);
}

function renderStickyStrands(ctx, fx, p) {
  const travel = easeOutCubic(clamp01(p / 0.55));
  const fade = p < 0.6 ? 1 : clamp01((1 - p) / 0.4);
  const cx = fx.fromX + (fx.toX - fx.fromX) * travel;
  const cy = fx.fromY + (fx.toY - fx.fromY) * travel;

  // ใยน้ำผึ้งเหนียว 4 เส้นยืดหยุ่น
  ctx.save();
  ctx.globalAlpha = 0.85 * fade;
  for (let s = 0; s < 4; s += 1) {
    const offset = (s - 1.5) * 14;
    ctx.strokeStyle = s % 2 === 0 ? '#FBBF24' : fx.colorA;
    ctx.lineWidth = (4.5 - Math.abs(s - 1.5) * 0.8) * fade;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx.fromX + offset * 0.5, fx.fromY);
    ctx.quadraticCurveTo(
      (fx.fromX + cx) * 0.5 + offset,
      (fx.fromY + cy) * 0.5 + 22 * Math.sin(p * Math.PI),
      cx + offset * 0.4,
      cy
    );
    ctx.stroke();
  }
  ctx.restore();

  drawGlowSprite(ctx, cx, cy, 34 * fade, fx.colorA, 0.72 * fade, '#FEF08A');
  if (p > 0.42) {
    const bp = clamp01((p - 0.42) / 0.58);
    drawHoneycombRipple(ctx, fx.toX, fx.toY, 16 + bp * 58, '#FEF08A', (1 - bp) * 0.85);
    for (const pt of fx.particles) {
      const px = fx.toX + Math.cos(pt.ang) * pt.dist * easeOutCubic(bp);
      const py = fx.toY + Math.sin(pt.ang) * pt.dist * easeOutCubic(bp) + bp * bp * 24;
      ctx.save();
      ctx.globalAlpha = (1 - bp) * 0.9;
      ctx.fillStyle = pt.tint;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.8, pt.size * (1 - bp * 0.4)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function renderChiliEffect(ctx, fx, p) {
  const isCast = fx.fxType === 'inferno_chili_cast';
  const isExplode = fx.fxType === 'inferno_chili_explode';

  if (isCast) {
    const t = easeOutCubic(clamp01(p / 0.64));
    const curX = quadBezier(fx.fromX, fx.ctrlX, fx.toX, t);
    const curY = quadBezier(fx.fromY, fx.ctrlY, fx.toY, t);
    if (p < 0.72) {
      const fade = p < 0.6 ? 1 : clamp01(1 - (p - 0.6) / 0.12);
      for (let i = 1; i <= 8; i += 1) {
        const tp = Math.max(0, t - i * 0.036);
        const tx = quadBezier(fx.fromX, fx.ctrlX, fx.toX, tp);
        const ty = quadBezier(fx.fromY, fx.ctrlY, fx.toY, tp);
        drawGlowSprite(ctx, tx, ty, (24 - i * 2.2) * fade, i % 2 === 0 ? '#EF4444' : '#F97316', 0.62 * fade, '#FEF08A');
      }
      drawChiliComet(ctx, curX, curY, p * 16, 1.05 * fade, fade);
    }
  }

  const burstStart = isCast ? 0.56 : 0;
  if (p >= burstStart) {
    const bp = clamp01((p - burstStart) / (1 - burstStart));
    const eb = easeOutCubic(bp);
    const fade = 1 - bp;
    const maxR = isExplode ? 118 : 74;

    drawMistSprite(ctx, fx.toX, fx.toY, 44 + eb * maxR * 0.9, '#991B1B', 0.55 * fade);
    drawGlowSprite(ctx, fx.toX, fx.toY, 34 + eb * maxR, '#F97316', 0.85 * fade, '#FEF08A');

    // เปลวไฟ 8 แฉกพุ่งรอบตัว
    ctx.save();
    ctx.translate(fx.toX, fx.toY);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.9 * fade;
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 8 + bp * 1.4);
      const len = 24 + eb * (isExplode ? 76 : 48);
      ctx.fillStyle = i % 2 === 0 ? '#F97316' : '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(10, -len * 0.5, 0, -len);
      ctx.quadraticCurveTo(-10, -len * 0.5, 0, -10);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // ลูกไฟและสะเก็ดถ่าน
    for (const pt of fx.particles) {
      const px = fx.toX + Math.cos(pt.ang) * pt.dist * (isExplode ? 1.45 : 1.0) * eb;
      const py = fx.toY + Math.sin(pt.ang) * pt.dist * (isExplode ? 1.45 : 1.0) * eb - bp * 26;
      ctx.save();
      ctx.globalAlpha = fade * 0.92;
      ctx.fillStyle = pt.tint;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.5, pt.size * fade), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function renderPhantomBloomEffect(ctx, fx, p) {
  const isCast = fx.fxType === 'phantom_bloom_cast';
  const curX = isCast ? quadBezier(fx.fromX, fx.ctrlX, fx.toX, easeOutCubic(clamp01(p / 0.52))) : fx.toX;
  const curY = isCast ? quadBezier(fx.fromY, fx.ctrlY, fx.toY, easeOutCubic(clamp01(p / 0.52))) : fx.toY;

  const bloomP = easeOutCubic(clamp01(p / 0.45));
  const fade = p < 0.65 ? 1 : clamp01((1 - p) / 0.35);

  drawMistSprite(ctx, curX, curY, 42 + bloomP * 68, '#581C87', 0.52 * fade);
  drawPhantomRose(ctx, curX, curY, bloomP, p * 3.4, fade);

  // กลีบกุหลาบหมุนปลิวรอบเป้าหมาย
  for (const pt of fx.particles) {
    const a = pt.ang + p * 4.2;
    const rad = pt.dist * (0.25 + easeOutCubic(p) * 1.15);
    const px = curX + Math.cos(a) * rad;
    const py = curY + Math.sin(a) * rad * 0.78 + p * 18;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a + pt.spin * p);
    ctx.globalAlpha = 0.88 * fade;
    ctx.fillStyle = pt.tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.size * 1.65, pt.size * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderMischiefTeaEffect(ctx, fx, p) {
  const isCast = fx.fxType === 'mischief_tea_cast';
  if (isCast) {
    const t = easeOutCubic(clamp01(p / 0.72));
    const curX = quadBezier(fx.fromX, fx.ctrlX, fx.toX, t);
    const curY = quadBezier(fx.fromY, fx.ctrlY, fx.toY - 20, t);
    const fade = p < 0.75 ? 1 : clamp01((1 - p) / 0.25);
    drawTeaCup(ctx, curX, curY, Math.sin(p * 12) * 0.14, 0.9 + t * 0.25, fade, p * 2);
    if (p > 0.62) {
      const rp = clamp01((p - 0.62) / 0.38);
      drawGlowSprite(ctx, fx.toX, fx.toY, 24 + rp * 54, '#10B981', (1 - rp) * 0.7, '#A7F3D0');
    }
    return;
  }

  // mischief_tea_trigger: พายุใบชาเขียวมรกตดูดเข้าแล้วระเบิดออก (รับจังหวะสับมือ 5 ใบใหม่)
  const implode = p < 0.48;
  const phaseP = implode ? p / 0.48 : (p - 0.48) / 0.52;
  const fade = implode ? Math.min(1, p * 4) : 1 - phaseP;

  drawMistSprite(ctx, fx.toX, fx.toY, 55 + phaseP * 68, '#059669', 0.52 * fade);
  drawGlowSprite(ctx, fx.toX, fx.toY, 32 + (implode ? (1 - phaseP) * 52 : phaseP * 86), '#10B981', 0.78 * fade, '#FEF08A');

  // วงแหวนน้ำวนสีเขียวมรกต
  ctx.save();
  ctx.translate(fx.toX, fx.toY);
  ctx.rotate(p * 9);
  ctx.globalAlpha = 0.85 * fade;
  ctx.strokeStyle = '#6EE7B7';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, implode ? 74 * (1 - phaseP * 0.72) : 22 + phaseP * 88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // ใบชาหมุนเกลียว
  for (const pt of fx.particles) {
    const angle = pt.ang + p * 8.5;
    const rad = implode
      ? pt.dist * (1.2 - easeInOutCubic(phaseP) * 0.95)
      : pt.dist * (0.2 + easeOutCubic(phaseP) * 1.35);
    const px = fx.toX + Math.cos(angle) * rad;
    const py = fx.toY + Math.sin(angle) * rad * 0.75;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle + 0.6);
    ctx.globalAlpha = 0.92 * fade;
    ctx.fillStyle = pt.tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.size * 1.7, pt.size * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderAcidSplashTrigger(ctx, fx, p) {
  const ep = easeOutCubic(p);
  const fade = p < 0.18 ? p / 0.18 : clamp01(1 - (p - 0.18) / 0.82);
  drawMistSprite(ctx, fx.toX, fx.toY - p * 18, 42 + ep * 68, '#65A30D', 0.56 * fade);
  drawGlowSprite(ctx, fx.toX, fx.toY, 30 + ep * 62, '#A3E635', 0.82 * fade, '#ECFCCB');

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.85 * fade;
  ctx.strokeStyle = '#BEF264';
  ctx.lineWidth = Math.max(1.5, 4.5 * fade);
  ctx.beginPath();
  ctx.arc(fx.toX, fx.toY, 12 + ep * 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (const pt of fx.particles) {
    const px = fx.toX + Math.cos(pt.ang) * pt.dist * ep * 1.1;
    const py = fx.toY + Math.sin(pt.ang) * pt.dist * ep * 0.85 - p * 44;
    ctx.save();
    ctx.globalAlpha = 0.92 * fade;
    ctx.fillStyle = pt.tint;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2, pt.size * (0.5 + fade * 0.6)), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function renderNewRuneFxEffect(ctx, fx, now = performance.now()) {
  const elapsed = now - fx.startTime;
  const p = clamp01(elapsed / fx.duration);
  if (p >= 1) return false;

  ctx.save();
  if (fx.fxType === 'sticky_honey_place') {
    renderHoneyJarPour(ctx, fx, p);
  } else if (fx.fxType === 'sticky_honey_trigger' || fx.fxType === 'sticky_honey_cluster_discard') {
    renderStickyStrands(ctx, fx, p);
  } else if (fx.fxType === 'news_owl_peek') {
    renderNewsOwlOrbit(ctx, fx, p);
  } else if (fx.fxType === 'acidic_brew_place') {
    renderAcidFlaskPour(ctx, fx, p);
  } else if (fx.fxType === 'acidic_brew_trigger') {
    renderAcidSplashTrigger(ctx, fx, p);
  } else if (fx.fxType.startsWith('inferno_chili')) {
    renderChiliEffect(ctx, fx, p);
  } else if (fx.fxType.startsWith('phantom_bloom')) {
    renderPhantomBloomEffect(ctx, fx, p);
  } else if (fx.fxType.startsWith('mischief_tea')) {
    renderMischiefTeaEffect(ctx, fx, p);
  }
  ctx.restore();
  return true;
}
