import { AnimatePresence, motion } from 'framer-motion';
import { useState, type RefObject } from 'react';
import { charmSrc, getTreeOption, giftSrc, TREE_SLOTS } from '../data/treeSlots';
import { playSfx } from '../lib/sound';
import type { WishDay } from '../types';

interface TreePanelProps {
  days: WishDay[];
  treeId?: string;
  openedDays: number[];
  hungDays: number[];
  newlyHungDay: number | null;
  treeBoxRef: RefObject<HTMLDivElement | null>;
  onSelectHungDay: (day: WishDay) => void;
  onTriggerFlurry: () => void;
  onReplayFinale: () => void;
}

const GIFT_POSITIONS = [
  { left: '12%', bottom: '3%', scale: 1, z: 3 },
  { left: '84%', bottom: '3%', scale: 0.95, z: 3 },
  { left: '22%', bottom: '1.5%', scale: 0.9, z: 4 },
  { left: '74%', bottom: '1.5%', scale: 0.92, z: 4 },
  { left: '34%', bottom: '2%', scale: 0.85, z: 3 },
  { left: '64%', bottom: '2%', scale: 0.88, z: 3 },
  { left: '50%', bottom: '1%', scale: 0.88, z: 5 },
];

function SleepingCatSvg({ awake }: { awake: boolean }) {
  return (
    <svg
      className="pixel-cat-svg pixel-art"
      viewBox="0 0 24 20"
      width="44"
      height="36"
      aria-hidden="true"
    >
      {/* Shadow */}
      <ellipse cx="12" cy="18" rx="9" ry="2" fill="rgba(0,0,0,0.35)" />
      {/* Tail */}
      <rect x="18" y={awake ? 10 : 14} width="4" height="2" fill="#e58c44" />
      <rect x="20" y={awake ? 8 : 13} width="2" height="2" fill="#f7b267" />
      {/* Body */}
      <rect x="6" y="10" width="12" height="7" fill="#f7a048" />
      <rect x="7" y="11" width="10" height="5" fill="#ffb86c" />
      {/* Stripes */}
      <rect x="10" y="10" width="2" height="3" fill="#d97228" />
      <rect x="14" y="10" width="2" height="3" fill="#d97228" />
      {/* Head */}
      <rect x="4" y={awake ? 6 : 8} width="8" height="7" fill="#ffb86c" />
      {/* Ears */}
      <rect x="4" y={awake ? 4 : 6} width="2" height="2" fill="#d97228" />
      <rect x="10" y={awake ? 4 : 6} width="2" height="2" fill="#d97228" />
      {/* Eyes */}
      {awake ? (
        <>
          <rect x="5" y="8" width="2" height="2" fill="#2c1810" />
          <rect x="9" y="8" width="2" height="2" fill="#2c1810" />
          <rect x="5" y="8" width="1" height="1" fill="#ffffff" />
          <rect x="9" y="8" width="1" height="1" fill="#ffffff" />
        </>
      ) : (
        <>
          <rect x="5" y="11" width="2" height="1" fill="#2c1810" />
          <rect x="9" y="11" width="2" height="1" fill="#2c1810" />
        </>
      )}
      {/* Pink nose + scarf */}
      <rect x="7" y={awake ? 10 : 12} width="2" height="1" fill="#ff7997" />
      <rect x="5" y="13" width="7" height="2" fill="#c0392b" />
    </svg>
  );
}

