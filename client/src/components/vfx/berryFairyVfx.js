import { drawGlowSprite, drawStarSprite, drawBerrySprite } from './vfxSprites';

const FAIRY_VFX_THEMES = {
  hearts: {
    label: 'สตรอว์เบอร์รี',
    colorA: '#F43F5E',
    colorB: '#FDA4AF',
    wingTop: '#FFF8F9',
    wingMid: '#FBCFE8',
    wingBot: '#FB7185',
    wingIridescent: '#FEF08A',
    wingVein: '#FFFDF5',
    dressTop: '#FFE4E6',
    dressMid: '#FDA4AF',
    dressBot: '#E11D48',
    hair: '#FFF5F7',
    hairShade: '#FECDD3',
    halo: '#FEF08A',
    gold: '#F59E0B',
    cometCore: '#FFFDF5',
    cometMid: '#FDA4AF',
    cometOuter: '#F43F5E',
    accentDark: '#881337'
  },
  clubs: {
    label: 'บลูเบอร์รี',
    colorA: '#0EA5E9',
    colorB: '#7DD3FC',
    wingTop: '#F4FAFF',
    wingMid: '#BAE6FD',
    wingBot: '#38BDF8',
    wingIridescent: '#E9D5FF',
    wingVein: '#FFFFFF',
    dressTop: '#E0F2FE',
    dressMid: '#7DD3FC',
    dressBot: '#0284C7',
    hair: '#F0F9FF',
    hairShade: '#BAE6FD',
    halo: '#FEF9C3',
    gold: '#FBBF24',
    cometCore: '#F8FDFF',
    cometMid: '#7DD3FC',
    cometOuter: '#0EA5E9',
    accentDark: '#0C4A6E'
  },
  diamonds: {
    label: 'ราสป์เบอร์รี',
    colorA: '#EC4899',
    colorB: '#F9A8D4',
    wingTop: '#FFF6FB',
    wingMid: '#F5D0FE',
    wingBot: '#F472B6',
    wingIridescent: '#BAE6FD',
    wingVein: '#FFFDF9',
    dressTop: '#FCE7F3',
    dressMid: '#F9A8D4',
    dressBot: '#DB2777',
    hair: '#FDF2F8',
    hairShade: '#FBCFE8',
    halo: '#FDE68A',
    gold: '#F59E0B',
    cometCore: '#FFFDF9',
    cometMid: '#F9A8D4',
    cometOuter: '#EC4899',
    accentDark: '#831843'
  },
  spades: {
    label: 'แบล็กเบอร์รี',
    colorA: '#8B5CF6',
    colorB: '#DDD6FE',
    wingTop: '#FBF8FF',
    wingMid: '#DDD6FE',
    wingBot: '#A855F7',
    wingIridescent: '#99F6E4',
    wingVein: '#FFFFFF',
    dressTop: '#F3E8FF',
    dressMid: '#C4B5FD',
    dressBot: '#6D28D9',
    hair: '#FAF5FF',
    hairShade: '#DDD6FE',
    halo: '#FEF08A',
    gold: '#FBBF24',
    cometCore: '#FFFDF9',
    cometMid: '#C4B5FD',
    cometOuter: '#8B5CF6',
    accentDark: '#3B0764'
  }
};

const chibiFairyBodyCache = new Map();
const fairyCardSpriteCache = new Map();
const choiceMiniCardCache = new Map();

function clamp01(t) {
  return Math.max(0, Math.min(1, t));
}

