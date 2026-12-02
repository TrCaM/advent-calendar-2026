import { motion } from 'framer-motion';
import type { RefObject } from 'react';
import { charmSrc, TREE_SLOTS } from '../data/treeSlots';
import type { WishDay } from '../types';

interface TreePanelProps {
  days: WishDay[];
  hungDays: number[];
  newlyHungDay: number | null;
  treeBoxRef: RefObject<HTMLDivElement | null>;
  onSelectHungDay: (day: WishDay) => void;
}

export function TreePanel({
  days,
  hungDays,
  newlyHungDay,
  treeBoxRef,
  onSelectHungDay,
}: TreePanelProps) {
  const hungSet = new Set(hungDays);

  return (
    <section className="tree-panel wood-panel" aria-label="Cây thông Giáng sinh">
      <div className="tree-header">
        <span className="pixel-title">Cây Thông Kỷ Niệm</span>
        <span className="charm-counter">
          🎄 {hungDays.length}/24 charm
        </span>
      </div>

      <div className="tree-stage" ref={treeBoxRef}>
        <div className="tree-stage-bg">
          <img
            src={`${import.meta.env.BASE_URL}assets/tree/christmas-tree.gif`}
            alt="Cây thông Giáng sinh pixel có đèn lấp lánh"
            className="tree-sprite pixel-art"
            draggable={false}
          />
        </div>

        {TREE_SLOTS.map((slot) => {
          const dayData = days.find((d) => d.day === slot.day);
          const isHung = hungSet.has(slot.day);
          const isJustHung = newlyHungDay === slot.day;
          const isTopper = Boolean(slot.isTopper);

          if (!isHung || !dayData) {
            return (
              <span
                key={slot.day}
                className={isTopper ? 'tree-slot-topper' : 'tree-slot-dot'}
                style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                aria-hidden="true"
              >
                {isTopper ? '★' : null}
              </span>
            );
          }

          return (
            <motion.button
              key={slot.day}
              type="button"
              className={`tree-charm-btn ${isTopper ? 'tree-charm-topper' : ''} ${isJustHung ? 'just-hung' : ''}`}
              style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
              onClick={() => onSelectHungDay(dayData)}
              title={`Ngày ${dayData.day}: ${dayData.title}`}
              aria-label={`Xem lại lời chúc ngày ${dayData.day}`}
              initial={isJustHung ? { scale: 0.2, opacity: 0 } : { scale: 1, opacity: 1 }}
              animate={{
                scale: 1,
                opacity: 1,
                rotate: isTopper ? [-2, 2, -2] : [-3, 3, -3],
              }}
              transition={{
                scale: { type: 'spring', stiffness: 320, damping: 16 },
                rotate: {
                  repeat: Infinity,
                  duration: 3 + (slot.day % 3) * 0.4,
                  ease: 'easeInOut',
                },
              }}
              whileHover={{ scale: isTopper ? 1.18 : 1.22 }}
              whileTap={{ scale: 0.95 }}
            >
              <img
                src={charmSrc(dayData.charmId)}
                alt={`Charm ngày ${dayData.day}`}
                className={`tree-charm-img pixel-art ${isTopper ? 'tree-charm-topper-img' : ''}`}
                draggable={false}
              />
            </motion.button>
          );
        })}
      </div>

      <p className="tree-hint">
        Bấm vào từng charm trên cây để đọc lại lời chúc bất cứ lúc nào ✨
      </p>
    </section>
  );
}
