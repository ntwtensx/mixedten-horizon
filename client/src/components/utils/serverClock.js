import { useMemo } from 'react';

/**
 * กัน Clock Skew: ห้ามเอา Date.now() ของเครื่องลูกค้าไปลบ deadlineAt/expiresAt ของ Server ตรงๆ
 * Server ส่ง remainingMs (เวลาที่เหลือ ณ ตอนส่ง) มาให้ -> ฝั่ง client "ตรึง" เวลาที่รับไว้
 * แล้วคำนวณเส้นตายเทียบนาฬิกาเครื่องตัวเองเท่านั้น
 */

/** แปลง remainingMs จาก Server เป็นเวลาเส้นตายตามนาฬิกาเครื่องนี้ (ms epoch) หรือ null ถ้าไม่มีข้อมูล */
export function anchorDeadline(remainingMs, receivedAt = Date.now()) {
  if (typeof remainingMs !== 'number' || !Number.isFinite(remainingMs)) return null;
  return receivedAt + Math.max(0, remainingMs);
}

/**
 * Hook ตรึงเส้นตายท้องถิ่นทุกครั้งที่ remainingMs / anchorKey เปลี่ยน
 * @param {number|null|undefined} remainingMs เวลาที่เหลือจาก Server
 * @param {*} anchorKey ค่าเสริมที่ต้องตรึงใหม่ เช่น id ของอีเวนต์
 */
export function useLocalDeadline(remainingMs, anchorKey = null) {
  return useMemo(
    () => anchorDeadline(remainingMs),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [remainingMs, anchorKey]
  );
}
