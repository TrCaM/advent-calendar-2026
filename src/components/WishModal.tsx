import { AnimatePresence, motion } from 'framer-motion';
import { useRef } from 'react';
import { charmSrc } from '../data/treeSlots';
import type { WishDay } from '../types';

interface WishModalProps {
  day: WishDay | null;
  senderName: string;
  isHung: boolean;
  onClose: () => void;
  onHangCharm: (day: WishDay, originRect: DOMRect | null) => void;
}

export function WishModal({
  day,
  senderName,
  isHung,
  onClose,
  onHangCharm,
}: WishModalProps) {
  const charmRef = useRef<HTMLImageElement | null>(null);

  return (
    <AnimatePresence>
      {day && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="wish-modal wood-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wish-modal-title"
            initial={{ scale: 0.85, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              aria-label="Đóng cửa sổ"
            >
              ✕
            </button>

            <div className="modal-day-pill">Ngày {day.day} tháng 12</div>

            <div className="modal-charm-wrap">
              <motion.img
                ref={charmRef}
                src={charmSrc(day.charmId)}
                alt={`Charm ngày ${day.day}`}
                className="modal-charm-img pixel-art"
                animate={{ y: [0, -5, 0] }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                draggable={false}
              />
            </div>

            <h2 id="wish-modal-title" className="modal-title">
              {day.title}
            </h2>

            <div className="modal-wish-box">
              <p className="modal-wish-text">{day.wish}</p>
              <p className="modal-sender">— {senderName} 💌</p>
            </div>

            <div className="modal-actions">
              {isHung ? (
                <button
                  type="button"
                  className="pixel-btn pixel-btn-done"
                  onClick={onClose}
                >
                  Đã treo lên cây ✨
                </button>
              ) : (
                <button
                  type="button"
                  className="pixel-btn pixel-btn-primary"
                  onClick={() => {
                    const rect = charmRef.current?.getBoundingClientRect() ?? null;
                    onHangCharm(day, rect);
                  }}
                >
                  Treo lên cây! 🎄
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
