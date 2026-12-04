import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarGrid } from './components/CalendarGrid';
import { CreatorPage } from './components/CreatorPage';
import { SnowfallCanvas } from './components/SnowfallCanvas';
import { TreePanel } from './components/TreePanel';
import { WinterBackdrop } from './components/WinterBackdrop';
import { WishModal } from './components/WishModal';
import { DEMO_CALENDAR } from './data/demoCalendar';
import { charmSrc, getTreeOption, TREE_SLOTS } from './data/treeSlots';
import { fetchAndDecryptCalendar, readUrlParams, type UrlParams } from './lib/decryptWish';
import { decodeSharedCalendar, hashPayload } from './lib/shareCalendar';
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

function loadProgress(storageKey: string): StoredProgress {
  try {
    const raw = localStorage.getItem(`advent2026:${storageKey}`);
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

function saveProgress(storageKey: string, progress: StoredProgress): void {
  try {
    localStorage.setItem(`advent2026:${storageKey}`, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function App() {
  const [urlParams, setUrlParams] = useState<UrlParams>(() => readUrlParams());
  const { publicId, key, creatorPayload, preview } = urlParams;

  const [calendar, setCalendar] = useState<CalendarData | null>(null);
  const [progressKey, setProgressKey] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'welcome' | 'error'>('loading');
  const [creatorOpen, setCreatorOpen] = useState<boolean>(false);
  const [demoPreview, setDemoPreview] = useState<boolean>(false);

  const [openedDays, setOpenedDays] = useState<number[]>([]);
  const [hungDays, setHungDays] = useState<number[]>([]);
  const [activeDay, setActiveDay] = useState<WishDay | null>(null);
  const [shakingDay, setShakingDay] = useState<number | null>(null);
  const [newlyHungDay, setNewlyHungDay] = useState<number | null>(null);
  const [flyingCharm, setFlyingCharm] = useState<FlyingCharm | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(() => getSoundMuted());
  const [snowEnabled, setSnowEnabled] = useState<boolean>(true);
  const [flurryActive, setFlurryActive] = useState<boolean>(false);

  const treeBoxRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const flurryTimerRef = useRef<number | null>(null);

  const triggerFlurry = useCallback(() => {
    setSnowEnabled(true);
    setFlurryActive(true);
    if (flurryTimerRef.current) window.clearTimeout(flurryTimerRef.current);
    flurryTimerRef.current = window.setTimeout(() => setFlurryActive(false), 3000);
  }, []);

  const triggerFinaleConfetti = useCallback(() => {
    playSfx('hang-sparkle');
    triggerFlurry();
    confetti({
      particleCount: 110,
      spread: 95,
      origin: { y: 0.42 },
      colors: ['#ffd700', '#ffe58f', '#fff6cc', '#f6c453', '#ffffff'],
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 65,
        spread: 115,
        origin: { y: 0.35 },
        colors: ['#ffd700', '#ffe58f', '#e74c3c', '#2ecc71', '#ffffff'],
      });
    }, 220);
  }, [triggerFlurry]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const onUrlChange = () => {
      setUrlParams(readUrlParams());
      setCreatorOpen(false);
    };
    window.addEventListener('hashchange', onUrlChange);
    window.addEventListener('popstate', onUrlChange);
    return () => {
      window.removeEventListener('hashchange', onUrlChange);
      window.removeEventListener('popstate', onUrlChange);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setDemoPreview(false);

    if (creatorPayload) {
      setStatus('loading');
      decodeSharedCalendar(creatorPayload)
        .then((data) => {
          if (cancelled) return;
          const pKey = `c:${hashPayload(creatorPayload)}`;
          setCalendar(data);
          setProgressKey(pKey);
          const saved = loadProgress(pKey);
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
    }

    if (publicId && key) {
      setStatus('loading');
      fetchAndDecryptCalendar(publicId, key)
        .then((data) => {
          if (cancelled) return;
          setCalendar(data);
          setProgressKey(publicId);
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
    }

    if (!publicId && !key) {
      setCalendar(null);
      setProgressKey(null);
      setStatus('welcome');
      return;
    }

    setStatus('error');
    return undefined;
  }, [publicId, key, creatorPayload]);

  useEffect(() => {
    if (status === 'ready' && progressKey) {
      saveProgress(progressKey, { openedDays, hungDays });
    }
  }, [status, progressKey, openedDays, hungDays]);

  const effectivePreview = preview || demoPreview;

  const isDayUnlocked = useCallback(
    (day: number): boolean => {
      if (effectivePreview) return true;
      const now = new Date();
      const target = new Date(2026, 11, day, 0, 0, 0, 0); // Dec = month 11
      return now >= target;
    },
    [effectivePreview],
  );

  const handleOpenBuiltInDemo = () => {
    playSfx('click');
    setCreatorOpen(false);
    setDemoPreview(true);
    setCalendar(DEMO_CALENDAR);
    setProgressKey('demo-local');
    const saved = loadProgress('demo-local');
    setOpenedDays(saved.openedDays);
    setHungDays(saved.hungDays);
    setStatus('ready');
  };

  const handleOpenGeneratedUrl = (url: string) => {
    window.history.pushState(null, '', url);
    setUrlParams(readUrlParams());
    setCreatorOpen(false);
  };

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

  const finishHang = useCallback(
    (dayNum: number) => {
      setHungDays((prev) => {
        const next = prev.includes(dayNum) ? prev : [...prev, dayNum];
        if (next.length >= 24) {
          triggerFinaleConfetti();
        }
        return next;
      });
      setNewlyHungDay(dayNum);
      playSfx('hang-sparkle');

      if (dayNum === 24) {
        triggerFinaleConfetti();
      } else {
        confetti({
          particleCount: 45,
          spread: 65,
          origin: { y: 0.55 },
          colors: ['#f6c453', '#ffe58f', '#e74c3c', '#2ecc71', '#ffffff'],
        });
      }

      window.setTimeout(() => setNewlyHungDay(null), 1300);
    },
    [triggerFinaleConfetti],
  );

  const handleHangCharm = (dayItem: WishDay, originRect: DOMRect | null) => {
    setActiveDay(null);

    const slot = TREE_SLOTS.find((s) => s.day === dayItem.day);
    const treeOption = getTreeOption(calendar?.treeId);
    const treeRect = treeBoxRef.current?.getBoundingClientRect();

    if (originRect && treeRect && slot) {
      const targetY = slot.isTopper ? treeOption.topperY : slot.y;
      const startX = originRect.left + originRect.width / 2;
      const startY = originRect.top + originRect.height / 2;
      const endX = treeRect.left + (slot.x / 100) * treeRect.width;
      const endY = treeRect.top + (targetY / 100) * treeRect.height;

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

  const handleToggleHangPhoto = (dayNum: number, hangPhoto: boolean) => {
    setCalendar((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.day === dayNum ? { ...d, hangPhotoOnTree: hangPhoto } : d,
        ),
      };
    });
    setActiveDay((prev) => (prev && prev.day === dayNum ? { ...prev, hangPhotoOnTree: hangPhoto } : prev));
  };

  const christmasCountdownText = (() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const xmas = new Date(2026, 11, 25);
    const diffDays = Math.ceil((xmas.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'Giáng Sinh vui vẻ! ✨';
    return `Còn ${diffDays} ngày đến Giáng Sinh 🎄`;
  })();

  if (creatorOpen) {
    return (
      <>
        <WinterBackdrop />
        <SnowfallCanvas enabled={snowEnabled} flurryActive={flurryActive} />
        <div className="app-shell">
          <CreatorPage
            onBack={() => setCreatorOpen(false)}
            onOpenGeneratedUrl={handleOpenGeneratedUrl}
            showToast={showToast}
          />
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
      </>
    );
  }

  if (status === 'loading') {
    return (
      <>
        <WinterBackdrop />
        <SnowfallCanvas enabled={snowEnabled} flurryActive={flurryActive} />
        <div className="app-shell center-screen">
          <div className="wood-panel status-card">
            <p className="pixel-title">Đang mở hộp quà Giáng sinh...</p>
            <p className="status-sub">✨ Chờ xíu nha ✨</p>
          </div>
        </div>
      </>
    );
  }

  if (status === 'welcome') {
    return (
      <>
        <WinterBackdrop />
        <SnowfallCanvas enabled={snowEnabled} flurryActive={flurryActive} />
        <div className="app-shell center-screen">
          <div className="wood-panel status-card welcome-card">
            <div className="status-emoji">🎄✨🎁</div>
            <h1 className="pixel-title">Lịch Giáng Sinh 24 Ngày</h1>
            <p className="status-sub">
              Tạo một chiếc lịch Giáng sinh dễ thương với 24 lời chúc, ảnh kỷ niệm và charm treo cây
              thông để gửi tặng bạn bè — hoàn toàn miễn phí, không cần đăng nhập!
            </p>
            <div className="welcome-actions">
              <button
                type="button"
                className="pixel-btn pixel-btn-primary"
                onClick={() => {
                  playSfx('click');
                  setCreatorOpen(true);
                }}
              >
                ✨ Tự tạo lịch của bạn
              </button>
              <button
                type="button"
                className="pixel-btn pixel-btn-done"
                onClick={handleOpenBuiltInDemo}
              >
                🎄 Xem thử lịch mẫu
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (status === 'error' || !calendar) {
    return (
      <>
        <WinterBackdrop />
        <SnowfallCanvas enabled={snowEnabled} flurryActive={flurryActive} />
        <div className="app-shell center-screen">
          <div className="wood-panel status-card">
            <div className="status-emoji">🎄🔒</div>
            <h1 className="pixel-title">Link quà tặng không hợp lệ</h1>
            <p className="status-sub">
              Ôi, link này bị thiếu hoặc sai khóa mở quà rồi. Hãy nhắn{' '}
              <strong>người gửi</strong> gửi lại link đầy đủ cho cậu nhé!
            </p>
            <div className="welcome-actions">
              <button
                type="button"
                className="pixel-btn pixel-btn-primary"
                onClick={() => setCreatorOpen(true)}
              >
                ✨ Tự tạo lịch mới
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <WinterBackdrop />
      <SnowfallCanvas enabled={snowEnabled} flurryActive={flurryActive} />
      <div className="app-shell">

      <div className="festive-garland" aria-hidden="true">
        <div className="garland-pine-bar" />
        <div className="garland-lights-row">
          {Array.from({ length: 16 }, (_, idx) => (
            <span
              key={idx}
              className={`fairy-bulb bulb-${idx % 4}`}
              style={{ animationDelay: `${(idx * 0.2).toFixed(2)}s` }}
            />
          ))}
        </div>
      </div>

      <header className="top-bar">
        <div className="brand-block">
          <h1 className="main-title">
            🎄 Lịch Giáng Sinh Của {calendar.name}
          </h1>
          <div className="header-badges-row">
            <span className="countdown-badge">{christmasCountdownText}</span>
            <span className="progress-badge">{hungDays.length} / 24 charm đã treo lên cây</span>
            {effectivePreview && (
              <span className="preview-badge">Chế độ xem thử (mở cả 24 ngày)</span>
            )}
          </div>
        </div>

        <div className="controls-row">
          <button
            type="button"
            className="pixel-btn pixel-btn-small pixel-btn-accent"
            onClick={() => {
              playSfx('click');
              setCreatorOpen(true);
            }}
          >
            ✨ Tự tạo lịch
          </button>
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
          treeId={calendar.treeId}
          openedDays={openedDays}
          hungDays={hungDays}
          newlyHungDay={newlyHungDay}
          treeBoxRef={treeBoxRef}
          onSelectHungDay={(day) => {
            playSfx('chime');
            setActiveDay(day);
          }}
          onTriggerFlurry={triggerFlurry}
          onReplayFinale={triggerFinaleConfetti}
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
        recipientName={calendar.name}
        senderName={calendar.senderName}
        isHung={activeDay ? hungDays.includes(activeDay.day) : false}
        onClose={() => {
          playSfx('click');
          setActiveDay(null);
        }}
        onHangCharm={handleHangCharm}
        onToggleHangPhoto={handleToggleHangPhoto}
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
              scale: flyingCharm.day === 24 ? [1.5, 2.1, 1.45] : [1.5, 1.8, 1],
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
    </>
  );
}

export default App;
