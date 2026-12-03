import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { charmSrc } from '../data/treeSlots';
import { playSfx } from '../lib/sound';
import type { WishDay } from '../types';

interface WishModalProps {
  day: WishDay | null;
  recipientName: string;
  senderName: string;
  isHung: boolean;
  onClose: () => void;
  onHangCharm: (day: WishDay, originRect: DOMRect | null) => void;
  onToggleHangPhoto?: (dayNum: number, hangPhoto: boolean) => void;
}

function WaxSealSvg() {
  return (
    <svg
      className="postcard-wax-svg pixel-art"
      viewBox="0 0 32 32"
      width="56"
      height="56"
      aria-hidden="true"
    >
      {/* Outer scalloped pixel wax seal */}
      <rect x="8" y="2" width="16" height="28" fill="#8e1f1b" />
      <rect x="2" y="8" width="28" height="16" fill="#8e1f1b" />
      <rect x="5" y="5" width="22" height="22" fill="#b83227" />
      <rect x="7" y="4" width="18" height="2" fill="#d94a3d" />
      <rect x="4" y="7" width="2" height="18" fill="#d94a3d" />
      {/* Inner gold ring */}
      <rect x="8" y="8" width="16" height="16" fill="#f6c453" />
      <rect x="10" y="10" width="12" height="12" fill="#b83227" />
      {/* Pixel star center */}
      <rect x="15" y="11" width="2" height="10" fill="#ffe58f" />
      <rect x="11" y="15" width="10" height="2" fill="#ffe58f" />
      <rect x="13" y="13" width="6" height="6" fill="#f6c453" />
      <rect x="15" y="15" width="2" height="2" fill="#fffaf0" />
    </svg>
  );
}

function HolidayStampSvg() {
  return (
    <svg
      className="postcard-stamp-svg pixel-art"
      viewBox="0 0 24 28"
      width="42"
      height="48"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="24" height="28" fill="#2e6b4e" />
      <rect x="2" y="2" width="20" height="24" fill="#1f4e37" />
      {/* Pixel Christmas tree inside stamp */}
      <rect x="11" y="5" width="2" height="2" fill="#f6c453" />
      <rect x="9" y="8" width="6" height="3" fill="#46a06c" />
      <rect x="7" y="11" width="10" height="4" fill="#3a8a5b" />
      <rect x="5" y="15" width="14" height="4" fill="#2e6b4e" />
      <rect x="10" y="19" width="4" height="4" fill="#7d4b27" />
      {/* Ornaments */}
      <rect x="10" y="12" width="2" height="2" fill="#e74c3c" />
      <rect x="14" y="16" width="2" height="2" fill="#f6c453" />
      <rect x="8" y="16" width="2" height="2" fill="#fffaf0" />
    </svg>
  );
}

