import { motion, useReducedMotion } from 'framer-motion';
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
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="calendar-panel cottage-panel" aria-label="Ngôi nhà lịch Advent 24 ngày">
      {/* Pitched snowy cottage roof */}
      <div className="cottage-roof-wrap" aria-hidden="true">
        <div className="cottage-chimney">
          <span className="chimney-smoke smoke-1" />
          <span className="chimney-smoke smoke-2" />
        </div>
        <svg
          className="cottage-roof-svg"
          viewBox="0 0 600 115"
          preserveAspectRatio="none"
        >
          {/* Roof timber triangle */}
          <polygon points="10,110 300,12 590,110" fill="#7a3228" stroke="#3c1b12" strokeWidth="6" />
          {/* Shingle lines */}
          <line x1="115" y1="74" x2="485" y2="74" stroke="#5b221a" strokeWidth="3" strokeDasharray="12 8" />
          <line x1="185" y1="50" x2="415" y2="50" stroke="#5b221a" strokeWidth="3" strokeDasharray="12 8" />
          {/* Thick snow drift along eaves */}
          <path
            d="M4,108 L300,8 L596,108 Q560,118 525,105 Q485,118 445,106 Q400,118 355,105 Q300,118 245,105 Q200,118 155,106 Q115,118 75,105 Q40,118 4,108 Z"
            fill="#f7fbff"
            stroke="#c6d9eb"
            strokeWidth="3"
          />
          {/* Attic gable window */}
          <circle cx="300" cy="68" r="21" fill="#ffe08a" stroke="#3c1b12" strokeWidth="4" />
          <line x1="300" y1="47" x2="300" y2="89" stroke="#5a341c" strokeWidth="3" />
          <line x1="279" y1="68" x2="321" y2="68" stroke="#5a341c" strokeWidth="3" />
        </svg>

        {/* Twinkling fairy lights along the roof eave */}
        <div className="cottage-fairy-lights">
          {Array.from({ length: 11 }, (_, idx) => (
            <span
              key={idx}
              className={`fairy-bulb bulb-${idx % 4}`}
              style={{ animationDelay: `${(idx * 0.25).toFixed(2)}s` }}
            />
          ))}
        </div>
      </div>

      {/* Warm cottage facade */}
      <div className="cottage-facade wood-panel">
        <div className="calendar-header cottage-header">
          <span className="pixel-title">Ngôi Nhà Giáng Sinh — 24 Ô Cửa</span>
          <span className="calendar-sub">Mở từng ô cửa mỗi ngày nhé!</span>
        </div>

        <div className="calendar-grid cottage-windows-grid">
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
                  'cottage-window',
                  unlocked ? 'door-unlocked' : 'door-locked',
                  isOpened ? 'door-opened window-punctured' : 'window-sealed',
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
                whileHover={unlocked ? { y: -2, scale: 1.03 } : { scale: 1.01 }}
                whileTap={{ scale: 0.96 }}
                aria-label={
                  isOpened
                    ? `Ô cửa ngày ${item.day} đã mở`
                    : unlocked
                      ? `Mở ô cửa ngày ${item.day} tháng 12`
                      : `Ô cửa ngày ${item.day} tháng 12 đang khóa`
                }
              >
                {isOpened ? (
                  <>
                    {/* Recessed dark warm interior cavity */}
                    <span className="window-cavity" aria-hidden="true">
                      <img
                        src={charmSrc(item.charmId)}
                        alt=""
                        className="door-charm-preview pixel-art"
                        draggable={false}
                      />
                    </span>

                    {/* Hinged paper flap folded back on the left */}
                    <motion.span
                      className="window-folded-flap"
                      aria-hidden="true"
                      initial={prefersReducedMotion ? { rotateY: -125 } : { rotateY: 0 }}
                      animate={{ rotateY: -125 }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                    />

                    <span className="door-number window-num-opened">{item.day}</span>
                  </>
                ) : (
                  <>
                    <span className="door-number">{item.day}</span>
                    <span className="door-status">
                      {unlocked ? (
                        <span className="door-gift-badge" aria-hidden="true">
                          🎁
                        </span>
                      ) : (
                        <span className="door-lock-badge" aria-hidden="true">
                          🔒
                        </span>
                      )}
                    </span>
                  </>
                )}

                {isHung && (
                  <span className="door-hung-tag" title="Đã treo lên cây">
                    🎄
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Cottage wooden front stoop */}
        <div className="cottage-stoop" aria-hidden="true">
          <span className="cottage-wreath">🎀</span>
        </div>
      </div>
    </section>
  );
}
