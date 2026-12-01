import { motion } from 'framer-motion';
import { charmSrc } from '../data/treeSlots';
import type { WishDay } from '../types';

interface CalendarGridProps {
  days: WishDay[];
  openedDays: number[];
  hungDays: number[];
  shakingDay: number | null;
  isDayUnlocked: (day: number) => boolean;
  onDayClick: (day: WishDay) => void;
}

export function CalendarGrid({
  days,
  openedDays,
  hungDays,
  shakingDay,
  isDayUnlocked,
  onDayClick,
}: CalendarGridProps) {
  const openedSet = new Set(openedDays);
  const hungSet = new Set(hungDays);

  return (
    <section className="calendar-panel wood-panel" aria-label="Lịch Advent 24 ngày">
      <div className="calendar-header">
        <span className="pixel-title">24 Ô Quà Tháng 12</span>
        <span className="calendar-sub">Mỗi ngày mở 1 ô nhé!</span>
      </div>

      <div className="calendar-grid">
        {days.map((item) => {
          const unlocked = isDayUnlocked(item.day);
          const isOpened = openedSet.has(item.day);
          const isHung = hungSet.has(item.day);
          const isShaking = shakingDay === item.day;

          return (
            <motion.button
              key={item.day}
              type="button"
              onClick={() => onDayClick(item)}
              className={[
                'door-card',
                unlocked ? 'door-unlocked' : 'door-locked',
                isOpened ? 'door-opened' : '',
                isHung ? 'door-hung' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              animate={
                isShaking
                  ? { x: [0, -6, 6, -5, 5, 0], rotate: [0, -3, 3, -2, 2, 0] }
                  : { x: 0, rotate: 0 }
              }
              transition={{ duration: 0.35 }}
              whileHover={unlocked ? { y: -3, scale: 1.03 } : { scale: 1.01 }}
              whileTap={{ scale: 0.96 }}
              aria-label={
                unlocked
                  ? `Mở ô ngày ${item.day} tháng 12`
                  : `Ô ngày ${item.day} tháng 12 đang khóa`
              }
            >
              <span className="door-number">{item.day}</span>
              <span className="door-status">
                {isOpened ? (
                  <img
                    src={charmSrc(item.charmId)}
                    alt=""
                    className="door-charm-preview pixel-art"
                    draggable={false}
                  />
                ) : unlocked ? (
                  <span className="door-gift-badge" aria-hidden="true">
                    🎁
                  </span>
                ) : (
                  <span className="door-lock-badge" aria-hidden="true">
                    🔒
                  </span>
                )}
              </span>
              {isHung && (
                <span className="door-hung-tag" title="Đã treo lên cây">
                  🎄
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
