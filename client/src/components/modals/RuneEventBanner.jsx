import React from 'react';
import RuneIcon from '../utils/RuneIcon';
import EventPillBanner from './EventPillBanner';

export default function RuneEventBanner({ runeInfo }) {
  const runeType = runeInfo?.type || 'carousel_swap';
  const isHole = runeType === 'black_hole';
  const title = runeInfo?.name || (isHole ? 'หลุมดำดูดการ์ด' : 'วงเวียนสลับการ์ด');
  const subtitle = isHole
    ? 'หลุมดำกำลังดูดการ์ดกลางโต๊ะ รีบเลือกส่ง 1 ใบ!'
    : 'เวทสลับการ์ดแบบวนทำงานแล้ว เลือก 1 ใบก่อนหมดเวลา!';

  return (
    <EventPillBanner
      show={Boolean(runeInfo)}
      itemKey={runeInfo?.id || 'rune-event-banner'}
      bg={
        isHole
          ? 'linear-gradient(135deg, rgba(46, 16, 101, 0.80) 0%, rgba(124, 58, 237, 0.62) 55%, rgba(162, 28, 175, 0.72) 100%)'
          : 'linear-gradient(135deg, rgba(20, 83, 74, 0.80) 0%, rgba(42, 157, 143, 0.62) 55%, rgba(180, 120, 28, 0.72) 100%)'
      }
      icon={<RuneIcon type={runeType} size={34} className="drop-shadow-md" />}
      title={title}
      titleColor={isHole ? '#FAE8FF' : '#FEF5D6'}
      sparkleColor={isHole ? '#F0ABFC' : '#FEF08A'}
      subtitle={subtitle}
      subColor={isHole ? '#E9D5FF' : '#D1FAE5'}
    />
  );
}