export function TreePanel({
  days,
  treeId,
  openedDays,
  hungDays,
  newlyHungDay,
  treeBoxRef,
  onSelectHungDay,
  onTriggerFlurry,
  onReplayFinale,
}: TreePanelProps) {
  const [catAwake, setCatAwake] = useState(false);
  const [failedPhotos, setFailedPhotos] = useState<Record<number, boolean>>({});

  const hungSet = new Set(hungDays);
  const treeOption = getTreeOption(treeId);
  const giftCount = openedDays.length > 0 ? Math.min(7, Math.floor((openedDays.length + 2) / 3)) : 0;
  const allHung = hungDays.length >= 24;

  const handleCatClick = () => {
    playSfx('chime');
    setCatAwake(true);
    window.setTimeout(() => setCatAwake(false), 2400);
  };

  return (
    <section
      className={`tree-panel wood-panel ${allHung ? 'tree-finale-active' : ''}`}
      aria-label="Cây thông Giáng sinh"
    >
      <div className="tree-header">
        <span className="pixel-title">Cây Thông Kỷ Niệm</span>
        <span className="charm-counter">
          🎄 {hungDays.length}/24 charm
        </span>
      </div>

      <div className="tree-stage" ref={treeBoxRef}>
        <div className="tree-stage-bg">
          <img
            src={treeOption.src}
            alt={`Cây thông Giáng sinh: ${treeOption.label}`}
            className="tree-sprite pixel-art"
            draggable={false}
          />

          {/* Piling gifts around the base of the tree */}
          {Array.from({ length: giftCount }, (_, idx) => {
            const pos = GIFT_POSITIONS[idx];
            return (
              <motion.img
                key={`gift-${idx + 1}`}
                src={giftSrc(idx + 1)}
                alt=""
                aria-hidden="true"
                className="tree-pile-gift pixel-art"
                style={{
                  left: pos.left,
                  bottom: pos.bottom,
                  zIndex: pos.z,
                }}
                initial={{ scale: 0.3, y: -12, opacity: 0 }}
                animate={{ scale: pos.scale, y: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                draggable={false}
              />
            );
          })}
        </div>

        {TREE_SLOTS.map((slot) => {
          const dayData = days.find((d) => d.day === slot.day);
          const isHung = hungSet.has(slot.day);
          const isJustHung = newlyHungDay === slot.day;
          const isTopper = Boolean(slot.isTopper);
          const slotY = isTopper ? treeOption.topperY : slot.y;
          const usePhotoOrnament = Boolean(
            dayData?.imageUrl && dayData?.hangPhotoOnTree && !failedPhotos[slot.day],
          );

          if (!isHung || !dayData) {
            return (
              <span
                key={slot.day}
                className={isTopper ? 'tree-slot-topper' : 'tree-slot-dot'}
                style={{ left: `${slot.x}%`, top: `${slotY}%` }}
                aria-hidden="true"
              >
                {isTopper ? '★' : null}
              </span>
            );
          }

          return (
            <div
              key={slot.day}
              className={`tree-slot-anchor ${isTopper ? 'tree-slot-anchor-topper' : ''}`}
              style={{ left: `${slot.x}%`, top: `${slotY}%` }}
            >
              <motion.button
                type="button"
                className={`tree-charm-btn ${isTopper ? 'tree-charm-topper' : ''} ${
                  isJustHung ? 'just-hung' : ''
                } ${usePhotoOrnament ? 'tree-charm-photo-btn' : ''}`}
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
                {usePhotoOrnament && dayData.imageUrl ? (
                  <span className="tree-polaroid-ornament">
                    <span className="tree-polaroid-hook" aria-hidden="true" />
                    <img
                      src={dayData.imageUrl}
                      alt={`Ảnh ngày ${dayData.day}`}
                      className="tree-polaroid-img"
                      onError={() =>
                        setFailedPhotos((prev) => ({ ...prev, [slot.day]: true }))
                      }
                      draggable={false}
                    />
                  </span>
                ) : (
                  <img
                    src={charmSrc(dayData.charmId)}
                    alt={`Charm ngày ${dayData.day}`}
                    className={`tree-charm-img pixel-art ${
                      isTopper ? 'tree-charm-topper-img' : ''
                    }`}
                    draggable={false}
                  />
                )}
              </motion.button>
            </div>
          );
        })}

        {/* Interactive sleeping pixel cat */}
        <button
          type="button"
          className="cozy-cat-btn"
          onClick={handleCatClick}
          aria-label="Vuốt ve mèo ngủ dưới gốc cây"
          title="Vuốt ve bé mèo 🐱"
        >
          <SleepingCatSvg awake={catAwake} />
          <AnimatePresence>
            {catAwake ? (
              <motion.span
                key="hearts"
                className="cat-floating-bubble"
                initial={{ opacity: 0, y: 4, scale: 0.7 }}
                animate={{ opacity: 1, y: -14, scale: 1 }}
                exit={{ opacity: 0, y: -22 }}
              >
                💖
              </motion.span>
            ) : (
              <span className="cat-zzz" aria-hidden="true">
                z
              </span>
            )}
          </AnimatePresence>
        </button>

        {/* Interactive snowglobe / hot cocoa flurry button */}
        <button
          type="button"
          className="cozy-snowglobe-btn"
          onClick={() => {
            playSfx('hang-sparkle');
            onTriggerFlurry();
          }}
          aria-label="Lắc quả cầu tuyết để tuyết rơi nhiều hơn"
          title="Lắc quả cầu tuyết 🔮❄️"
        >
          🔮
        </button>
      </div>

      {allHung && (
        <div className="finale-banner">
          <span>✨ Cây thông đã rực rỡ 24/24 charm! ✨</span>
          <button
            type="button"
            className="pixel-btn pixel-btn-small pixel-btn-accent"
            onClick={onReplayFinale}
          >
            🎆 Xem lại pháo hoa
          </button>
        </div>
      )}

      <p className="tree-hint">
        Bấm vào từng charm trên cây để đọc lại lời chúc bất cứ lúc nào ✨
      </p>
    </section>
  );
}
