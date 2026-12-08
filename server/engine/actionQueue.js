/**
 * Server-side Promise Action Queue
 * ประมวลผลคำสั่งผู้เล่นทีละรายการแบบเรียงคิว ป้องกัน Race Condition
 * เมื่อผู้เล่นหลายคนกดจั่ว เก็บ ทิ้ง หรือน็อกในเสี้ยววินาทีเดียวกัน
 */
export class ActionQueue {
  constructor() {
    this.tail = Promise.resolve();
    this.pendingCount = 0;
  }

  enqueue(taskName, fn) {
    this.pendingCount += 1;
    const run = async () => {
      try {
        return await fn();
      } finally {
        this.pendingCount -= 1;
      }
    };

    const nextPromise = this.tail.then(run, run);
    // คงสายโซ่ Promise ไม่ให้พังหากงานก่อนหน้าโยน error
    this.tail = nextPromise.catch(() => {});
    return nextPromise;
  }

  getStats() {
    return { pendingCount: this.pendingCount };
  }
}

export const gameActionQueue = new ActionQueue();