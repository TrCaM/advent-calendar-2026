import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarGrid } from './components/CalendarGrid';
import { SnowfallCanvas } from './components/SnowfallCanvas';
import { TreePanel } from './components/TreePanel';
import { WishModal } from './components/WishModal';
import { charmSrc, TREE_SLOTS } from './data/treeSlots';
import { fetchAndDecryptCalendar, readUrlParams } from './lib/decryptWish';
import { getSoundMuted, playSfx, setSoundMuted } from './lib/sound';
import type { CalendarData, StoredProgress, WishDay } from './types';

interface FlyingCharm {
  day: number;
  charmId: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

function loadProgress(publicId: string): StoredProgress {
  try {
    const raw = localStorage.getItem(`advent2026:${publicId}`);
    if (!raw) return { openedDays: [], hungDays: [] };
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    return {
      openedDays: Array.isArray(parsed.openedDays) ? parsed.openedDays : [],
      hungDays: Array.isArray(parsed.hungDays) ? parsed.hungDays : [],
    };
  } catch {
    return { openedDays: [], hungDays: [] };
  }
}

function saveProgress(publicId: string, progress: StoredProgress): void {
  try {
    localStorage.setItem(`advent2026:${publicId}`, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function App() {
  const { publicId, key, preview } = useMemo(() => readUrlParams(), []);

  const [calendar, setCalendar] = useState<CalendarData | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [openedDays, setOpenedDays] = useState<number[]>([]);
  const [hungDays, setHungDays] = useState<number[]>([]);
  const [activeDay, setActiveDay] = useState<WishDay | null>(null);
  const [shakingDay, setShakingDay] = useState<number | null>(null);
  const [newlyHungDay, setNewlyHungDay] = useState<number | null>(null);
  const [flyingCharm, setFlyingCharm] = useState<FlyingCharm | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(() => getSoundMuted());
  const [snowEnabled, setSnowEnabled] = useState<boolean>(true);

  const treeBoxRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    if (!publicId || !key) {
      setStatus('error');
      return;
    }

    let cancelled = false;
    fetchAndDecryptCalendar(publicId, key)
      .then((data) => {
        if (cancelled) return;
        setCalendar(data);
        const saved = loadProgress(publicId);
        setOpenedDays(saved.openedDays);
        setHungDays(saved.hungDays);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [publicId, key]);

  useEffect(() => {
    if (status === 'ready' && publicId) {
      saveProgress(publicId, { openedDays, hungDays });
    }
  }, [status, publicId, openedDays, hungDays]);

  const isDayUnlocked = useCallback(
    (day: number): boolean => {
      if (preview) return true;
      const now = new Date();
      const target = new Date(2026, 11, day, 0, 0, 0, 0); // Dec = month 11
      return now >= target;
    },
    [preview],
  );

  const handleToggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) playSfx('click');
  };

  const handleToggleSnow = () => {
    playSfx('click');
    setSnowEnabled((prev) => !prev);
  };

  const handleDayClick = (item: WishDay) => {
    if (!isDayUnlocked(item.day)) {
      playSfx('locked');
      setShakingDay(item.day);
      window.setTimeout(() => setShakingDay(null), 400);
      showToast(`Chờ đến ngày ${item.day} tháng 12 nhé! 🎄`);
      return;
    }

    playSfx('door-open');
    window.setTimeout(() => playSfx('chime'), 160);
    setOpenedDays((prev) => (prev.includes(item.day) ? prev : [...prev, item.day]));
    setActiveDay(item);
  };

  const finishHang = useCallback((dayNum: number) => {
    setHungDays((prev) => (prev.includes(dayNum) ? prev : [...prev, dayNum]));
    setNewlyHungDay(dayNum);
    playSfx('hang-sparkle');
    confetti({
      particleCount: 45,
      spread: 65,
      origin: { y: 0.55 },
      colors: ['#f6c453', '#ffe58f', '#e74c3c', '#2ecc71', '#ffffff'],
    });
    window.setTimeout(() => setNewlyHungDay(null), 1200);
  }, []);

  const handleHangCharm = (dayItem: WishDay, originRect: DOMRect | null) => {
    setActiveDay(null);

    const slot = TREE_SLOTS.find((s) => s.day === dayItem.day);
    const treeRect = treeBoxRef.current?.getBoundingClientRect();

    if (originRect && treeRect && slot) {
      const startX = originRect.left + originRect.width / 2;
      const startY = originRect.top + originRect.height / 2;
      const endX = treeRect.left + (slot.x / 100) * treeRect.width;
      const endY = treeRect.top + (slot.y / 100) * treeRect.height;

      setFlyingCharm({
        day: dayItem.day,
        charmId: dayItem.charmId,
        startX,
        startY,
        endX,
        endY,
      });

      window.setTimeout(() => {
        setFlyingCharm(null);
        finishHang(dayItem.day);
      }, 650);
    } else {
      finishHang(dayItem.day);
    }
  };

  if (status === 'loading') {
    return (
      <div className="app-shell center-screen">
        <SnowfallCanvas enabled={snowEnabled} />
        <div className="wood-panel status-card">
          <p className="pixel-title">Đang mở hộp quà Giáng sinh...</p>
          <p className="status-sub">✨ Chờ xíu nha ✨</p>
        </div>
      </div>
    );
  }

  if (status === 'error' || !calendar) {
    return (
      <div className="app-shell center-screen">
        <SnowfallCanvas enabled={snowEnabled} />
        <div className="wood-panel status-card">
          <div className="status-emoji">🎄🔒</div>
          <h1 className="pixel-title">Link quà tặng không hợp lệ</h1>
          <p className="status-sub">
            Ôi, link này bị thiếu hoặc sai khóa mở quà rồi. Hãy nhắn { ' ' }
            <strong>Tiu</strong> gửi lại link đầy đủ cho cậu nhé!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <SnowfallCanvas enabled={snowEnabled} />

      <header className="top-bar">
        <div className="brand-block">
          <h1 className="main-title">
            🎄 Lịch Giáng Sinh Của {calendar.name}
          </h1>
          {preview && (
            <span className="preview-badge">Chế độ xem thử (mở cả 24 ngày)</span>
          )}
        </div>

        <div className="controls-row">
          <button
            type="button"
            className="pixel-btn pixel-btn-small"
            onClick={handleToggleSound}
            aria-pressed={!muted}
          >
            {muted ? '🔇 Tắt tiếng' : '🔊 Âm thanh'}
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn-small"
            onClick={handleToggleSnow}
            aria-pressed={snowEnabled}
          >
            {snowEnabled ? '❄️ Tuyết rơi' : '🌙 Tắt tuyết'}
          </button>
        </div>
      </header>

      <div className="greeting-banner wood-panel">
        <p>{calendar.greeting}</p>
      </div>

      <main className="main-layout">
        <TreePanel
          days={calendar.days}
          hungDays={hungDays}
          newlyHungDay={newlyHungDay}
          treeBoxRef={treeBoxRef}
          onSelectHungDay={(day) => {
            playSfx('chime');
            setActiveDay(day);
          }}
        />

        <CalendarGrid
          days={calendar.days}
          openedDays={openedDays}
          hungDays={hungDays}
          shakingDay={shakingDay}
          isDayUnlocked={isDayUnlocked}
          onDayClick={handleDayClick}
        />
      </main>

      <WishModal
        day={activeDay}
        senderName={calendar.senderName}
        isHung={activeDay ? hungDays.includes(activeDay.day) : false}
        onClose={() => {
          playSfx('click');
          setActiveDay(null);
        }}
        onHangCharm={handleHangCharm}
      />

      <AnimatePresence>
        {flyingCharm && (
          <motion.img
            key={`fly-${flyingCharm.day}`}
            src={charmSrc(flyingCharm.charmId)}
            alt=""
            className="flying-charm pixel-art"
            initial={{
              x: flyingCharm.startX - 24,
              y: flyingCharm.startY - 24,
              scale: 1.5,
              opacity: 1,
            }}
            animate={{
              x: [
                flyingCharm.startX - 24,
                (flyingCharm.startX + flyingCharm.endX) / 2 - 24,
                flyingCharm.endX - 20,
              ],
              y: [
                flyingCharm.startY - 24,
                Math.min(flyingCharm.startY, flyingCharm.endY) - 90,
                flyingCharm.endY - 20,
              ],
              scale: [1.5, 1.8, 1],
              rotate: [0, 18, -8, 0],
            }}
            transition={{ duration: 0.65, ease: 'easeInOut' }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast-pill"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
