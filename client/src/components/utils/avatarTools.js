export const OUTFIT_OPTIONS = [
  { id: 'mage-robe', name: 'จอมเวทคลาสสิก', desc: 'ผ้าคลุม + หมวกแหลม', badge: '🧙' },
  { id: 'cozy-scarf', name: 'ผ้าพันคอโคซี่', desc: 'โค้ทอุ่น + หมวกเบเร่ต์', badge: '🧣' },
  { id: 'berry-knight', name: 'อัศวินเบอร์รี่', desc: 'เกราะไหล่ + มงกุฎทอง', badge: '⚔️' },
  { id: 'alchemist', name: 'นักปรุงยาเวท', desc: 'หมวกปีกกว้าง + ขวดยา', badge: '🧪' },
  { id: 'cafe-maid', name: 'เมดคาเฟ่', desc: 'ผ้ากันเปื้อนลูกไม้ + โบว์', badge: '🎀' },
  { id: 'pastry-chef', name: 'เชฟขนมหวาน', desc: 'เสื้อเชฟ + หมวกพอง', badge: '👩‍🍳' },
  { id: 'cozy-hoodie', name: 'ฮู้ดหูแมว', desc: 'เสื้อฮู้ดอุ่น + หูแมว', badge: '🐱' },
  { id: 'festival-kimono', name: 'ยูกาตะเทศกาล', desc: 'โอบิผูกเอว + กิ๊บดอกไม้', badge: '👘' },
  { id: 'berry-witch', name: 'แม่มดเบอร์รี่', desc: 'ปกจีบระบาย + หมวกแม่มด', badge: '🫐' },
  { id: 'academy-uniform', name: 'นักเรียนเวท', desc: 'เนกไท + เบเร่ต์ติดปีก', badge: '🎓' },
  { id: 'royal-cape', name: 'ขุนนางหลวง', desc: 'ปกเฟอร์ + มงกุฎอัญมณี', badge: '👑' },
  { id: 'forest-ranger', name: 'นักเดินทางป่า', desc: 'ผ้าคลุมสั้น + หมวกขนนก', badge: '🪶' }
];

export const STAFF_OPTIONS = [
  { id: 'crystal-orb', name: 'คทาอัญมณี', badge: '🔮' },
  { id: 'crescent-moon', name: 'คทาจันทร์เสี้ยว', badge: '🌙' },
  { id: 'berry-wand', name: 'คทาเบอร์รี่', badge: '🍓' },
  { id: 'star-scepter', name: 'คทาดาวเวท', badge: '⭐' },
  { id: 'pastry-spoon', name: 'ช้อนขนมทอง', badge: '🥄' },
  { id: 'lace-parasol', name: 'ร่มลูกไม้', badge: '☂️' },
  { id: 'cat-bell-wand', name: 'คทาอุ้งเท้าแมว', badge: '🐾' },
  { id: 'mushroom-staff', name: 'คทาเห็ดเรืองแสง', badge: '🍄' },
  { id: 'mini-broom', name: 'ไม้กวาดแม่มด', badge: '🧹' },
  { id: 'lantern-staff', name: 'คทาโคมตะเกียง', badge: '🏮' },
  { id: 'crystal-blade', name: 'ดาบคริสตัล', badge: '🗡️' },
  { id: 'chrono-staff', name: 'คทานาฬิกาทราย', badge: '⏳' }
];

// รับเฉพาะรูปแรสเตอร์ ไม่รับ SVG (SVG ฝังสคริปต์/ลิงก์ภายนอกได้)
export const ALLOWED_AVATAR_MIME = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const MAX_AVATAR_UPLOAD_BYTES = 5 * 1024 * 1024; // ไฟล์ต้นฉบับที่เลือกอัปโหลดได้ไม่เกิน 5MB
export const MAX_AVATAR_DATA_URL_CHARS = 120_000; // ผลลัพธ์หลังบีบอัด (~90KB) เกินนี้ไม่แสดง

const SAFE_DATA_URL_RE = /^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/]+=*$/i;

/**
 * ตรวจว่า URL รูปโปรไฟล์ปลอดภัยพอจะใส่ <img src> / SVG <image href>
 * - ผ่านเฉพาะ data URL แรสเตอร์ (base64) ขนาดไม่เกินกำหนด หรือ https:// หรือพาธในเว็บเดียวกัน
 * - ตัด javascript:, data:image/svg+xml, blob:, http:// ทิ้งทั้งหมด
 */
export function isSafeAvatarImageUrl(value) {
  if (typeof value !== 'string') return false;
  const url = value.trim();
  if (!url || /[\s<>"'`]/.test(url)) return false;

  if (/^data:/i.test(url)) {
    return url.length <= MAX_AVATAR_DATA_URL_CHARS && SAFE_DATA_URL_RE.test(url);
  }
  if (url.startsWith('//')) return false;
  if (url.startsWith('/')) return !/\.svg(?:[?#].*)?$/i.test(url);
  if (/^https:\/\//i.test(url)) {
    return url.length <= 2048 && !/\.svg(?:[?#].*)?$/i.test(url);
  }
  return false;
}

/** คืน URL ที่ปลอดภัย หรือ '' ถ้าไม่ผ่าน (ให้ UI ถอยไปใช้ emoji แทน) */
export function sanitizeAvatarImageUrl(value) {
  return isSafeAvatarImageUrl(value) ? value.trim() : '';
}

/**
 * ครอปภาพโปรไฟล์เป็นสี่เหลี่ยมจัตุรัสตรงกลางและย่อขนาดเหลือ 128x128px (WebP/JPEG ~10-18KB)
 * เพื่อให้เก็บใน MongoDB และซิงค์ผ่าน Socket.io ได้ลื่นไม่หน่วง
 */
export function compressProfileImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('เลือกเป็นไฟล์รูปภาพเท่านั้นนะ'));
      return;
    }
    if (!ALLOWED_AVATAR_MIME.includes(String(file.type).toLowerCase())) {
      reject(new Error('รองรับเฉพาะรูป PNG, JPG, WebP หรือ GIF (ไม่รับไฟล์ SVG)'));
      return;
    }
    if (file.size > MAX_AVATAR_UPLOAD_BYTES) {
      reject(new Error('ไฟล์ใหญ่เกิน 5MB เลือกรูปที่เล็กกว่านี้นะ'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('อ่านไฟล์รูปไม่สำเร็จ ลองรูปอื่นดูนะ'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // ครอปสี่เหลี่ยมจัตุรัสตรงกลางภาพ
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        // พยายามใช้ WebP ก่อน (ขนาดเล็กกว่า) ถ้าเบราว์เซอร์ไม่รองรับจะสลับเป็น JPEG
        let dataUrl = canvas.toDataURL('image/webp', 0.82);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        if (dataUrl.length > 68_000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}