function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeInOutSine(t) {
  const x = clamp01(t);
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function quadBezier(p0, p1, p2, t) {
  const x = clamp01(t);
  const u = 1 - x;
  return u * u * p0 + 2 * u * x * p1 + x * x * p2;
}

function cubicBezier(p0, p1, p2, p3, t) {
  const x = clamp01(t);
  const u = 1 - x;
  return (
    u * u * u * p0 +
    3 * u * u * x * p1 +
    3 * u * x * x * p2 +
    x * x * x * p3
  );
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawFourPointStar(ctx, cx, cy, outerR, innerR, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / 4;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawFivePointStar(ctx, cx, cy, outerR, innerR, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * สร้างสไปรต์ตัวนางฟ้าความละเอียดสูง (256x256)
 * ซิลูเอตชัดเจน: ชุดกระโปรงกลีบดอกไม้พริ้วหลายชั้น, ผมยาวพริ้ว, มงกุฎ+วงแสงบนหัว และไม้คทาจิ๋วปลายดาว
 */
function getChibiFairyBodySprite(suit = 'hearts') {
  const hit = chibiFairyBodyCache.get(suit);
  if (hit) return hit;

  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // 1) ออร่าพาสเทลนุ่มๆ ด้านหลังตัว (ไม่กลบซิลูเอต)
  const softHalo = ctx.createRadialGradient(124, 126, 14, 124, 126, 92);
  softHalo.addColorStop(0, 'rgba(255, 253, 249, 0.56)');
  softHalo.addColorStop(0.48, `${th.colorB}3D`);
  softHalo.addColorStop(0.82, `${th.wingIridescent}18`);
  softHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = softHalo;
  ctx.beginPath();
  ctx.arc(124, 126, 92, 0, Math.PI * 2);
  ctx.fill();

  // 2) ลอนผมด้านหลังพริ้วสลวยรับลม
  const backHairGrad = ctx.createLinearGradient(88, 66, 152, 160);
  backHairGrad.addColorStop(0, th.hair);
  backHairGrad.addColorStop(0.6, th.hairShade);
  backHairGrad.addColorStop(1, th.colorB);
  ctx.fillStyle = backHairGrad;
  ctx.strokeStyle = th.colorA;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(92, 84);
  ctx.bezierCurveTo(64, 108, 60, 148, 82, 166);
  ctx.quadraticCurveTo(96, 154, 104, 144);
  ctx.lineTo(142, 144);
  ctx.quadraticCurveTo(152, 156, 164, 162);
  ctx.bezierCurveTo(176, 140, 170, 104, 152, 82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3) ขาและรองเท้าแตะนางฟ้าสีครีมทองที่ลอยพริ้วปลายกระโปรง
  ctx.fillStyle = '#FFEFE5';
  ctx.strokeStyle = '#DFBDA8';
  ctx.lineWidth = 1.8;
  // ขาซ้าย (งอเล็กน้อยท่าบิน)
  ctx.beginPath();
  ctx.moveTo(106, 198);
  ctx.quadraticCurveTo(98, 218, 92, 232);
  ctx.quadraticCurveTo(99, 236, 105, 228);
  ctx.quadraticCurveTo(112, 216, 117, 200);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // ขวา (เหยียดพริ้วลง)
  ctx.beginPath();
  ctx.moveTo(126, 200);
  ctx.quadraticCurveTo(132, 220, 136, 236);
  ctx.quadraticCurveTo(144, 237, 145, 228);
  ctx.quadraticCurveTo(142, 214, 137, 198);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // รองเท้าสลิปเปอร์ริบบิ้นสีธีม
  ctx.fillStyle = th.colorA;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(96, 232, 8.5, 4.8, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(140, 234, 8.5, 4.8, 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 4) ชุดกระโปรงนางฟ้าพริ้วหลายชั้น (Flowing Layered Petal Gown)
  // ชั้นใน/ซับในชายกระโปรงพริ้วออกด้านหลัง
  const innerSkirtGrad = ctx.createLinearGradient(70, 130, 174, 214);
  innerSkirtGrad.addColorStop(0, th.dressMid);
  innerSkirtGrad.addColorStop(1, th.dressBot);
  ctx.fillStyle = innerSkirtGrad;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(106, 128);
  ctx.lineTo(138, 128);
  ctx.bezierCurveTo(156, 152, 174, 180, 178, 204);
  ctx.quadraticCurveTo(156, 198, 142, 212);
  ctx.quadraticCurveTo(122, 200, 102, 214);
  ctx.quadraticCurveTo(86, 198, 64, 202);
  ctx.bezierCurveTo(72, 176, 90, 152, 106, 128);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ชั้นกลีบดอกไม้ด้านนอก (Overskirt Petals ไล่สีสว่างใส)
  const outerSkirtGrad = ctx.createLinearGradient(84, 124, 162, 192);
  outerSkirtGrad.addColorStop(0, '#FFFDF9');
  outerSkirtGrad.addColorStop(0.35, th.dressTop);
  outerSkirtGrad.addColorStop(0.82, th.dressMid);
  outerSkirtGrad.addColorStop(1, th.colorA);
  ctx.fillStyle = outerSkirtGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(104, 126);
  ctx.lineTo(140, 126);
  ctx.bezierCurveTo(154, 146, 168, 166, 166, 182);
  ctx.quadraticCurveTo(152, 176, 142, 190);
  ctx.quadraticCurveTo(124, 174, 104, 192);
  ctx.quadraticCurveTo(92, 176, 76, 180);
  ctx.bezierCurveTo(82, 160, 94, 142, 104, 126);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // เส้นจีบกระโปรงพริ้วบางๆ เพิ่มมิติความอ่อนช้อย
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(114, 134);
  ctx.quadraticCurveTo(102, 162, 96, 184);
  ctx.moveTo(123, 134);
  ctx.quadraticCurveTo(122, 160, 122, 182);
  ctx.moveTo(132, 134);
  ctx.quadraticCurveTo(144, 160, 150, 182);
  ctx.stroke();

  // เสื้อท่อนบน (Bodice) + คอเสื้อกลีบขาว
  const bodiceGrad = ctx.createLinearGradient(104, 104, 140, 132);
  bodiceGrad.addColorStop(0, '#FFFDF9');
  bodiceGrad.addColorStop(0.4, th.dressTop);
  bodiceGrad.addColorStop(1, th.colorA);
  ctx.fillStyle = bodiceGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(106, 108);
  ctx.quadraticCurveTo(122, 115, 138, 108);
  ctx.lineTo(140, 130);
  ctx.quadraticCurveTo(122, 136, 104, 130);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ริบบิ้นคาดเอวสีทองอ่อน + โบว์พริ้ว
  ctx.fillStyle = th.halo;
  ctx.strokeStyle = th.gold;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(122, 131, 19, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // อัญมณีเบอร์รี่จิ๋วกลางเอว
  ctx.fillStyle = th.colorA;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(122, 131, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 5) แขนซ้ายยกประคอง + แขนขวาชูไม้คทาจิ๋วปลายดาว
  ctx.strokeStyle = '#E6C2AC';
  ctx.lineWidth = 1.6;
  ctx.fillStyle = '#FFF3EA';
  // แขนซ้าย
  ctx.beginPath();
  ctx.moveTo(106, 114);
  ctx.quadraticCurveTo(90, 122, 88, 134);
  ctx.quadraticCurveTo(92, 139, 97, 135);
  ctx.quadraticCurveTo(102, 126, 109, 121);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // แขนขวาชูคทา
  ctx.beginPath();
  ctx.moveTo(138, 114);
  ctx.quadraticCurveTo(156, 116, 168, 108);
  ctx.quadraticCurveTo(173, 112, 169, 117);
  ctx.quadraticCurveTo(155, 126, 137, 122);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 6) ไม้คทาจิ๋วปลายดาว (Mini Star-Tipped Fairy Wand)
  ctx.save();
  // ก้านคทาเซรามิกครีม-ทอง
  const wandGrad = ctx.createLinearGradient(156, 124, 214, 72);
  wandGrad.addColorStop(0, '#FFFDF7');
  wandGrad.addColorStop(0.5, th.halo);
  wandGrad.addColorStop(1, th.gold);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(158, 122);
  ctx.lineTo(212, 74);
  ctx.stroke();

  ctx.strokeStyle = wandGrad;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(158, 122);
  ctx.lineTo(212, 74);
  ctx.stroke();

  // โบว์เล็กผูกใต้หัวดาว
  ctx.fillStyle = th.colorB;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(199, 86, 7.5, 4, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // รัศมีเรืองรองรอบหัวดาวปลายคทา
  const wandGlow = ctx.createRadialGradient(215, 71, 2, 215, 71, 28);
  wandGlow.addColorStop(0, '#FFFFFF');
  wandGlow.addColorStop(0.45, `${th.halo}CC`);
  wandGlow.addColorStop(0.8, `${th.colorB}44`);
  wandGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = wandGlow;
  ctx.beginPath();
  ctx.arc(215, 71, 28, 0, Math.PI * 2);
  ctx.fill();

  // หัวดาว 5 แฉกสีทองคริสตัลปลายคทา
  const starGrad = ctx.createLinearGradient(200, 56, 230, 86);
  starGrad.addColorStop(0, '#FFFFFF');
  starGrad.addColorStop(0.45, th.halo);
  starGrad.addColorStop(1, th.gold);
  ctx.fillStyle = starGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  drawFivePointStar(ctx, 215, 71, 17, 7.5, -Math.PI / 2 + 0.16);
  ctx.fill();
  ctx.stroke();

  // เม็ดคริสตัลสีเบอร์รี่กลางดาว
  ctx.fillStyle = th.colorA;
  ctx.beginPath();
  ctx.arc(215, 71, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(213.6, 69.6, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 7) ใบหน้าและทรงผมนางฟ้า (Warm Ceramic Chibi Face)
  ctx.fillStyle = '#FFF5EE';
  ctx.strokeStyle = '#E5C3AE';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(122, 83, 29, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ผมหน้าม้า + ปอยผมข้างแก้มนุ่มพริ้ว
  ctx.fillStyle = th.hair;
  ctx.strokeStyle = th.colorA;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(122, 77, 30.5, Math.PI * 1.04, Math.PI * 1.96);
  ctx.quadraticCurveTo(153, 88, 149, 108);
  ctx.quadraticCurveTo(143, 98, 141, 83);
  ctx.quadraticCurveTo(132, 78, 122, 71);
  ctx.quadraticCurveTo(112, 78, 103, 83);
  ctx.quadraticCurveTo(101, 98, 95, 108);
  ctx.quadraticCurveTo(91, 88, 92, 74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ดวงตากลมโตเป็นประกาย + แก้มชมพูระเรื่อ + รอยยิ้มอ่อนโยน
  for (const ex of [111, 133]) {
    ctx.fillStyle = th.accentDark;
    ctx.beginPath();
    ctx.ellipse(ex, 86, 4.5, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // สีตาสะท้อนด้านล่าง
    ctx.fillStyle = th.colorB;
    ctx.beginPath();
    ctx.ellipse(ex, 88.2, 2.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // ประกายแววตา 2 จุด
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 1.5, 84, 1.9, 0, Math.PI * 2);
    ctx.arc(ex + 1.6, 88.2, 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = `${th.colorB}CC`;
  ctx.beginPath();
  ctx.ellipse(102, 93, 5.4, 2.7, 0, 0, Math.PI * 2);
  ctx.ellipse(142, 93, 5.4, 2.7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#C97B63';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(122, 93.5, 4.6, 0.16, Math.PI - 0.16);
  ctx.stroke();

  // 8) วงแสงสีทองลอยเหนือศีรษะ (Luminous Golden Halo)
  ctx.save();
  ctx.strokeStyle = `${th.halo}66`;
  ctx.lineWidth = 9.5;
  ctx.beginPath();
  ctx.ellipse(122, 25, 31, 8.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = th.halo;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.ellipse(122, 25, 31, 8.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(122, 24.4, 29.5, 7.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 9) มงกุฎคริสตัลสีทอง + อัญมณีเบอร์รี่บนศีรษะ
  const crownGrad = ctx.createLinearGradient(100, 38, 144, 58);
  crownGrad.addColorStop(0, '#FFFDF5');
  crownGrad.addColorStop(0.5, th.halo);
  crownGrad.addColorStop(1, th.gold);
  ctx.fillStyle = crownGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(99, 55);
  ctx.lineTo(104, 41);
  ctx.lineTo(114, 48);
  ctx.lineTo(122, 36);
  ctx.lineTo(130, 48);
  ctx.lineTo(140, 41);
  ctx.lineTo(145, 55);
  ctx.quadraticCurveTo(122, 59, 99, 55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ใบไม้จิ๋ว + เม็ดเบอร์รี่คริสตัลกลางมงกุฎ
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.ellipse(115, 47, 5, 2.4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(129, 47, 5, 2.4, 0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = th.colorA;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(122, 48, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(120, 46, 2, 0, Math.PI * 2);
  ctx.fill();

  chibiFairyBodyCache.set(suit, c);
  return c;
}

/**
 * วาดปีกผีเสื้อคริสตัล 4 แฉก (คู่บนใหญ่ คู่ล่างเรียว มีลายเส้นแสงและเหลี่ยมคริสตัลด้านใน)
 * กระพือช้าและพลิ้วอย่างสง่างาม ไม่สั่นถี่เหมือนแมลง
 */
function drawCrystalButterflyWings(ctx, size, th, alpha, tSec) {
  // ความถี่ช้าและนุ่มนวล (~0.82 รอบ/วินาที) พร้อมจังหวะค้างเปิดปีกอ่อนช้อย
  const slowPhase = tSec * 5.15;
  const rawWave = 0.5 + 0.5 * Math.sin(slowPhase);
  // ทำให้ช่วงกางปีกอ้อยอิ่งขึ้นเล็กน้อยเหมือนผีเสื้อร่อนกลางอากาศ
  const gracefulOpen = Math.pow(rawWave, 0.78);
  const upperFlapX = 0.62 + 0.38 * gracefulOpen;
  const upperSweepRad = (gracefulOpen - 0.5) * -0.14;

  // คู่ล่างตามหลังคู่บนเล็กน้อย (phase lag) ให้ดูพริ้วมีชีวิตชีวา
  const lowerWave = 0.5 + 0.5 * Math.sin(slowPhase - 0.38);
  const lowerOpen = Math.pow(lowerWave, 0.8);
  const lowerFlapX = 0.66 + 0.34 * lowerOpen;
  const lowerSweepRad = (lowerOpen - 0.5) * 0.1;

  const shimmer = 0.5 + 0.5 * Math.sin(tSec * 2.6);

  const upperW = size * 0.74 * upperFlapX;
  const upperH = size * 0.56;
  const lowerW = size * 0.54 * lowerFlapX;
  const lowerH = size * 0.54;

  // จุดยึดโคนปีกด้านหลังไหล่นางฟ้า
  const rootY = -size * 0.04;

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.translate(size * 0.02, rootY);

    // -----------------------------------------------------------------------
    // A) ปีกคู่บนขนาดใหญ่ทรงผีเสื้อคริสตัล (Upper Crystal Forewing)
    // -----------------------------------------------------------------------
    ctx.save();
    ctx.rotate(upperSweepRad);

    const upperGrad = ctx.createLinearGradient(0, -upperH * 0.78, upperW * 1.05, upperH * 0.24);
    upperGrad.addColorStop(0, 'rgba(255, 253, 249, 0.94)');
    upperGrad.addColorStop(0.32, shimmer > 0.45 ? th.wingTop : th.wingIridescent);
    upperGrad.addColorStop(0.68, th.wingMid);
    upperGrad.addColorStop(1, th.wingBot);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
      upperW * 0.26, -upperH * 0.96,
      upperW * 0.96, -upperH * 1.06,
      upperW * 1.06, -upperH * 0.42
    );
    ctx.bezierCurveTo(
      upperW * 1.12, -upperH * 0.02,
      upperW * 0.84, upperH * 0.24,
      upperW * 0.48, upperH * 0.2
    );
    ctx.bezierCurveTo(
      upperW * 0.22, upperH * 0.16,
      upperW * 0.08, upperH * 0.12,
      0, size * 0.05
    );
    ctx.closePath();

    // ชั้นเนื้อปีกคริสตัลโปร่งแสง
    ctx.globalAlpha = clamp01(alpha * 0.84);
    ctx.fillStyle = upperGrad;
    ctx.fill();

    // ขอบแสงคริสตัลชั้นนอกบางๆ
    ctx.globalAlpha = clamp01(alpha * 0.55);
    ctx.strokeStyle = th.wingIridescent;
    ctx.lineWidth = Math.max(2.6, size * 0.024);
    ctx.stroke();

    // ขอบขาวคมชัด
    ctx.globalAlpha = clamp01(alpha * 0.95);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.4, size * 0.013);
    ctx.stroke();

    // แผ่นเหลี่ยมแสงคริสตัลด้านในปีกบน (Crystal Facet Highlights)
    ctx.globalAlpha = clamp01(alpha * (0.32 + shimmer * 0.22));
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(upperW * 0.14, -upperH * 0.12);
    ctx.quadraticCurveTo(upperW * 0.48, -upperH * 0.72, upperW * 0.86, -upperH * 0.52);
    ctx.quadraticCurveTo(upperW * 0.62, -upperH * 0.26, upperW * 0.14, -upperH * 0.12);
    ctx.closePath();
    ctx.fill();

    // ลายเส้นแสง (Luminous Inner Veins) แตกแขนงอ่อนช้อยด้านในปีกบน
    ctx.globalAlpha = clamp01(alpha * 0.82);
    ctx.strokeStyle = th.wingVein;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.1, size * 0.009);
    ctx.beginPath();
    // เส้นแกนหลักด้านบน
    ctx.moveTo(upperW * 0.05, -upperH * 0.02);
    ctx.bezierCurveTo(upperW * 0.38, -upperH * 0.54, upperW * 0.72, -upperH * 0.64, upperW * 0.94, -upperH * 0.44);
    // เส้นแขนงกลาง
    ctx.moveTo(upperW * 0.08, 0);
    ctx.quadraticCurveTo(upperW * 0.52, -upperH * 0.24, upperW * 0.92, -upperH * 0.12);
    // เส้นแขนงล่าง
    ctx.moveTo(upperW * 0.12, upperH * 0.03);
    ctx.quadraticCurveTo(upperW * 0.42, upperH * 0.02, upperW * 0.72, upperH * 0.09);
    // เส้นเชื่อมลายคริสตัลโค้งใกล้ปลายปีก
    ctx.moveTo(upperW * 0.66, -upperH * 0.52);
    ctx.quadraticCurveTo(upperW * 0.76, -upperH * 0.26, upperW * 0.62, upperH * 0.03);
    ctx.stroke();

    // หยดแสงคริสตัลตรงปลายปีกบน
    ctx.globalAlpha = clamp01(alpha * 0.9);
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.ellipse(upperW * 0.86, -upperH * 0.34, Math.max(2, upperW * 0.045), Math.max(1.4, upperH * 0.032), -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(upperW * 0.76, -upperH * 0.14, Math.max(1.3, size * 0.012), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // -----------------------------------------------------------------------
    // B) ปีกคู่ล่างเรียวยาวอ่อนช้อย (Slender Crystal Hindwing)
    // -----------------------------------------------------------------------
    ctx.save();
    ctx.rotate(lowerSweepRad);

    const lowerGrad = ctx.createLinearGradient(0, size * 0.04, lowerW * 0.9, lowerH * 0.96);
    lowerGrad.addColorStop(0, 'rgba(255, 253, 249, 0.9)');
    lowerGrad.addColorStop(0.42, th.wingMid);
    lowerGrad.addColorStop(0.82, shimmer > 0.5 ? th.wingBot : th.wingIridescent);
    lowerGrad.addColorStop(1, th.colorA);

    ctx.beginPath();
    ctx.moveTo(0, size * 0.06);
    ctx.bezierCurveTo(
      lowerW * 0.62, lowerH * 0.08,
      lowerW * 1.04, lowerH * 0.44,
      lowerW * 0.84, lowerH * 0.86
    );
    ctx.bezierCurveTo(
      lowerW * 0.68, lowerH * 1.08,
      lowerW * 0.36, lowerH * 0.98,
      lowerW * 0.24, lowerH * 0.68
    );
    ctx.bezierCurveTo(
      lowerW * 0.12, lowerH * 0.42,
      lowerW * 0.04, lowerH * 0.24,
      0, size * 0.12
    );
    ctx.closePath();

    ctx.globalAlpha = clamp01(alpha * 0.78);
    ctx.fillStyle = lowerGrad;
    ctx.fill();

    ctx.globalAlpha = clamp01(alpha * 0.92);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.2, size * 0.011);
    ctx.stroke();

    // เหลี่ยมแสงและลายเส้นด้านในปีกล่าง
    ctx.globalAlpha = clamp01(alpha * (0.28 + shimmer * 0.2));
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(lowerW * 0.16, lowerH * 0.18);
    ctx.quadraticCurveTo(lowerW * 0.66, lowerH * 0.34, lowerW * 0.66, lowerH * 0.72);
    ctx.quadraticCurveTo(lowerW * 0.34, lowerH * 0.58, lowerW * 0.16, lowerH * 0.18);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = clamp01(alpha * 0.76);
    ctx.strokeStyle = th.wingVein;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(0.95, size * 0.008);
    ctx.beginPath();
    ctx.moveTo(lowerW * 0.06, lowerH * 0.12);
    ctx.quadraticCurveTo(lowerW * 0.54, lowerH * 0.36, lowerW * 0.72, lowerH * 0.76);
    ctx.moveTo(lowerW * 0.08, lowerH * 0.16);
    ctx.quadraticCurveTo(lowerW * 0.34, lowerH * 0.46, lowerW * 0.44, lowerH * 0.82);
    ctx.stroke();

    ctx.globalAlpha = clamp01(alpha * 0.85);
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(lowerW * 0.66, lowerH * 0.74, Math.max(1.4, size * 0.011), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }
}

/**
 * วาดนางฟ้าพร้อมปีกผีเสื้อคริสตัล 4 แฉก + ประกายปลายคทาและวงแสงพริ้วไหว
 */
function drawWingedChibiFairy(ctx, x, y, size, suit, alpha, facingRight, tiltRad, tSec) {
  if (alpha <= 0.01 || size <= 2) return;
  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const bodySprite = getChibiFairyBodySprite(suit);

  // จังหวะลอยหายใจนุ่มๆ สัมพันธ์กับจังหวะกระพือปีกช้า
  const gentleBob = Math.sin(tSec * 5.15 - 0.8) * (size * 0.016);

  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.translate(x, y + gentleBob);
  if (!facingRight) ctx.scale(-1, 1);
  if (tiltRad !== 0) ctx.rotate(facingRight ? tiltRad : -tiltRad);

  // 1) ปีกผีเสื้อคริสตัล 4 แฉกด้านหลังตัวนางฟ้า
  drawCrystalButterflyWings(ctx, size, th, alpha, tSec);

  // 2) ตัวนางฟ้าชุดกระโปรงพริ้ว มงกุฎ+วงแสง และไม้คทาจิ๋วปลายดาว
  ctx.globalAlpha = clamp01(alpha);
  ctx.drawImage(bodySprite, -size / 2, -size / 2, size, size);

  // 3) ประกายดาวสดใสกระพริบช้าๆ ที่ปลายคทาและเหนือวงแสง
  const wandTipX = size * (215 / 256 - 0.5);
  const wandTipY = size * (71 / 256 - 0.5);
  const haloSparkX = size * (148 / 256 - 0.5);
  const haloSparkY = size * (22 / 256 - 0.5);
  const twinkle = 0.68 + 0.32 * Math.sin(tSec * 4.4);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp01(alpha * 0.92 * twinkle);
  ctx.fillStyle = '#FFFFFF';
  drawFourPointStar(ctx, wandTipX, wandTipY, size * 0.088 * twinkle, size * 0.022, tSec * 1.1);
  ctx.fill();

  ctx.globalAlpha = clamp01(alpha * 0.72 * (1.2 - twinkle * 0.4));
  ctx.fillStyle = th.halo;
  drawFourPointStar(ctx, haloSparkX, haloSparkY, size * 0.044, size * 0.012, -tSec * 0.9);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function getFairyCardSprite(suit = 'hearts') {
  const hit = fairyCardSpriteCache.get(suit);
  if (hit) return hit;

  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const w = 148;
  const h = 210;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(0.45, th.wingTop);
  bg.addColorStop(0.8, th.wingMid);
  bg.addColorStop(1, th.colorB);

  traceRoundedRect(ctx, 6, 6, w - 12, h - 12, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  traceRoundedRect(ctx, 14, 14, w - 28, h - 28, 12);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = th.halo;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.arc(w / 2, 98, 49, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = th.colorA;
  ctx.stroke();

  // วาดนางฟ้าโฉมใหม่แบบกางปีกสวยเต็มที่บนการ์ด (เว้นขอบไม่ให้ปลายปีกชนขอบแคนวาส)
  drawWingedChibiFairy(ctx, w / 2, 100, 84, suit, 1, true, 0, 0.3);

  traceRoundedRect(ctx, 28, 20, w - 56, 22, 11);
  ctx.fillStyle = th.colorA;
  ctx.fill();
  ctx.fillStyle = '#FFFDF5';
  ctx.font = '900 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦ FAIRY ✦', w / 2, 31.5);

  traceRoundedRect(ctx, 18, 160, w - 36, 26, 12);
  ctx.fillStyle = 'rgba(255, 253, 249, 0.95)';
  ctx.fill();
  ctx.strokeStyle = th.colorA;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = th.accentDark;
  ctx.font = '800 11.5px sans-serif';
  ctx.fillText(`นางฟ้า${th.label}`, w / 2, 173.5);

  fairyCardSpriteCache.set(suit, c);
  return c;
}

function getChoiceMiniCardSprite(suit = 'hearts') {
  const hit = choiceMiniCardCache.get(suit);
  if (hit) return hit;

  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const w = 52;
  const h = 74;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(0.55, th.wingTop);
  bg.addColorStop(1, th.colorB);

  traceRoundedRect(ctx, 3, 3, w - 6, h - 6, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  traceRoundedRect(ctx, 8, 8, w - 16, h - 16, 7);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = th.colorA;
  ctx.stroke();

  ctx.fillStyle = th.colorA;
  ctx.font = '900 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', w / 2, h / 2);

  choiceMiniCardCache.set(suit, c);
  return c;
}

export function createBerryFairyEffect({
  suit = 'hearts',
  casterSeatIndex = -1,
  mySeatIndex = -1,
  isMobile = false,
  liteMode = false
} = {}) {
  const theme = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const casterIsMe = casterSeatIndex === mySeatIndex;
  const pScale = liteMode ? 0.35 : 1;

  // ละอองดาวหางลากตามหลังนางฟ้า (Comet Stardust Trail — ลด 65% ใน Lite Mode)
  const dustCount = Math.max(10, Math.round((isMobile ? 34 : 58) * pScale));
  const trailParticles = Array.from({ length: dustCount }, (_, i) => {
    const ratio = i / Math.max(1, dustCount - 1);
    return {
      // กระจายตามความยาวหางดาวหาง 0.015s - 0.54s
      lag: 0.016 + Math.pow(ratio, 1.15) * 0.52,
      // แคบตรงโคนหางและค่อยๆ ฟุ้งกว้างขึ้นตรงปลายหางเหมือนหางดาวหางจริง
      lateralAmp: (5 + ratio * (isMobile ? 22 : 34)) * (Math.random() * 0.7 + 0.35) * (i % 2 === 0 ? 1 : -1),
      verticalDrift: (Math.random() - 0.42) * (6 + ratio * 22),
      phase: Math.random() * Math.PI * 2,
      size: (3.2 + (1 - ratio) * 4.4) * (0.78 + Math.random() * 0.45),
      isBerry: i > 4 && i % 11 === 0,
      isStar: i % 2 === 0,
      color:
        i % 5 === 0
          ? '#FFFFFF'
          : i % 5 === 1
            ? theme.halo
            : i % 5 === 2
              ? theme.cometMid
              : i % 5 === 3
                ? theme.wingIridescent
                : theme.cometOuter
    };
  });

  const dissolveCount = Math.max(6, Math.round((isMobile ? 20 : 32) * pScale));
  const dissolveMotes = Array.from({ length: dissolveCount }, (_, i) => ({
    ang: (i / dissolveCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
    speed: (isMobile ? 34 : 54) + Math.random() * 48,
    rise: 32 + Math.random() * 56,
    size: 4.5 + Math.random() * 5.2,
    color: i % 4 === 0 ? '#FFFFFF' : i % 3 === 0 ? theme.halo : i % 2 === 0 ? theme.cometMid : theme.cometOuter
  }));

  return {
    kind: 'berry_fairy',
    startTime: performance.now(),
    duration: 3450,
    suit,
    theme,
    casterIsMe,
    trailParticles,
    dissolveMotes,
    isMobile,
    liteMode: Boolean(liteMode),
  };
}

/**
 * เส้นทางบินนางฟ้าแบบโค้งนุ่มนวลโซนบนของโต๊ะ (ไม่บังหน้าต่างเลือกพร Liquid Glass ด้านล่าง)
 * - เฟส 1 (420 - 1120ms): ลอยโค้งขึ้นจากหน้าการ์ดไปตั้งหลักด้านซ้ายบนอย่างนุ่มนวล
 * - เฟส 2 (1120 - 2740ms): ร่อนเป็นเส้นโค้ง S-Arc สง่างามพาดผ่านโซนบนจากซ้ายไปขวา
 * - เฟส 3 (2740 - 3450ms): เฉิดฉายโค้งขึ้นด้านบนแล้วสลายเป็นละอองดาวหางสีทอง-เบอร์รี่
 */
function sampleFairyGracefulPos(elapsed, cardOriginPos, isMobile) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // วางแนวบินให้อยู่ใต้แบนเนอร์และสูงเหนือหน้าต่างพรนางฟ้า พร้อมกันปีกล้นจอ 360px
  const stageTopY = isMobile
    ? Math.max(206, Math.min(vh * 0.35, vh - 368))
    : Math.max(190, Math.min(vh * 0.32, vh - 392));
  const wingPad = isMobile ? (vw < 400 ? 94 : 108) : 148;
  const spanX = Math.max(36, Math.min(isMobile ? 96 : 196, vw * 0.5 - wingPad));
  const arcLiftY = isMobile ? 14 : 24;

  const leftAnchorX = vw * 0.5 - spanX * 0.88;
  const leftAnchorY = stageTopY + (isMobile ? 10 : 14);
  const rightAnchorX = vw * 0.5 + spanX * 0.92;
  const rightAnchorY = stageTopY - (isMobile ? 4 : 8);

  // เฟส 1 (420 - 1120ms): ออกจากหน้าการ์ดนางฟ้า โค้งพริ้วขึ้นสู่จุดเริ่มต้นฝั่งซ้ายบน
  if (elapsed < 1120) {
    const p = easeOutCubic((elapsed - 420) / 700);
    const ctrl1X = cardOriginPos.x - spanX * 0.45;
    const ctrl1Y = cardOriginPos.y - (isMobile ? 64 : 96);
    const ctrl2X = leftAnchorX - spanX * 0.26;
    const ctrl2Y = leftAnchorY + (isMobile ? 22 : 34);
    return {
      x: cubicBezier(cardOriginPos.x, ctrl1X, ctrl2X, leftAnchorX, p),
      y: cubicBezier(cardOriginPos.y, ctrl1Y, ctrl2Y, leftAnchorY, p),
      scale: 0.52 + p * 0.62
    };
  }

  // เฟส 2 (1120 - 2740ms): ร่อนโค้ง S-Arc ยาวละมุนจากซ้ายบนผ่านเหนือกลางโต๊ะไปขวาบน
  if (elapsed < 2740) {
    const u = easeInOutSine((elapsed - 1120) / 1620);
    const ctrl1X = vw * 0.5 - spanX * 0.32;
    const ctrl1Y = stageTopY - arcLiftY * 1.35;
    const ctrl2X = vw * 0.5 + spanX * 0.34;
    const ctrl2Y = stageTopY + arcLiftY * 0.68;
    const glideBob = Math.sin(u * Math.PI * 2.2) * (isMobile ? 5 : 8);
    return {
      x: cubicBezier(leftAnchorX, ctrl1X, ctrl2X, rightAnchorX, u),
      y: cubicBezier(leftAnchorY, ctrl1Y, ctrl2Y, rightAnchorY, u) + glideBob,
      scale: 1.14 + Math.sin(u * Math.PI) * 0.14
    };
  }

  // เฟส 3 (2740 - 3450ms): ลอยโค้งขึ้นสู่ท้องฟ้าเบาๆ ก่อนสลายเป็นละอองดาว
  const p = easeInOutCubic((elapsed - 2740) / 710);
  const endX = rightAnchorX + (isMobile ? 28 : 48);
  const endY = rightAnchorY - (isMobile ? 58 : 88);
  const ctrlX = rightAnchorX + (isMobile ? 38 : 62);
  const ctrlY = rightAnchorY - (isMobile ? 16 : 26);
  return {
    x: quadBezier(rightAnchorX, ctrlX, endX, p),
    y: quadBezier(rightAnchorY, ctrlY, endY, p),
    scale: Math.max(0.45, 1.14 - p * 0.36)
  };
}

/**
 * วาดริบบิ้นหางดาวหางเรืองแสงแบบโค้งเนียน (Gradient-Faded Tapered Comet Ribbon)
 * ลากตามเส้นทางบินของนางฟ้าให้เข้ากับสีธีมเบอร์รี่แต่ละชนิด
 */
function traceSmoothRibbon(ctx, points, count) {
  const n = Math.min(count, points.length);
  if (n < 2) return false;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < n - 1; i += 1) {
    const midX = (points[i].x + points[i + 1].x) * 0.5;
    const midY = (points[i].y + points[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }
  ctx.lineTo(points[n - 1].x, points[n - 1].y);
  return true;
}

function drawCometStardustRibbon(ctx, safeElapsed, cardOriginPos, theme, fairyAlpha, isMobile, liteMode = false) {
  const trailSpanMs = liteMode ? 420 : 560;
  const sampleCount = liteMode ? 8 : isMobile ? 16 : 24;
  const pts = [];

  for (let i = 0; i <= sampleCount; i += 1) {
    const ratio = i / sampleCount; // 0 = ใกล้ตัวนางฟ้า, 1 = ปลายหางดาวหาง
    const t = safeElapsed - ratio * trailSpanMs;
    if (t < 420) break;
    const pos = sampleFairyGracefulPos(t, cardOriginPos, isMobile);
    pts.push({ x: pos.x, y: pos.y });
  }

  if (pts.length < 2) return;

  const head = pts[0];
  const tail = pts[pts.length - 1];
  const dist = Math.hypot(tail.x - head.x, tail.y - head.y);
  if (dist < 2) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const baseWidth = isMobile ? 22 : 30;
  const layers = liteMode
    ? [
        { frac: 1.0, width: baseWidth * 0.72, alpha: 0.48, color0: theme.cometMid, color1: theme.cometOuter },
        { frac: 0.52, width: baseWidth * 0.22, alpha: 0.84, color0: theme.cometCore, color1: theme.halo }
      ]
    : [
        { frac: 1.0, width: baseWidth * 0.95, alpha: 0.34, color0: theme.cometMid, color1: theme.cometOuter },
        { frac: 0.78, width: baseWidth * 0.54, alpha: 0.56, color0: theme.wingIridescent, color1: theme.cometMid },
        { frac: 0.55, width: baseWidth * 0.28, alpha: 0.72, color0: theme.halo, color1: theme.cometMid },
        { frac: 0.36, width: baseWidth * 0.13, alpha: 0.9, color0: theme.cometCore, color1: theme.halo }
      ];

  for (const layer of layers) {
    const segCount = Math.max(2, Math.round(pts.length * layer.frac));
    const endPt = pts[Math.min(segCount - 1, pts.length - 1)];
    const grad = ctx.createLinearGradient(head.x, head.y, endPt.x, endPt.y);
    grad.addColorStop(0, layer.color0);
    grad.addColorStop(0.55, layer.color1);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.globalAlpha = clamp01(fairyAlpha * layer.alpha);
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(1.2, layer.width);
    if (traceSmoothRibbon(ctx, pts, segCount)) {
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function renderBerryFairyEffect(
  frontCtx,
  backCtx,
  fx,
  elapsed,
  now,
  resolveAnchor,
  drawCrispFlashBlink
) {
  const safeElapsed = Math.max(0, elapsed);
  const { suit, theme, trailParticles, dissolveMotes, isMobile } = fx;
  const tSec = safeElapsed / 1000;

  const deckPos = resolveAnchor(
    '[data-vfx-anchor="deck"]',
    window.innerWidth * 0.48,
    window.innerHeight * 0.44,
    now
  );

  const cardShowX = window.innerWidth * 0.5;
  const cardShowY = Math.max(isMobile ? 286 : 230, Math.min(window.innerHeight * 0.49, deckPos.y - (isMobile ? 16 : 28)));
  const cardOriginPos = { x: cardShowX, y: cardShowY };

  // =========================================================================
  // 1) การ์ดนางฟ้าเด้งพลิกขึ้นจากกองจั่วพร้อมวงเวทสีทองพาสเทล (0 - 920ms)
  // =========================================================================
  if (safeElapsed <= 920) {
    const liftP = Math.max(0.01, easeOutBack(safeElapsed / 340));
    const clampedLift = Math.max(0.01, Math.min(1, liftP));
    const cardFade = safeElapsed > 620 ? clamp01(1 - (safeElapsed - 620) / 280) : 1;

    const cx = deckPos.x + (cardShowX - deckPos.x) * clampedLift;
    const cy = deckPos.y + (cardShowY - deckPos.y) * clampedLift;
    const flipX =
      safeElapsed < 220
        ? Math.max(0.16, Math.abs(Math.cos(((220 - safeElapsed) / 220) * Math.PI * 0.5)))
        : 1;

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    drawGlowSprite(frontCtx, cx, cy, (isMobile ? 124 : 172) * clampedLift, theme.halo, cardFade * 0.86, '#FFFFFF');

    const rx = Math.max(0.01, (isMobile ? 58 : 86) * clampedLift);
    const ry = Math.max(0.01, (isMobile ? 24 : 36) * clampedLift);
    frontCtx.strokeStyle = theme.halo;
    frontCtx.lineWidth = 2.8;
    frontCtx.globalAlpha = cardFade * 0.92;
    frontCtx.beginPath();
    frontCtx.ellipse(deckPos.x, deckPos.y, rx, ry, 0, 0, Math.PI * 2);
    frontCtx.stroke();

    frontCtx.strokeStyle = theme.wingIridescent;
    frontCtx.lineWidth = 1.6;
    frontCtx.globalAlpha = cardFade * 0.72;
    frontCtx.beginPath();
    frontCtx.ellipse(deckPos.x, deckPos.y, Math.max(0.01, rx * 1.24), Math.max(0.01, ry * 1.24), 0, 0, Math.PI * 2);
    frontCtx.stroke();
    frontCtx.restore();

    if (cardFade > 0.02) {
      const cardSprite = getFairyCardSprite(suit);
      const cw = (isMobile ? 102 : 136) * Math.min(1.06, 0.55 + clampedLift * 0.5);
      const ch = (isMobile ? 144 : 192) * Math.min(1.06, 0.55 + clampedLift * 0.5);
      frontCtx.save();
      frontCtx.globalAlpha = cardFade;
      frontCtx.translate(cx, cy);
      frontCtx.scale(flipX, 1);
      frontCtx.rotate(Math.sin(tSec * 3.6) * 0.035);
      frontCtx.drawImage(cardSprite, -cw / 2, -ch / 2, cw, ch);
      frontCtx.restore();
    }

    if (safeElapsed >= 410 && safeElapsed <= 840) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(frontCtx, cx, cy, (safeElapsed - 410) / 430, 162, theme.wingIridescent, theme.halo);
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 2) การ์ดพรเรืองแสงคว่ำหน้า 2 ใบลอยคู่ซ้าย-ขวาเคียงข้างนางฟ้า (780 - 2480ms)
  // =========================================================================
  if (safeElapsed >= 780 && safeElapsed <= 2480) {
    const local = safeElapsed - 780;
    const appearP = Math.max(0.01, easeOutBack(local / 420));
    const fadeOut = local > 1300 ? clamp01(1 - (local - 1300) / 380) : 1;
    const miniCard = getChoiceMiniCardSprite(suit);
    const mw = (isMobile ? 40 : 50) * Math.min(1.04, appearP);
    const mh = (isMobile ? 56 : 70) * Math.min(1.04, appearP);
    const spreadX = (isMobile ? 96 : 148) * Math.min(1, appearP);
    const baseY = Math.max(isMobile ? 262 : 218, window.innerHeight * (isMobile ? 0.4 : 0.39)) + Math.sin(tSec * 2.8) * 6;

    for (const side of [-1, 1]) {
      const px = window.innerWidth * 0.5 + side * spreadX;
      const py = baseY + side * Math.cos(tSec * 2.4) * 5;

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, px, py, isMobile ? 34 : 46, theme.wingIridescent, fadeOut * 0.66, '#FFFFFF');
      frontCtx.restore();

      frontCtx.save();
      frontCtx.globalAlpha = fadeOut * 0.94;
      frontCtx.translate(px, py);
      frontCtx.rotate(side * 0.14);
      frontCtx.drawImage(miniCard, -mw / 2, -mh / 2, mw, mh);
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 3) นางฟ้าปีกผีเสื้อคริสตัล 4 แฉกบินโค้งนุ่มนวล + หางดาวหางเรืองแสง (420 - 3450ms)
  // =========================================================================
  if (safeElapsed >= 420 && safeElapsed <= 3450) {
    const cur = sampleFairyGracefulPos(safeElapsed, cardOriginPos, isMobile);
    const prev = sampleFairyGracefulPos(Math.max(420, safeElapsed - 42), cardOriginPos, isMobile);

    const vx = cur.x - prev.x;
    const vy = cur.y - prev.y;
    // หันหน้าซ้ายเฉพาะช่วงพุ่งโค้งไปซ้ายตอนเปิดฉาก จากนั้นหันขวาสง่างามตลอดเส้นโค้ง S-Arc
    const facingRight = safeElapsed >= 1060 ? true : vx >= -0.4;
    const tiltRad = Math.max(-0.17, Math.min(0.17, vy * 0.011 + vx * 0.004));

    const fadeIn = clamp01((safeElapsed - 420) / 210);
    const fadeOut = safeElapsed > 2860 ? clamp01(1 - (safeElapsed - 2860) / 560) : 1;
    const fairyAlpha = fadeIn * fadeOut;

    // 3.1) ริบบิ้นแสงหางดาวหาง (Comet Ribbon) ลากโค้งตามหลังนางฟ้า
    drawCometStardustRibbon(frontCtx, safeElapsed, cardOriginPos, theme, fairyAlpha, isMobile, Boolean(fx.liteMode));

    // 3.2) ละอองดาวหางเรืองแสง + กลีบเบอร์รี่ลอยฟุ้งตามแนวโค้ง
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const tp of trailParticles) {
      const sampleT = safeElapsed - tp.lag * 1000;
      if (sampleT < 420) continue;
      const pPos = sampleFairyGracefulPos(sampleT, cardOriginPos, isMobile);
      const pPrev = sampleFairyGracefulPos(Math.max(420, sampleT - 32), cardOriginPos, isMobile);

      // คำนวณเวกเตอร์ตั้งฉากกับเส้นทางบินเพื่อให้ละอองกระจายออกเป็นทรงหางดาวหาง
      const tx = pPos.x - pPrev.x;
      const ty = pPos.y - pPrev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;

      const sway = Math.sin(tSec * 2.4 + tp.phase);
      const px = pPos.x + nx * tp.lateralAmp * (0.72 + 0.28 * sway);
      const py = pPos.y + ny * tp.lateralAmp * (0.72 + 0.28 * sway) + tp.verticalDrift * 0.65;
      const life = Math.max(0, 1 - tp.lag / 0.56);
      const fade = Math.pow(life, 1.15) * fairyAlpha;
      const twinkle = 0.72 + 0.28 * Math.sin(tSec * 5.2 + tp.phase);

      if (tp.isBerry) {
        frontCtx.restore();
        drawBerrySprite(frontCtx, px, py, (isMobile ? 12 : 16) * life + 5, suit, fade * 0.88, tSec * 2.2 + tp.phase);
        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
      } else if (tp.isStar) {
        drawStarSprite(frontCtx, px, py, tp.size * (1.55 + life * 0.7) * twinkle, tp.color, fade * 0.94, tSec * 2.6 + tp.phase);
      } else {
        drawGlowSprite(frontCtx, px, py, tp.size * (2.1 + life * 0.8), tp.color, fade * 0.68);
      }
    }

    // 3.3) แสงออร่าพาสเทล 2 ชั้นรอบตัวนางฟ้า (นุ่มนวลไม่กลบรายละเอียดตัวละคร)
    drawGlowSprite(frontCtx, cur.x, cur.y, (isMobile ? 96 : 134) * cur.scale, theme.halo, fairyAlpha * 0.44, '#FFFFFF');
    drawGlowSprite(frontCtx, cur.x, cur.y, (isMobile ? 64 : 90) * cur.scale, theme.cometMid, fairyAlpha * 0.34);
    frontCtx.restore();

    // 3.4) วาดตัวนางฟ้าขนาดใหญ่คมชัดพร้อมปีกผีเสื้อคริสตัล 4 แฉก
    const drawSize = (isMobile ? (window.innerWidth < 400 ? 122 : 138) : 186) * cur.scale;
    drawWingedChibiFairy(frontCtx, cur.x, cur.y, drawSize, suit, fairyAlpha, facingRight, tiltRad, tSec);

    // 3.5) ละอองดาวหางฟุ้งสลายตอนท้ายอย่างอ่อนโยน (2820 - 3450ms)
    if (safeElapsed >= 2820) {
      const dp = clamp01((safeElapsed - 2820) / 620);
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      for (const m of dissolveMotes) {
        const mx = cur.x + Math.cos(m.ang) * easeOutCubic(dp) * m.speed;
        const my = cur.y + Math.sin(m.ang) * easeOutCubic(dp) * (m.speed * 0.65) - dp * m.rise;
        const ma = Math.max(0, Math.sin(dp * Math.PI) * 0.95);
        drawStarSprite(frontCtx, mx, my, m.size * 1.95, m.color, ma, m.ang + tSec * 3.2);
      }
      frontCtx.restore();
    }
  }
}
