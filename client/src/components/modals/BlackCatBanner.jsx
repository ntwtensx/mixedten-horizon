import React from 'react';
import BlackCatIcon from '../utils/BlackCatIcon';
import EventPillBanner from './EventPillBanner';

export default function BlackCatBanner({ catInfo }) {
  const isDiscarded = catInfo?.phase === 'discarded';
  const actorName = catInfo?.actorName || 'ผู้เล่น';
  const swapLabel =
    catInfo?.swapSource === 'deck' ? 'สลับการ์ดกับกองจั่ว 1 ใบ' : 'สลับการ์ดกับกองทิ้ง 1 ใบ';

  return (
    <EventPillBanner
      show={Boolean(catInfo)}
      itemKey={catInfo?.id || 'black-cat-banner'}
      bg={
        isDiscarded
          ? 'linear-gradient(135deg, rgba(46, 16, 101, 0.66) 0%, rgba(124, 58, 237, 0.48) 52%, rgba(180, 83, 9, 0.56) 100%)'
          : 'linear-gradient(135deg, rgba(17, 10, 34, 0.72) 0%, rgba(76, 29, 149, 0.54) 55%, rgba(217, 119, 6, 0.52) 100%)'
      }
      icon={<BlackCatIcon size={34} className="drop-shadow-md" />}
      title={isDiscarded ? '🐾 รอยเท้าอาถรรพ์!' : '🐈‍⬛ แมวดำตามติด!'}
      titleColor="#FEF08A"
      sparkleColor="#FDE047"
      subtitle={
        isDiscarded
          ? `${actorName} สลัดแมวดำกลับกองจั่ว • ${swapLabel}`
          : `${actorName} โดนแมวดำกระโดดเข้ามือ (ปิดผนึกน็อกจนกว่าจะสลัดทิ้ง)`
      }
      subColor="#F5F3FF"
    />
  );
}