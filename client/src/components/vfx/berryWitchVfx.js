import { drawGlowSprite, drawStarSprite, drawBerrySprite } from './vfxSprites';

const WITCH_THEMES = {
  hearts: {
    label: 'สตรอว์เบอร์รี',
    colorA: '#E54861',
    colorB: '#FFA8B8',
    hatDark: '#6B1830',
    hatMid: '#C83254',
    hatHighlight: '#F47292',
    cloakOuter: '#4E1428',
    cloakInner: '#FFE4EC',
    dressTop: '#FFE4E8',
    dressBot: '#D63656',
    hair: '#4A2430',
    hairHi: '#7C4252',
    ribbon: '#FB7185',
    gold: '#FFE680',
    glow: '#FF758F',
    trailOuter: '#A81C46',
    trailMid: '#FF85A1',
    trailCore: '#FFFDF5'
  },
  clubs: {
    label: 'บลูเบอร์รี',
    colorA: '#2678C9',
    colorB: '#8AD8FF',
    hatDark: '#14335E',
    hatMid: '#2B6CB5',
    hatHighlight: '#60A5FA',
    cloakOuter: '#13264A',
    cloakInner: '#E0F2FE',
    dressTop: '#E0F2FE',
    dressBot: '#1D64B0',
    hair: '#1E2D4C',
    hairHi: '#425E8E',
    ribbon: '#38BDF8',
    gold: '#FDE68A',
    glow: '#5AC8FA',
    trailOuter: '#1E3A8A',
    trailMid: '#60C5FF',
    trailCore: '#F4FDFF'
  },
  diamonds: {
    label: 'ราสป์เบอร์รี',
    colorA: '#C93E84',
    colorB: '#FFA1D0',
    hatDark: '#59143B',
    hatMid: '#B52B75',
    hatHighlight: '#F472B6',
    cloakOuter: '#421030',
    cloakInner: '#FCE7F3',
    dressTop: '#FCE7F3',
    dressBot: '#BE2973',
    hair: '#401D36',
    hairHi: '#733D62',
    ribbon: '#F472B6',
    gold: '#FFE9A8',
    glow: '#F472B6',
    trailOuter: '#861963',
    trailMid: '#F98BC4',
    trailCore: '#FFFDF9'
  },
  spades: {
    label: 'แบล็กเบอร์รี',
    colorA: '#7850CC',
    colorB: '#CDB2FF',
    hatDark: '#261248',
    hatMid: '#5E35AE',
    hatHighlight: '#A78BFA',
    cloakOuter: '#1C0F38',
    cloakInner: '#F3E8FF',
    dressTop: '#F3E8FF',
    dressBot: '#6236B5',
    hair: '#221738',
    hairHi: '#523D7A',
    ribbon: '#A855F7',
    gold: '#FEF08A',
    glow: '#A855F7',
    trailOuter: '#4C1D95',
    trailMid: '#C084FC',
    trailCore: '#FFFDF9'
  }
};

const chibiWitchCache = new Map();
const witchCardCache = new Map();
const spinMiniCardCache = new Map();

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

