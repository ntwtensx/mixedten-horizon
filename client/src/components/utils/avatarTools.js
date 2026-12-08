export const OUTFIT_OPTIONS = [
  {
    id: 'mage-robe',
    name: 'จอมเวทคลาสสิก',
    desc: 'ผ้าคลุม + หมวกแหลม',
    badge: '🧙'
  },
  {
    id: 'cozy-scarf',
    name: 'ผ้าพันคอโคซี่',
    desc: 'โค้ทอุ่น + หมวกเบเร่ต์',
    badge: '🧣'
  },
  {
    id: 'berry-knight',
    name: 'อัศวินเบอร์รี่',
    desc: 'เกราะไหล่ + มงกุฎทอง',
    badge: '👑'
  },
  {
    id: 'alchemist',
    name: 'นักปรุงยาเวท',
    desc: 'หมวกปีกกว้าง + ขวดยา',
    badge: '🧪'
  }
];

export const STAFF_OPTIONS = [
  {
    id: 'crystal-orb',
    name: 'คทาอัญมณี',
    badge: '🔮'
  },
  {
    id: 'crescent-moon',
    name: 'คทาจันทร์เสี้ยว',
    badge: '🌙'
  },
  {
    id: 'berry-wand',
    name: 'คทาเบอร์รี่',
    badge: '🍓'
  },
  {
    id: 'star-scepter',
    name: 'คทาดาวเวท',
    badge: '⭐'
  }
];

/**
 * ครอปภาพโปรไฟล์เป็นสี่เหลี่ยมจัตุรัสตรงกลางและย่อขนาดเหลือ 128x128px (WebP/JPEG ~10-18KB)
 * เพื่อให้เก็บใน MongoDB และซิงค์ผ่าน Socket.io ได้ลื่นไม่หน่วง
 */
export function compressProfileImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('กรุณาเลือกไฟล์รูปภาพเท่านั้น'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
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