export function WishModal({
  day,
  recipientName,
  senderName,
  isHung,
  onClose,
  onHangCharm,
  onToggleHangPhoto,
}: WishModalProps) {
  const charmRef = useRef<HTMLImageElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const [imgFailed, setImgFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [unfolded, setUnfolded] = useState(false);
  const [unfoldDone, setUnfoldDone] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 679px)').matches : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 679px)');
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setImgFailed(false);
    setLightboxOpen(false);

    if (!day) {
      setUnfolded(false);
      setUnfoldDone(false);
      return undefined;
    }

    if (prefersReducedMotion) {
      setUnfolded(true);
      setUnfoldDone(true);
      playSfx('paper-unfold');
      return undefined;
    }

    setUnfolded(false);
    setUnfoldDone(false);

    const openTimer = window.setTimeout(() => {
      setUnfolded(true);
      playSfx('paper-unfold');
    }, 200);

    return () => window.clearTimeout(openTimer);
  }, [day?.day, day?.imageUrl, prefersReducedMotion]);

  useEffect(() => {
    if (!unfolded || prefersReducedMotion) return undefined;
    const doneTimer = window.setTimeout(() => {
      setUnfoldDone(true);
    }, 620);
    return () => window.clearTimeout(doneTimer);
  }, [unfolded, prefersReducedMotion]);

  useEffect(() => {
    if (!day) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [day, lightboxOpen, onClose]);

  const handleTapCover = () => {
    if (!unfolded) {
      setUnfolded(true);
      playSfx('paper-unfold');
    }
  };

  const showPhoto = Boolean(day?.imageUrl && !imgFailed);

  const renderCoverContent = (currentDay: WishDay) => (
    <div className="postcard-airmail-frame postcard-cover-inner">
      <div className="postcard-cover-top">
        <div className="postcard-postmark" aria-hidden="true">
          <span className="postcard-postmark-top">NOEL 2026</span>
          <span className="postcard-postmark-dot">•</span>
          <span className="postcard-postmark-day">NGÀY {currentDay.day}</span>
        </div>
        <div className="postcard-stamp-box">
          <HolidayStampSvg />
        </div>
      </div>

      <div className="postcard-cover-lines">
        <span className="postcard-to-label">Bưu thiếp Giáng Sinh</span>
        <div className="postcard-ruled-line">
          <span className="postcard-ruled-text">Gửi: {recipientName}</span>
        </div>
        <div className="postcard-ruled-line">
          <span className="postcard-ruled-sub">Từ: {senderName} 🎄</span>
        </div>
      </div>

      <div className="postcard-cover-footer">
        <WaxSealSvg />
        <span className="postcard-tap-hint">Đang mở thiệp...</span>
      </div>
    </div>
  );

  const renderLeftPanelContent = (currentDay: WishDay) => (
    <div className="postcard-panel-inner postcard-left-inner">
      <div className="postcard-left-header">
        <div className="postcard-day-pill">Ngày {currentDay.day} tháng 12</div>
        <div className="postcard-stamp-box postcard-stamp-mini">
          <HolidayStampSvg />
        </div>
      </div>

      <div className="postcard-charm-stage">
        <motion.img
          ref={charmRef}
          src={charmSrc(currentDay.charmId)}
          alt={`Charm ngày ${currentDay.day}`}
          className="modal-charm-img pixel-art"
          animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
          draggable={false}
        />
      </div>

      {showPhoto && currentDay.imageUrl && (
        <>
          <figure className="modal-photo-frame postcard-polaroid">
            <button
              type="button"
              className="modal-photo-btn"
              onClick={() => setLightboxOpen(true)}
              aria-label="Phóng to ảnh kỷ niệm"
            >
              <img
                src={currentDay.imageUrl}
                alt={currentDay.imageCaption || `Ảnh kỷ niệm ngày ${currentDay.day}`}
                className="modal-photo-img"
                onError={() => setImgFailed(true)}
              />
            </button>
            {currentDay.imageCaption && (
              <figcaption className="modal-photo-caption">{currentDay.imageCaption}</figcaption>
            )}
          </figure>
          {onToggleHangPhoto && (
            <label className="postcard-hang-photo-toggle">
              <input
                type="checkbox"
                checked={Boolean(currentDay.hangPhotoOnTree)}
                onChange={(e) => onToggleHangPhoto(currentDay.day, e.target.checked)}
              />
              <span>Treo ảnh này lên cây thay cho charm 📸</span>
            </label>
          )}
        </>
      )}
    </div>
  );

  const renderRightPanelContent = (currentDay: WishDay) => (
    <div className="postcard-panel-inner postcard-right-inner">
      <button
        type="button"
        className="modal-close-btn postcard-close-btn"
        onClick={onClose}
        aria-label="Đóng cửa sổ"
      >
        ✕
      </button>

      <div className="postcard-postmark postcard-postmark-mini" aria-hidden="true">
        <span>NOEL 2026</span>
        <span>NGÀY {currentDay.day}</span>
      </div>

      <h2 id="wish-modal-title" className="modal-title postcard-title">
        {currentDay.title}
      </h2>

      <div className="modal-wish-box postcard-wish-box">
        <p className="modal-wish-text">{currentDay.wish}</p>
        {currentDay.audioUrl && (
          <div className="postcard-voice-box">
            <span className="postcard-voice-label">🎙️ Nghe lời chúc giọng nói</span>
            <audio
              controls
              preload="metadata"
              src={currentDay.audioUrl}
              className="postcard-voice-audio"
            />
          </div>
        )}
        <p className="modal-sender">— {senderName} 💌</p>
      </div>

      <div className="modal-actions postcard-actions">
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
            disabled={!unfoldDone}
            onClick={() => {
              const rect = charmRef.current?.getBoundingClientRect() ?? null;
              onHangCharm(currentDay, rect);
            }}
          >
            Treo lên cây! 🎄
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <AnimatePresence>
        {day && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            <div
              className="postcard-stage"
              role="dialog"
              aria-modal="true"
              aria-labelledby="wish-modal-title"
              onClick={(e) => e.stopPropagation()}
            >
              {prefersReducedMotion ? (
                <motion.div
                  className="postcard-reduced-shell postcard-paper"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="postcard-airmail-frame postcard-reduced-grid">
                    <div className="postcard-panel postcard-panel-left">
                      {renderLeftPanelContent(day)}
                    </div>
                    <div className="postcard-crease" aria-hidden="true" />
                    <div className="postcard-panel postcard-panel-right">
                      {renderRightPanelContent(day)}
                    </div>
                  </div>
                </motion.div>
              ) : isMobile ? (
                <motion.div
                  className="postcard-mobile-wrap"
                  initial={{ scale: 0.86, rotate: -2, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                >
                  {/* Top-hinged front cover flap that flips upward */}
                  <motion.div
                    className="postcard-mobile-flap postcard-paper"
                    style={{ transformOrigin: 'top center' }}
                    initial={{ rotateX: 0, opacity: 1 }}
                    animate={
                      unfolded
                        ? { rotateX: 180, opacity: 0 }
                        : { rotateX: 0, opacity: 1 }
                    }
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    onClick={handleTapCover}
                    aria-hidden={unfolded}
                  >
                    {renderCoverContent(day)}
                  </motion.div>

                  {/* Scrollable single-column inner postcard */}
                  <motion.div
                    className="postcard-mobile-body postcard-paper"
                    initial={{ opacity: 0, scaleY: 0.85 }}
                    animate={
                      unfolded
                        ? { opacity: 1, scaleY: 1 }
                        : { opacity: 0, scaleY: 0.85 }
                    }
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="postcard-airmail-frame postcard-mobile-inner">
                      {renderLeftPanelContent(day)}
                      <div className="postcard-crease-horizontal" aria-hidden="true" />
                      {renderRightPanelContent(day)}
                    </div>
                  </motion.div>
                </motion.div>
              ) : (
                <motion.div
                  className="postcard-desktop-entry"
                  initial={{ scale: 0.86, rotate: -2.5, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                >
                  <motion.div
                    className="postcard-spread"
                    initial={{ x: '-25%' }}
                    animate={{ x: unfolded ? '0%' : '-25%' }}
                    transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Right base panel (always under the cover initially, revealed as cover opens) */}
                    <div className="postcard-right-base postcard-paper">
                      <div className="postcard-airmail-right">
                        {renderRightPanelContent(day)}
                      </div>
                    </div>

                    {/* Left-hinged 3D flap: front = cover, back = left inner panel */}
                    <motion.div
                      className="postcard-hinge-flap"
                      style={{ transformOrigin: 'left center' }}
                      initial={{ rotateY: 0 }}
                      animate={{ rotateY: unfolded ? -180 : 0 }}
                      transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                      onClick={handleTapCover}
                    >
                      <div className="postcard-face postcard-face-front postcard-paper">
                        {renderCoverContent(day)}
                      </div>
                      <div className="postcard-face postcard-face-back postcard-paper">
                        <div className="postcard-airmail-left">
                          {renderLeftPanelContent(day)}
                        </div>
                        <div className="postcard-crease-right-edge" aria-hidden="true" />
                      </div>
                    </motion.div>
                  </motion.div>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {lightboxOpen && day?.imageUrl && !imgFailed && (
          <motion.div
            className="lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Xem ảnh lớn"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
          >
            <motion.div
              className="lightbox-card wood-panel"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setLightboxOpen(false)}
                aria-label="Đóng ảnh"
              >
                ✕
              </button>
              <img
                src={day.imageUrl}
                alt={day.imageCaption || `Ảnh kỷ niệm ngày ${day.day}`}
                className="lightbox-img"
              />
              {day.imageCaption && (
                <p className="lightbox-caption">{day.imageCaption}</p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
