import React from 'react';
import { Flame } from 'lucide-react';
import EventPillBanner from './EventPillBanner';

export default function RainbowBurnBanner({ burnInfo }) {
  const casterName =
    burnInfo?.casterName ||
    burnInfo?.actorName ||
    burnInfo?.triggeredByName ||
    '';

  return (
    <EventPillBanner
      show={Boolean(burnInfo)}
      itemKey={burnInfo?.id || 'rainbow-burn'}
      bg="linear-gradient(135deg, rgba(190, 24, 93, 0.52) 0%, rgba(217, 119, 6, 0.44) 35%, rgba(14, 165, 233, 0.46) 70%, rgba(126, 34, 206, 0.54) 100%)"
      icon={
        <div className="w-8 h-8 rounded-full bg-white/25 border border-white/60 flex items-center justify-center shadow-inner">
          <Flame className="w-4 h-4 text-[#FEF08A] drop-shadow" />
        </div>
      }
      title="เปลวเพลิงสีรุ้งลุกโชน!"
      subtitle={
        casterName
          ? `${casterName} ปลุกคลื่นเพลิงเวทสับเปลี่ยนการ์ดบนโต๊ะ`
          : 'คลื่นเพลิงเวทกำลังเผาและสับเปลี่ยนการ์ดบนโต๊ะ'
      }
      subColor="rgba(255, 255, 255, 0.92)"
    />
  );
}