function quadBezier(p0, p1, p2, t) {
  const x = clamp01(t);
  const u = 1 - x;
  return u * u * p0 + 2 * u * x * p1 + x * x * p2;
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

function drawFourPointStarPath(ctx, cx, cy, outerR, innerR, rot = 0) {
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

function drawCrescentMoon(ctx, x, y, radius, rot, fillStyle, alpha = 1, strokeStyle = null) {
  if (alpha <= 0.01 || radius <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0.35, Math.PI * 2 - 0.35, false);
  ctx.arc(radius * 0.42, 0, radius * 0.78, Math.PI * 2 - 0.55, 0.55, true);
  ctx.closePath();
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = Math.max(0.8, radius * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * สร้างสไปรต์แม่มดจิ๋วขี่ไม้กวาดความละเอียดสูง (256x256) สไตล์ Cozy Pastel Ceramic
 * หันหน้าไปทางขวา (ปลายฟางไม้กวาดอยู่ซ้ายล่าง คทาเวทชี้ขวาบน)
 */
function getChibiWitchSprite(suit = 'hearts') {
  const hit = chibiWitchCache.get(suit);
  if (hit) return hit;

  const th = WITCH_THEMES[suit] || WITCH_THEMES.hearts;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // 1) ออร่าเวทนุ่มๆ หลังตัวแม่มด (ไม่กลบซิลูเอต)
  const aura = ctx.createRadialGradient(132, 126, 16, 132, 126, 98);
  aura.addColorStop(0, 'rgba(255, 253, 249, 0.46)');
  aura.addColorStop(0.45, `${th.colorB}40`);
  aura.addColorStop(0.82, `${th.colorA}1C`);
  aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(132, 126, 98, 0, Math.PI * 2);
  ctx.fill();

  // 2) ผ้าคลุมแม่มดชั้นหลังปลิวสะบัด (มีซับในลายดาว)
  const cloakInnerGrad = ctx.createLinearGradient(42, 114, 152, 186);
  cloakInnerGrad.addColorStop(0, th.cloakInner);
  cloakInnerGrad.addColorStop(0.65, th.colorB);
  cloakInnerGrad.addColorStop(1, th.hatMid);
  ctx.fillStyle = cloakInnerGrad;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(120, 118);
  ctx.bezierCurveTo(86, 122, 54, 146, 40, 174);
  ctx.quadraticCurveTo(64, 170, 78, 182);
  ctx.quadraticCurveTo(100, 172, 122, 182);
  ctx.quadraticCurveTo(142, 174, 156, 168);
  ctx.lineTo(148, 122);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ผ้าคลุมชั้นนอกสีเข้มขอบทอง
  const cloakOuterGrad = ctx.createLinearGradient(56, 116, 150, 176);
  cloakOuterGrad.addColorStop(0, th.hatMid);
  cloakOuterGrad.addColorStop(0.6, th.cloakOuter);
  cloakOuterGrad.addColorStop(1, th.hatDark);
  ctx.fillStyle = cloakOuterGrad;
  ctx.strokeStyle = th.gold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(122, 116);
  ctx.bezierCurveTo(88, 120, 62, 138, 50, 162);
  ctx.quadraticCurveTo(78, 164, 102, 170);
  ctx.quadraticCurveTo(128, 170, 152, 158);
  ctx.lineTo(146, 120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ดาวจิ๋วบนซับในผ้าคลุม
  ctx.fillStyle = th.gold;
  drawFourPointStarPath(ctx, 62, 169, 4.4, 1.6, 0.2);
  ctx.fill();
  drawFourPointStarPath(ctx, 90, 173, 3.6, 1.3, 0.5);
  ctx.fill();

  // 3) ไม้กวาดแม่มดทรงโค้งเก๋ๆ + พู่ฟางหลายชั้น + โบว์ใหญ่ห้อยกระดิ่ง
  // 3A: ปลายฟางไม้กวาด (ซ้ายล่าง)
  const strawGrad = ctx.createLinearGradient(14, 166, 70, 210);
  strawGrad.addColorStop(0, '#FEF08A');
  strawGrad.addColorStop(0.5, '#F59E0B');
  strawGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = strawGrad;
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 176);
  ctx.quadraticCurveTo(40, 160, 16, 166);
  ctx.lineTo(28, 178);
  ctx.lineTo(10, 186);
  ctx.lineTo(26, 194);
  ctx.lineTo(14, 208);
  ctx.quadraticCurveTo(42, 206, 68, 189);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // เส้นฟางละเอียด
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(58, 180);
  ctx.quadraticCurveTo(38, 172, 24, 174);
  ctx.moveTo(60, 184);
  ctx.quadraticCurveTo(38, 184, 22, 189);
  ctx.moveTo(61, 187);
  ctx.quadraticCurveTo(42, 195, 26, 201);
  ctx.stroke();

  // 3B: ด้ามไม้กวาดโค้งขัดเงา
  const woodGrad = ctx.createLinearGradient(62, 184, 218, 152);
  woodGrad.addColorStop(0, '#8B5A32');
  woodGrad.addColorStop(0.5, '#C08552');
  woodGrad.addColorStop(1, '#7C4A24');
  ctx.strokeStyle = '#5A3217';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(60, 183);
  ctx.quadraticCurveTo(138, 176, 216, 154);
  ctx.stroke();

  ctx.strokeStyle = woodGrad;
  ctx.lineWidth = 7.4;
  ctx.beginPath();
  ctx.moveTo(60, 183);
  ctx.quadraticCurveTo(138, 176, 216, 154);
  ctx.stroke();

  // ไฮไลต์เงาบนด้ามไม้
  ctx.strokeStyle = 'rgba(255, 245, 230, 0.52)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(72, 180);
  ctx.quadraticCurveTo(140, 173, 210, 152);
  ctx.stroke();

  // หัวไม้กวาดประดับจันทร์เสี้ยวทอง
  drawCrescentMoon(ctx, 223, 151, 10, -0.5, th.gold, 1, '#FFFDF9');
  ctx.fillStyle = th.colorA;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(216, 154, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3C: โบว์ใหญ่ผูกคอไม้กวาด + ชายริบบิ้นปลิว + กระดิ่งทอง
  ctx.save();
  ctx.translate(64, 182);
  ctx.rotate(-0.14);
  // ชายริบบิ้นปลิวไปด้านหลัง
  ctx.fillStyle = th.ribbon;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(-18, 14, -30, 26);
  ctx.lineTo(-22, 30);
  ctx.quadraticCurveTo(-10, 20, 4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // แถบรัดคอไม้กวาด
  traceRoundedRect(ctx, -5, -10, 11, 20, 4);
  ctx.fillStyle = th.colorA;
  ctx.fill();
  ctx.strokeStyle = th.gold;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // ปีกโบว์ด้านบน
  ctx.fillStyle = th.ribbon;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-7, -14, 9, 5.5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(7, -14, 9, 5.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -11, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = th.gold;
  ctx.fill();
  ctx.stroke();
  // กระดิ่งทองจิ๋วห้อยใต้ไม้กวาด
  ctx.fillStyle = th.gold;
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(2, 15, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 4) ขาไขว้น่ารัก (ถุงน่องลายทางครีม-เบอร์รี) + รองเท้าบูทแม่มดหัวแหลมโค้ง
  const drawBootLeg = (hipX, hipY, kneeX, kneeY, footX, footY, bootDir = 1) => {
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 10.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.quadraticCurveTo(kneeX, kneeY, footX, footY);
    ctx.stroke();

    ctx.strokeStyle = th.colorA;
    ctx.lineWidth = 8.5;
    ctx.setLineDash([4.5, 4.5]);
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.quadraticCurveTo(kneeX, kneeY, footX, footY);
    ctx.stroke();
    ctx.setLineDash([]);

    // บูทแม่มดหัวแหลมโค้งขึ้น
    ctx.fillStyle = th.cloakOuter;
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(footX - 6, footY - 4);
    ctx.lineTo(footX + 6, footY - 4);
    ctx.quadraticCurveTo(footX + 10 * bootDir, footY + 7, footX + 18 * bootDir, footY + 4);
    ctx.quadraticCurveTo(footX + 12 * bootDir, footY + 13, footX - 5, footY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // หัวเข็มขัดทองบนบูท
    ctx.fillStyle = th.gold;
    traceRoundedRect(ctx, footX - 3, footY - 1, 6, 4.5, 1.2);
    ctx.fill();
  };

  drawBootLeg(124, 166, 114, 186, 108, 200, 1);
  drawBootLeg(140, 164, 146, 184, 152, 198, 1);

  // 5) ชุดกระโปรงแม่มดคอร์เซ็ตพองระบาย + ปกคอครีมเซรามิก
  const dressGrad = ctx.createLinearGradient(108, 118, 158, 174);
  dressGrad.addColorStop(0, th.hatMid);
  dressGrad.addColorStop(0.55, th.dressBot);
  dressGrad.addColorStop(1, th.hatDark);
  ctx.fillStyle = dressGrad;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(118, 120);
  ctx.lineTo(148, 120);
  ctx.quadraticCurveTo(164, 148, 162, 170);
  ctx.quadraticCurveTo(148, 176, 134, 172);
  ctx.quadraticCurveTo(118, 178, 104, 168);
  ctx.quadraticCurveTo(106, 146, 118, 120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ลูกไม้ชายกระโปรงสีครีม
  ctx.strokeStyle = th.dressTop;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(106, 166);
  ctx.quadraticCurveTo(120, 175, 134, 169);
  ctx.quadraticCurveTo(148, 174, 160, 167);
  ctx.stroke();

  // เข็มขัดเอวสีทอง + ปกคอจีบ + เข็มกลัดอัญมณี
  ctx.strokeStyle = th.gold;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(116, 143);
  ctx.quadraticCurveTo(134, 148, 150, 142);
  ctx.stroke();

  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = th.colorB;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(116, 119);
  ctx.quadraticCurveTo(124, 132, 134, 127);
  ctx.quadraticCurveTo(144, 132, 150, 119);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = th.gold;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(134, 126, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 6) ลอนผมพริ้วรับลมด้านหลัง
  const hairGrad = ctx.createLinearGradient(84, 72, 158, 146);
  hairGrad.addColorStop(0, th.hairHi);
  hairGrad.addColorStop(0.55, th.hair);
  hairGrad.addColorStop(1, th.hatDark);
  ctx.fillStyle = hairGrad;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(104, 88);
  ctx.bezierCurveTo(76, 98, 66, 124, 76, 142);
  ctx.quadraticCurveTo(90, 138, 98, 130);
  ctx.quadraticCurveTo(102, 142, 114, 140);
  ctx.lineTo(154, 122);
  ctx.quadraticCurveTo(164, 100, 150, 82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 7) ใบหน้าเซรามิกน่ารักมีชีวิตชีวา
  const faceGrad = ctx.createRadialGradient(130, 94, 4, 134, 100, 26);
  faceGrad.addColorStop(0, '#FFF9F4');
  faceGrad.addColorStop(0.75, '#FFEBD9');
  faceGrad.addColorStop(1, '#F2CEB6');
  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = '#D9B29A';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(135, 100, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ผมหน้าม้าปัดเก๋ๆ
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.moveTo(111, 98);
  ctx.quadraticCurveTo(118, 76, 138, 76);
  ctx.quadraticCurveTo(154, 78, 158, 96);
  ctx.quadraticCurveTo(150, 86, 142, 93);
  ctx.quadraticCurveTo(136, 84, 128, 94);
  ctx.quadraticCurveTo(120, 86, 111, 98);
  ctx.closePath();
  ctx.fill();

  // ไฮไลต์เงาผม
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(134, 96, 16, -2.35, -1.25);
  ctx.stroke();

  // ตาโตมีประกายดาว + ขนตาเก๋ๆ
  const drawEye = (ex, ey) => {
    ctx.fillStyle = th.hatDark;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 3.9, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // สีตาด้านล่าง
    ctx.fillStyle = th.colorB;
    ctx.beginPath();
    ctx.arc(ex, ey + 1.8, 2.2, 0, Math.PI);
    ctx.fill();
    // ประกายตา
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 1.3, ey - 1.6, 1.5, 0, Math.PI * 2);
    ctx.arc(ex + 1.3, ey + 1.5, 0.75, 0, Math.PI * 2);
    ctx.fill();
    // หางขนตา
    ctx.strokeStyle = th.hatDark;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex - 3.6, ey - 3.6);
    ctx.quadraticCurveTo(ex, ey - 5.4, ex + 4.4, ey - 3.4);
    ctx.stroke();
  };
  drawEye(127, 102);
  drawEye(144.5, 102);

  // แก้มชมพู + รอยยิ้มมั่นใจ
  ctx.fillStyle = `${th.colorB}B8`;
  ctx.beginPath();
  ctx.ellipse(119.5, 108.5, 4.4, 2.3, -0.1, 0, Math.PI * 2);
  ctx.ellipse(151, 108.5, 4.4, 2.3, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#B85D4E';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(136, 108, 4.2, 0.18, Math.PI - 0.12);
  ctx.stroke();

  // 8) หมวกแม่มดปีกกว้างทรงเก๋ (เอียงเฉียง + ยอดงอห้อยจี้จันทร์เสี้ยว + ช่อเบอร์รี)
  const hatGrad = ctx.createLinearGradient(86, 18, 174, 88);
  hatGrad.addColorStop(0, th.hatHighlight);
  hatGrad.addColorStop(0.45, th.hatMid);
  hatGrad.addColorStop(1, th.hatDark);

  // ปีกหมวกทรงโค้งพริ้ว
  ctx.fillStyle = th.hatDark;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(132, 77, 50, 14.5, -0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ขอบปีกหมวกสีทอง
  ctx.strokeStyle = th.gold;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(132, 77, 46, 11.5, -0.11, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // กรวยหมวกโค้งงอเก๋ๆ ไปด้านหลัง
  ctx.fillStyle = hatGrad;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 2.3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(98, 76);
  ctx.bezierCurveTo(104, 42, 118, 16, 152, 16);
  ctx.bezierCurveTo(136, 28, 144, 48, 164, 71);
  ctx.quadraticCurveTo(132, 82, 98, 76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ไฮไลต์เงาเซรามิกบนหมวก
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(114, 58);
  ctx.quadraticCurveTo(122, 34, 141, 24);
  ctx.stroke();

  // จี้จันทร์เสี้ยวทองห้อยจากปลายหมวก
  ctx.strokeStyle = th.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(152, 17);
  ctx.lineTo(159, 30);
  ctx.stroke();
  drawCrescentMoon(ctx, 160, 35, 6.2, 0.35, th.gold, 1, '#FFFDF9');

  // แถบคาดหมวก + ช่อเบอร์รีกับใบมิ้นต์
  ctx.strokeStyle = th.ribbon;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(103, 73);
  ctx.quadraticCurveTo(132, 80, 161, 69);
  ctx.stroke();

  // ใบมิ้นต์บนหมวก
  ctx.fillStyle = '#4ADE80';
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(115, 64, 8, 4.2, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(127, 63, 7.5, 3.8, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ผลเบอร์รีกลอสซี 2 ลูกติดหมวก
  ctx.fillStyle = th.colorA;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(120, 69, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(129, 71.5, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(118.2, 67.2, 1.7, 0, Math.PI * 2);
  ctx.arc(127.6, 70, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // 9) แขนขวา + คทาเวทมนตร์หัวจันทร์เสี้ยวและดาวประกาย
  ctx.strokeStyle = th.dressBot;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(148, 130);
  ctx.lineTo(166, 126);
  ctx.stroke();

  ctx.fillStyle = '#FFEBD9';
  ctx.strokeStyle = '#D9B29A';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(169, 125, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ก้านคทาเวททอง
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(164, 130);
  ctx.lineTo(212, 92);
  ctx.stroke();

  ctx.strokeStyle = th.gold;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(164, 130);
  ctx.lineTo(212, 92);
  ctx.stroke();

  // ปลายคทา: เสี้ยวจันทร์โอบดาวประกาย
  drawCrescentMoon(ctx, 214, 90, 13, -0.7, th.gold, 1, '#FFFDF9');
  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = th.colorA;
  ctx.lineWidth = 1.8;
  drawFourPointStarPath(ctx, 220, 86, 12.5, 4.4, 0.25);
  ctx.fill();
  ctx.stroke();

  chibiWitchCache.set(suit, c);
  return c;
}

function getWitchCardSprite(suit = 'hearts') {
  const hit = witchCardCache.get(suit);
  if (hit) return hit;

  const th = WITCH_THEMES[suit] || WITCH_THEMES.hearts;
  const w = 152;
  const h = 216;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, th.hatDark);
  bg.addColorStop(0.5, th.hatMid);
  bg.addColorStop(1, th.cloakOuter);

  traceRoundedRect(ctx, 5, 5, w - 10, h - 10, 20);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = th.gold;
  ctx.stroke();

  // กรอบในสไตล์การ์ดเวทเซรามิก
  traceRoundedRect(ctx, 13, 13, w - 26, h - 26, 13);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = th.colorB;
  ctx.stroke();

  // วงแสงหลังตัวแม่มดบนหน้าการ์ด
  const innerGlow = ctx.createRadialGradient(w / 2, h * 0.48, 8, w / 2, h * 0.48, 54);
  innerGlow.addColorStop(0, `${th.colorB}66`);
  innerGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = innerGlow;
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.48, 54, 0, Math.PI * 2);
  ctx.fill();

  const witchSprite = getChibiWitchSprite(suit);
  ctx.drawImage(witchSprite, w / 2 - 58, 36, 116, 116);

  drawCrescentMoon(ctx, 27, 29, 5.5, -0.4, th.gold, 0.95);
  drawCrescentMoon(ctx, w - 27, 29, 5.5, 2.7, th.gold, 0.95);

  ctx.fillStyle = th.gold;
  ctx.font = '900 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ WITCH ★', w / 2, 29);

  // ป้ายชื่อด้านล่างการ์ด
  traceRoundedRect(ctx, 24, 166, w - 48, 24, 12);
  ctx.fillStyle = 'rgba(255, 253, 249, 0.16)';
  ctx.fill();
  ctx.strokeStyle = `${th.gold}88`;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#FFFDF5';
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.fillText(`แม่มด${th.label}`, w / 2, 178);

  witchCardCache.set(suit, c);
  return c;
}

function getSpinMiniCardSprite(suit = 'hearts') {
  const hit = spinMiniCardCache.get(suit);
  if (hit) return hit;

  const th = WITCH_THEMES[suit] || WITCH_THEMES.hearts;
  const w = 48;
  const h = 68;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, th.hatMid);
  bg.addColorStop(1, th.colorA);
  traceRoundedRect(ctx, 2, 2, w - 4, h - 4, 9);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = th.gold;
  ctx.stroke();

  drawCrescentMoon(ctx, w / 2, h / 2, 10, -0.45, th.gold, 0.95, '#FFFDF9');

  spinMiniCardCache.set(suit, c);
  return c;
}

export function createBerryWitchEffect({
  suit = 'hearts',
  casterSeatIndex = -1,
  mySeatIndex = -1,
  transformedCount = 3,
  transformedCardIds = [],
  isMobile = false,
  liteMode = false
} = {}) {
  const theme = WITCH_THEMES[suit] || WITCH_THEMES.hearts;
  const casterIsMe = casterSeatIndex === mySeatIndex;
  const casterSelector = casterIsMe ? '[data-vfx-anchor="hand"]' : `[data-seat-orbit="${casterSeatIndex}"]`;
  const count = Math.max(1, Math.min(5, Number(transformedCount) || transformedCardIds.length || 3));

  // สร้างชุดละอองเวทสไตล์แม่มดตามหลังไม้กวาด (จันทร์เสี้ยว + ดาวประกาย + เบอร์รี)
  const baseTrailCount = isMobile ? 22 : 36;
  const trailCount = liteMode ? Math.max(8, Math.round(baseTrailCount * 0.35)) : baseTrailCount;
  const trailParticles = Array.from({ length: trailCount }, (_, i) => ({
    lag: 0.025 + (i / trailCount) * 0.44,
    spreadX: (Math.random() - 0.5) * 32,
    spreadY: (Math.random() - 0.5) * 26,
    phase: Math.random() * Math.PI * 2,
    size: 4.5 + (i % 4) * 2.1,
    kind: i % 6 === 0 ? 'crescent' : i % 7 === 0 ? 'berry' : 'star',
    color: i % 3 === 0 ? '#FFFDF5' : i % 2 === 0 ? theme.gold : theme.colorB
  }));

  // อนุภาคระเบิด "ปุ้ม!" ล่วงหน้าให้แต่ละใบ (ไล่จากซ้ายไปขวา)
  const baseSeedCount = isMobile ? 10 : 16;
  const seedCount = liteMode ? Math.max(4, Math.round(baseSeedCount * 0.35)) : baseSeedCount;
  const burstSeeds = Array.from({ length: 5 }, () =>
    Array.from({ length: seedCount }, (_, k) => {
      const ang = (k / seedCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      return {
        ang,
        dist: (isMobile ? 36 : 56) + Math.random() * (isMobile ? 28 : 44),
        size: 5 + Math.random() * 5.5,
        kind: !liteMode && k % 5 === 0 ? 'berry' : !liteMode && k % 4 === 1 ? 'crescent' : 'star',
        color: k % 3 === 0 ? '#FFFFFF' : k % 2 === 0 ? theme.gold : theme.colorB
      };
    })
  );

  const safeCardIds = Array.isArray(transformedCardIds) ? transformedCardIds.filter(Boolean) : [];
  const cardSelectors = safeCardIds.map((cid) => `[data-card-id="${cid}"]`);

  return {
    kind: 'berry_witch',
    startTime: performance.now(),
    duration: 3850,
    suit,
    theme,
    casterIsMe,
    casterSelector,
    transformedCount: count,
    transformedCardIds: safeCardIds,
    cardSelectors,
    trailParticles,
    burstSeeds,
    isMobile,
    liteMode
  };
}

function sampleWitchPosition(elapsed, deckPos, isMobile) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const hoverX = vw * 0.5;
  const hoverY = Math.max(isMobile ? 248 : 200, vh * (isMobile ? 0.365 : 0.355));
  const swayAmpX = isMobile ? Math.min(82, vw * 0.22) : Math.min(138, vw * 0.14);
  const bobAmpY = isMobile ? 16 : 22;

  // เฟส 1 (340 - 1080ms): บินโฉบโค้งตัว S ออกจากการ์ดแม่มดเพื่อให้เทลริบบิ้นพาดสวย
  if (elapsed < 1080) {
    const p = easeOutCubic((elapsed - 340) / 740);
    const startX = deckPos.x;
    const startY = Math.max(82, deckPos.y - 44);
    const ctrlX = startX - (isMobile ? 130 : 230);
    const ctrlY = hoverY + (isMobile ? 22 : 34);
    const x = quadBezier(startX, ctrlX, hoverX, p);
    const y = quadBezier(startY, ctrlY, hoverY, p);
    return {
      x,
      y,
      scale: 0.46 + p * 0.72,
      facingRight: p > 0.26,
      tilt: (1 - p) * -0.24 + Math.sin(p * Math.PI) * 0.12
    };
  }

  // เฟส 2 & 3 (1080 - 3100ms): บินร่อนเป็นเลข 8 กว้างๆ กลางบนจอ ร่ายเวทและทิ้งหางริบบิ้นพริ้วตลอด
  if (elapsed < 3100) {
    const tSec = (elapsed - 1080) / 1000;
    const swayX = Math.sin(tSec * 2.5) * swayAmpX;
    const bobY = Math.sin(tSec * 5.0) * bobAmpY;
    const vx = Math.cos(tSec * 2.5) * swayAmpX * 2.5;
    const castPulse = elapsed >= 2200 ? 0.07 * Math.sin((elapsed - 2200) * 0.025) : 0;
    return {
      x: hoverX + swayX,
      y: hoverY + bobY,
      scale: 1.18 + castPulse,
      facingRight: vx >= -12,
      tilt: Math.max(-0.22, Math.min(0.22, Math.sin(tSec * 5.0) * 0.12))
    };
  }

  // เฟส 4 (3100 - 3850ms): พุ่งโค้งทะยานออกขวาบน ทิ้งหางดาวหางยาว
  const p = easeInOutCubic((elapsed - 3100) / 720);
  const tEnd = (3100 - 1080) / 1000;
  const startX = hoverX + Math.sin(tEnd * 2.5) * swayAmpX;
  const startY = hoverY + Math.sin(tEnd * 5.0) * bobAmpY;
  const ctrlX = vw * 0.78;
  const ctrlY = hoverY + (isMobile ? 28 : 42);
  const endX = vw + 160;
  const endY = Math.max(isMobile ? 210 : 145, hoverY - (isMobile ? 56 : 95));

  return {
    x: quadBezier(startX, ctrlX, endX, p),
    y: quadBezier(startY, ctrlY, endY, p),
    scale: Math.max(0.45, 1.18 - p * 0.42),
    facingRight: true,
    tilt: -0.26 * p
  };
}

/**
 * คำนวณพิกัดปลายฟางไม้กวาดจริงบนจอ เพื่อให้หางริบบิ้นพุ่งออกจากท้ายไม้กวาดเป๊ะๆ
 */
function getBroomTailPoint(pos, isMobile) {
  const drawSize = (isMobile ? 114 : 156) * pos.scale;
  const localX = (pos.facingRight ? -0.34 : 0.34) * drawSize;
  const localY = 0.21 * drawSize;
  const cos = Math.cos(pos.tilt);
  const sin = Math.sin(pos.tilt);
  return {
    x: pos.x + localX * cos - localY * sin,
    y: pos.y + localX * sin + localY * cos
  };
}

/**
 * วาดเทลริบบิ้นแสงเวทสไตล์แม่มด (3 ชั้นเรียวแหลม + เกลียวดาวหางทอง-ม่วง)
 */
function renderWitchCometTrail(ctx, safeElapsed, deckPos, theme, wAlpha, isMobile, liteMode, tSec) {
  const sampleCount = liteMode ? 12 : isMobile ? 18 : 26;
  const maxLagMs = liteMode ? 360 : 540;
  const pts = [];

  for (let i = 0; i < sampleCount; i += 1) {
    const frac = i / (sampleCount - 1);
    const sampleT = safeElapsed - frac * maxLagMs;
    if (sampleT < 340) break;
    const p = sampleWitchPosition(sampleT, deckPos, isMobile);
    const tail = getBroomTailPoint(p, isMobile);
    pts.push({ x: tail.x, y: tail.y, frac, scale: p.scale });
  }

  if (pts.length < 3) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // วาดริบบิ้นเป็นปล้องไล่ความหนา-ความจาง (เรียวแหลมจากปลายไม้กวาดสู่หาง)
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const taper = Math.pow(1 - a.frac, 1.45);
    const alphaSeg = taper * wAlpha;
    if (alphaSeg <= 0.015) continue;

    // ชั้นที่ 1: หมอกอาร์เคนกว้างสีผลไม้เข้ม
    ctx.strokeStyle = theme.trailOuter;
    ctx.globalAlpha = alphaSeg * 0.34;
    ctx.lineWidth = Math.max(1.2, (isMobile ? 22 : 30) * taper * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // ชั้นที่ 2: ริบบิ้นแสงพาสเทลหลัก
    ctx.strokeStyle = theme.trailMid;
    ctx.globalAlpha = alphaSeg * 0.62;
    ctx.lineWidth = Math.max(1, (isMobile ? 11 : 15) * taper * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // ชั้นที่ 3: แกนประกายครีม-ทองคมชัด
    ctx.strokeStyle = i % 2 === 0 ? theme.trailCore : theme.gold;
    ctx.globalAlpha = alphaSeg * 0.85;
    ctx.lineWidth = Math.max(0.8, (isMobile ? 3.8 : 5.2) * taper * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // เส้นเกลียวเวททองคำพันรอบหางไม้กวาด (ปิดใน Lite Mode)
  if (!liteMode) {
    ctx.strokeStyle = theme.gold;
    ctx.lineWidth = isMobile ? 1.8 : 2.3;
    ctx.globalAlpha = wAlpha * 0.72;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 1) {
      const p = pts[i];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const dx = next.x - p.x;
      const dy = next.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const amp = (isMobile ? 9 : 13) * Math.sin(p.frac * Math.PI) * p.scale;
      const wave = Math.sin(p.frac * 15 - tSec * 14) * amp;
      const wx = p.x + nx * wave;
      const wy = p.y + ny * wave;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
  }

  // จุดแสงบูสต์ตรงปลายฟางไม้กวาด
  const head = pts[0];
  drawGlowSprite(ctx, head.x, head.y, (isMobile ? 28 : 40) * head.scale, theme.gold, wAlpha * 0.75, theme.trailMid);
  ctx.restore();
}

/**
 * หาจุดศูนย์กลางของการ์ดเป้าหมายเรียงจากซ้ายไปขวาจริงบนหน้าจอ (ผ่าน resolveAnchor cache)
 */
function resolveTargetCardSlots(fx, now, resolveAnchor) {
  const { casterIsMe, casterSelector, cardSelectors, transformedCount, isMobile } = fx;

  if (casterIsMe && Array.isArray(cardSelectors) && cardSelectors.length > 0) {
    const found = [];
    for (const sel of cardSelectors) {
      const pt = resolveAnchor(sel, Number.NaN, Number.NaN, now);
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
        found.push({ x: pt.x, y: pt.y });
      }
    }
    if (found.length > 0) {
      found.sort((a, b) => a.x - b.x);
      return found;
    }
  }

  const base = resolveAnchor(
    casterSelector,
    window.innerWidth * 0.5,
    casterIsMe ? window.innerHeight * 0.85 : window.innerHeight * 0.36,
    now
  );

  const count = Math.max(1, transformedCount);
  const gap = casterIsMe ? (isMobile ? 54 : 84) : (isMobile ? 34 : 46);
  const startX = base.x - ((count - 1) * gap) / 2;
  return Array.from({ length: count }, (_, idx) => ({
    x: startX + idx * gap,
    y: base.y
  }));
}

export function renderBerryWitchEffect(
  frontCtx,
  backCtx,
  fx,
  elapsed,
  now,
  resolveAnchor,
  drawCrispFlashBlink
) {
  const safeElapsed = Math.max(0, elapsed);
  const { suit, theme, casterIsMe, trailParticles, burstSeeds, isMobile, liteMode } = fx;
  const tSec = safeElapsed / 1000;

  const deckPos = resolveAnchor(
    '[data-vfx-anchor="deck"]',
    window.innerWidth * 0.48,
    window.innerHeight * 0.45,
    now
  );
  const slots = resolveTargetCardSlots(fx, now, resolveAnchor);

  // =========================================================================
  // 1) การ์ดแม่มดเด้งพลิกจากกองจั่ว (0 - 680ms)
  // =========================================================================
  if (safeElapsed <= 680) {
    const liftP = Math.max(0.01, easeOutBack(safeElapsed / 320));
    const clampedLift = Math.max(0.01, Math.min(1, liftP));
    const fade = safeElapsed > 440 ? Math.max(0, 1 - (safeElapsed - 440) / 240) : 1;

    const showX = window.innerWidth * 0.5;
    const showY = Math.max(isMobile ? 255 : 210, Math.min(window.innerHeight * 0.46, deckPos.y - (isMobile ? 24 : 36)));
    const cx = deckPos.x + (showX - deckPos.x) * clampedLift;
    const cy = deckPos.y + (showY - deckPos.y) * clampedLift;
    const flipX =
      safeElapsed < 220
        ? Math.max(0.15, Math.abs(Math.cos(((220 - safeElapsed) / 220) * Math.PI * 0.5)))
        : 1;

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    drawGlowSprite(frontCtx, cx, cy, (isMobile ? 102 : 140) * clampedLift, theme.glow, fade * 0.88, theme.gold);

    const rx = Math.max(0.01, (isMobile ? 54 : 78) * clampedLift);
    const ry = Math.max(0.01, (isMobile ? 21 : 31) * clampedLift);
    frontCtx.strokeStyle = theme.gold;
    frontCtx.lineWidth = 2.8;
    frontCtx.globalAlpha = fade * 0.9;
    frontCtx.beginPath();
    frontCtx.ellipse(deckPos.x, deckPos.y, rx, ry, 0, 0, Math.PI * 2);
    frontCtx.stroke();
    frontCtx.restore();

    if (fade > 0.02) {
      const cardSprite = getWitchCardSprite(suit);
      const cw = (isMobile ? 90 : 120) * Math.min(1.06, 0.55 + clampedLift * 0.5);
      const ch = (isMobile ? 128 : 170) * Math.min(1.06, 0.55 + clampedLift * 0.5);
      frontCtx.save();
      frontCtx.globalAlpha = fade;
      frontCtx.translate(cx, cy);
      frontCtx.scale(flipX, 1);
      frontCtx.drawImage(cardSprite, -cw / 2, -ch / 2, cw, ch);
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 2) คำนวณตำแหน่งแม่มด (340 - 3850ms) + ลำแสงร่ายมนตร์ลงการ์ดเป้าหมาย
  // =========================================================================
  let witchPos = null;
  if (safeElapsed >= 340) {
    witchPos = sampleWitchPosition(safeElapsed, deckPos, isMobile);
  }

  // 2A) เฟส 1 (300 - 1100ms): ออร่าเรืองแสงเตือนที่การ์ดเป้าหมายแต่ละใบ
  if (safeElapsed >= 300 && safeElapsed <= 1100) {
    const p = clamp01((safeElapsed - 300) / 500);
    const pulse = 0.65 + 0.35 * Math.sin(tSec * 14);
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const s of slots) {
      drawGlowSprite(
        frontCtx,
        s.x,
        s.y,
        (isMobile ? 44 : 60) * p * pulse,
        theme.colorB,
        0.58 * p,
        theme.gold
      );
    }
    frontCtx.restore();
  }

  // 2B) เฟส 2 (1000 - 2280ms): วงเวทแม่มด 2 ชั้น + ลำแสงโค้งจากปลายคทา + การ์ดหมุนพลิกสุ่ม
  if (safeElapsed >= 1000 && safeElapsed <= 2280 && witchPos) {
    const spinCard = getSpinMiniCardSprite(suit);
    const fadeIn = clamp01((safeElapsed - 1000) / 180);
    const fadeOut = safeElapsed > 2120 ? clamp01(1 - (safeElapsed - 2120) / 160) : 1;
    const alpha = fadeIn * fadeOut;

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    // วงแหวนเวทมนตร์ 2 ชั้นหมุนสวนทางใต้ไม้กวาด
    const ringR = Math.max(0.01, (isMobile ? 58 : 80) * (0.88 + 0.12 * Math.sin(tSec * 7)));
    frontCtx.strokeStyle = theme.gold;
    frontCtx.lineWidth = 2.2;
    frontCtx.globalAlpha = alpha * 0.8;
    frontCtx.setLineDash([10, 6]);
    frontCtx.beginPath();
    frontCtx.ellipse(witchPos.x, witchPos.y + 18, ringR, Math.max(0.01, ringR * 0.34), tSec * 1.4, 0, Math.PI * 2);
    frontCtx.stroke();

    if (!liteMode) {
      frontCtx.strokeStyle = theme.colorB;
      frontCtx.lineWidth = 1.6;
      frontCtx.globalAlpha = alpha * 0.65;
      frontCtx.setLineDash([4, 6]);
      frontCtx.beginPath();
      frontCtx.ellipse(
        witchPos.x,
        witchPos.y + 18,
        Math.max(0.01, ringR * 0.72),
        Math.max(0.01, ringR * 0.24),
        -tSec * 1.9,
        0,
        Math.PI * 2
      );
      frontCtx.stroke();
    }
    frontCtx.setLineDash([]);

    // เส้นลำแสงเวทจากปลายคทาแม่มดพุ่งไปยังการ์ดแต่ละใบ
    const wandX = witchPos.x + (witchPos.facingRight ? (isMobile ? 42 : 56) : -(isMobile ? 42 : 56));
    const wandY = witchPos.y - (isMobile ? 16 : 22);
    drawGlowSprite(frontCtx, wandX, wandY, isMobile ? 26 : 36, theme.gold, alpha * 0.85, '#FFFFFF');

    for (let i = 0; i < slots.length; i += 1) {
      const s = slots[i];
      const ctrlX = (wandX + s.x) * 0.5 + Math.sin(tSec * 8 + i * 1.4) * 28;
      const ctrlY = (wandY + s.y) * 0.5 - 12;

      frontCtx.strokeStyle = theme.trailMid;
      frontCtx.lineWidth = isMobile ? 4.2 : 5.6;
      frontCtx.globalAlpha = alpha * 0.28;
      frontCtx.beginPath();
      frontCtx.moveTo(wandX, wandY);
      frontCtx.quadraticCurveTo(ctrlX, ctrlY, s.x, s.y);
      frontCtx.stroke();

      frontCtx.strokeStyle = i % 2 === 0 ? theme.gold : '#FFFDF5';
      frontCtx.lineWidth = isMobile ? 1.8 : 2.3;
      frontCtx.globalAlpha = alpha * (0.58 + 0.25 * Math.sin(tSec * 16 + i));
      frontCtx.beginPath();
      frontCtx.moveTo(wandX, wandY);
      frontCtx.quadraticCurveTo(ctrlX, ctrlY, s.x, s.y);
      frontCtx.stroke();

      if (!liteMode) {
        const orbT = (tSec * 2.4 + i * 0.23) % 1;
        const ox = quadBezier(wandX, ctrlX, s.x, orbT);
        const oy = quadBezier(wandY, ctrlY, s.y, orbT);
        drawStarSprite(frontCtx, ox, oy, isMobile ? 14 : 18, theme.gold, alpha * 0.9, tSec * 10 + i);
        drawStarSprite(frontCtx, s.x, s.y - 10, isMobile ? 16 : 22, theme.gold, alpha * 0.72, tSec * 9 + i);
      }
    }
    frontCtx.restore();

    // สำหรับผู้ชมบนโต๊ะ วาดการ์ดจิ๋วหมุนพลิก 3D ลอยเหนือที่นั่งให้เห็นชัด
    if (!casterIsMe) {
      for (let i = 0; i < slots.length; i += 1) {
        const s = slots[i];
        const flipScaleX = Math.max(0.14, Math.abs(Math.cos(tSec * 15 + i * 0.9)));
        const cw = (isMobile ? 28 : 36) * flipScaleX;
        const ch = isMobile ? 42 : 54;
        frontCtx.save();
        frontCtx.globalAlpha = alpha * 0.95;
        frontCtx.translate(s.x, s.y - 12 + Math.sin(tSec * 8 + i) * 5);
        frontCtx.drawImage(spinCard, -cw / 2, -ch / 2, cw, ch);
        frontCtx.restore();
      }
    }
  }

  // 2C) เฟส 3 (2200 - 3400ms): ปุ้ม! ระเบิดแสงสำเร็จทีละใบ ไล่จากซ้ายไปขวา
  if (safeElapsed >= 2180 && safeElapsed <= 3400) {
    const count = Math.max(1, slots.length);
    const staggerMs = count > 1 ? Math.min(200, Math.floor(720 / (count - 1))) : 0;

    for (let i = 0; i < count; i += 1) {
      const burstStart = 2200 + i * staggerMs;
      const local = safeElapsed - burstStart;
      if (local < 0 || local > 620) continue;

      const p = clamp01(local / 620);
      const s = slots[i];
      const seeds = burstSeeds[i % burstSeeds.length];

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';

      // แสงแฟลช "ปุ้ม!" ตรงกลางใบ
      drawCrispFlashBlink(frontCtx, s.x, s.y, p, isMobile ? 92 : 128, theme.colorA, theme.gold);

      // วงแหวนช็อกเวฟขยายตัว
      const ringR = Math.max(0.01, (isMobile ? 16 : 22) + easeOutCubic(p) * (isMobile ? 56 : 82));
      frontCtx.strokeStyle = theme.gold;
      frontCtx.lineWidth = Math.max(0.5, 4.2 * (1 - p));
      frontCtx.globalAlpha = Math.max(0, 1 - p);
      frontCtx.beginPath();
      frontCtx.ellipse(s.x, s.y, ringR, ringR, 0, 0, Math.PI * 2);
      frontCtx.stroke();

      // จันทร์เสี้ยว ดาวประกาย และผลเบอร์รีพุ่งกระจายรอบใบ
      for (const sp of seeds) {
        const d = easeOutCubic(p) * sp.dist;
        const px = s.x + Math.cos(sp.ang) * d;
        const py = s.y + Math.sin(sp.ang) * d - p * 12;
        const fade = Math.max(0, 1 - p * 1.05);
        if (sp.kind === 'berry') {
          frontCtx.restore();
          drawBerrySprite(frontCtx, px, py, (isMobile ? 14 : 18) * (0.6 + fade * 0.5), suit, fade, sp.ang + p * 4);
          frontCtx.save();
          frontCtx.globalCompositeOperation = 'lighter';
        } else if (sp.kind === 'crescent') {
          drawCrescentMoon(frontCtx, px, py, sp.size * 0.95, sp.ang + tSec * 5, theme.gold, fade * 0.92);
        } else {
          drawStarSprite(frontCtx, px, py, sp.size * 2.1, sp.color, fade, sp.ang + tSec * 6);
        }
      }
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 3) วาดเทลริบบิ้นแม่มด + ละอองจันทร์เสี้ยว + ตัวแม่มดขี่ไม้กวาด (340 - 3850ms)
  // =========================================================================
  if (witchPos) {
    const fadeIn = clamp01((safeElapsed - 340) / 180);
    const fadeOut = safeElapsed > 3580 ? clamp01(1 - (safeElapsed - 3580) / 270) : 1;
    const wAlpha = fadeIn * fadeOut;

    // 3A) หางริบบิ้นแสงเวท 3 ชั้น + เกลียวทองตามปลายไม้กวาด
    renderWitchCometTrail(frontCtx, safeElapsed, deckPos, theme, wAlpha, isMobile, liteMode, tSec);

    // 3B) ละอองจันทร์เสี้ยว ดาวประกาย และเบอร์รีฟุ้งรอบหางไม้กวาด
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const tp of trailParticles) {
      const sampleT = safeElapsed - tp.lag * 1000;
      if (sampleT < 340) continue;
      const pPos = sampleWitchPosition(sampleT, deckPos, isMobile);
      const tail = getBroomTailPoint(pPos, isMobile);
      const drift = tp.lag * 2.2;
      const px = tail.x + tp.spreadX * Math.sin(tSec * 3.8 + tp.phase) * drift;
      const py = tail.y + tp.spreadY * Math.cos(tSec * 3.2 + tp.phase) * drift - drift * 8;
      const fade = Math.max(0, (1 - tp.lag / 0.48) * wAlpha);

      if (tp.kind === 'berry') {
        frontCtx.restore();
        drawBerrySprite(frontCtx, px, py, (isMobile ? 11 : 14) * fade + 4, suit, fade * 0.88, tSec * 4 + tp.phase);
        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
      } else if (tp.kind === 'crescent') {
        drawCrescentMoon(frontCtx, px, py, tp.size * 0.95 * (0.5 + fade * 0.6), tSec * 3.2 + tp.phase, theme.gold, fade * 0.95);
      } else {
        drawStarSprite(frontCtx, px, py, tp.size * 1.9, tp.color, fade * 0.88, tSec * 5 + tp.phase);
      }
    }

    drawGlowSprite(
      frontCtx,
      witchPos.x,
      witchPos.y,
      (isMobile ? 76 : 110) * witchPos.scale,
      theme.glow,
      wAlpha * 0.52,
      theme.gold
    );
    frontCtx.restore();

    // 3C) วาดสไปรต์ตัวแม่มด 256x256
    const sprite = getChibiWitchSprite(suit);
    const drawSize = (isMobile ? 114 : 156) * witchPos.scale;
    frontCtx.save();
    frontCtx.globalAlpha = wAlpha;
    frontCtx.translate(witchPos.x, witchPos.y);
    if (!witchPos.facingRight) frontCtx.scale(-1, 1);
    frontCtx.rotate(witchPos.tilt);
    frontCtx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    frontCtx.restore();
  }
}