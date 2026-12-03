import { useEffect, useRef, useState } from 'react';
import { DEMO_CALENDAR } from '../data/demoCalendar';
import { charmSrc, TOTAL_CHARMS, TREE_OPTIONS } from '../data/treeSlots';
import { buildShareUrl, encodeSharedCalendar, validateCalendarData } from '../lib/shareCalendar';
import type { CalendarData, WishDay } from '../types';

const DRAFT_STORAGE_KEY = 'advent2026:creator-draft';
const MAX_RECOMMENDED_URL_LEN = 12000;
const MAX_RECORD_SECONDS = 15;

function createBlankCalendar(): CalendarData {
  return {
    name: '',
    senderName: '',
    greeting:
      'Mỗi ngày tháng 12 là một món quà nhỏ gửi riêng cho cậu. Mở từng ô, đọc lời chúc và treo charm lên cây thông cùng tớ nha!',
    treeId: 'classic-green',
    days: Array.from({ length: 24 }, (_, idx) => ({
      day: idx + 1,
      title: `Ngày ${idx + 1}`,
      wish: '',
      charmId: idx + 1,
    })),
  };
}

function loadDraft(): CalendarData {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return createBlankCalendar();
    return validateCalendarData(JSON.parse(raw));
  } catch {
    return createBlankCalendar();
  }
}

async function resizeImageToDataUrl(file: File, maxDim = 450, quality = 0.65): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_UNSUPPORTED');
    ctx.drawImage(img, 0, 0, width, height);

    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface CreatorPageProps {
  onBack: () => void;
  onOpenGeneratedUrl: (url: string) => void;
  showToast: (msg: string) => void;
}

export function CreatorPage({ onBack, onOpenGeneratedUrl, showToast }: CreatorPageProps) {
  const [draft, setDraft] = useState<CalendarData>(() => loadDraft());
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [sharePreviewMode, setSharePreviewMode] = useState<boolean>(false);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [generating, setGenerating] = useState<boolean>(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordSecondsLeft, setRecordSecondsLeft] = useState<number>(MAX_RECORD_SECONDS);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);

  const supportsMediaRecorder =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft]);

  const stopRecordingCleanup = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setRecordSecondsLeft(MAX_RECORD_SECONDS);
  };

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      stopRecordingCleanup();
    };
  }, []);

  const activeDayObj = draft.days.find((d) => d.day === selectedDay) ?? draft.days[0];

  const updateDay = (dayNum: number, patch: Partial<WishDay>) => {
    setDraft((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.day === dayNum ? { ...d, ...patch } : d)),
    }));
  };

  const handleFillSample = () => {
    setDraft({
      name: DEMO_CALENDAR.name,
      senderName: DEMO_CALENDAR.senderName,
      greeting: DEMO_CALENDAR.greeting,
      treeId: DEMO_CALENDAR.treeId ?? 'classic-green',
      days: DEMO_CALENDAR.days.map((d) => ({ ...d })),
    });
    setShareUrl('');
    showToast('Đã điền mẫu thử 24 ngày! Bạn có thể sửa lại theo ý mình ✨');
  };

  const handleReset = () => {
    setDraft(createBlankCalendar());
    setSelectedDay(1);
    setShareUrl('');
    showToast('Đã tạo bản nháp mới 🎄');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      updateDay(selectedDay, { imageUrl: dataUrl });
      showToast(`Đã thêm ảnh cho ngày ${selectedDay} 📸`);
    } catch {
      showToast('Không đọc được ảnh này, thử chọn ảnh khác nhé!');
    }
  };

  const handleStartRecording = async () => {
    if (!supportsMediaRecorder || isRecording) return;
    const targetDay = selectedDay;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType, audioBitsPerSecond: 12000 } : { audioBitsPerSecond: 12000 },
      );
      mediaRecorderRef.current = recorder;
      recordChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(recordChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            updateDay(targetDay, { audioUrl: reader.result });
            showToast(`Đã lưu ghi âm cho ngày ${targetDay} 🎙️`);
          }
        };
        reader.readAsDataURL(blob);
        stopRecordingCleanup();
      };

      recorder.start();
      setIsRecording(true);
      setRecordSecondsLeft(MAX_RECORD_SECONDS);

      let remaining = MAX_RECORD_SECONDS;
      recordTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        setRecordSecondsLeft(remaining);
        if (remaining <= 0 && recorder.state !== 'inactive') {
          recorder.stop();
        }
      }, 1000);
    } catch {
      stopRecordingCleanup();
      showToast('Không truy cập được micro. Bạn có thể tải file âm thanh hoặc dán link nhé!');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 80 * 1024) {
      showToast('⚠️ File âm thanh > 80 KB sẽ làm link chia sẻ rất dài (nên dùng Xuất JSON).');
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        updateDay(selectedDay, { audioUrl: reader.result });
        showToast(`Đã thêm ghi âm cho ngày ${selectedDay} 🎙️`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `advent-calendar-${(draft.name || 'custom').toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải file JSON về máy 💾');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = validateCalendarData(JSON.parse(text));
      setDraft(parsed);
      setShareUrl('');
      showToast('Đã nhập file JSON thành công! ✨');
    } catch {
      showToast('File JSON không đúng định dạng lịch 24 ngày.');
    }
  };

  const handleGenerateLink = async () => {
    if (!draft.name.trim() || !draft.senderName.trim()) {
      showToast('Hãy nhập tên người nhận và tên bạn trước nhé!');
      return;
    }
    setGenerating(true);
    try {
      const normalized: CalendarData = {
        name: draft.name.trim(),
        senderName: draft.senderName.trim(),
        greeting: draft.greeting.trim() || DEMO_CALENDAR.greeting,
        treeId: draft.treeId ?? 'classic-green',
        days: draft.days.map((d) => ({
          day: d.day,
          title: d.title.trim() || `Ngày ${d.day}`,
          wish: d.wish.trim() || `Chúc ${draft.name.trim()} một ngày ${d.day} tháng 12 thật nhiều niềm vui!`,
          charmId: d.charmId,
          ...(d.imageUrl?.trim() ? { imageUrl: d.imageUrl.trim() } : {}),
          ...(d.imageCaption?.trim() ? { imageCaption: d.imageCaption.trim() } : {}),
          ...(d.imageUrl?.trim() && d.hangPhotoOnTree ? { hangPhotoOnTree: true } : {}),
          ...(d.audioUrl?.trim() ? { audioUrl: d.audioUrl.trim() } : {}),
        })),
      };
      const payload = await encodeSharedCalendar(normalized);
      const url = buildShareUrl(payload, sharePreviewMode);
      setShareUrl(url);
      showToast('Đã tạo link chia sẻ thành công! 🎁');
    } catch {
      showToast('Có lỗi khi tạo link, thử lại nhé!');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Đã copy link vào bộ nhớ tạm! 📋');
    } catch {
      showToast('Hãy chọn và copy link thủ công nhé.');
    }
  };

  const isUrlLong = shareUrl.length > MAX_RECOMMENDED_URL_LEN;

  return (
    <div className="creator-shell">
      <div className="creator-topbar wood-panel">
        <div>
          <h2 className="pixel-title creator-heading">✨ Tự Tạo Lịch Giáng Sinh</h2>
          <p className="creator-sub">
            Mọi dữ liệu nằm gọn trong link chia sẻ — không cần tài khoản, không lưu lên máy chủ.
          </p>
        </div>
        <div className="creator-top-actions">
          <button type="button" className="pixel-btn pixel-btn-small" onClick={handleFillSample}>
            🪄 Điền mẫu thử 24 ngày
          </button>
          <button type="button" className="pixel-btn pixel-btn-small" onClick={handleReset}>
            🗑️ Làm mới
          </button>
          <button type="button" className="pixel-btn pixel-btn-small" onClick={onBack}>
            ← Quay lại
          </button>
        </div>
      </div>

      <div className="creator-grid">
        <section className="wood-panel creator-card">
          <h3 className="pixel-title creator-section-title">1. Thông tin chung</h3>
          <div className="creator-fields-row">
            <label className="creator-label">
              Tên người nhận *
              <input
                type="text"
                className="creator-input"
                placeholder="Ví dụ: Linh, Minh Anh..."
                value={draft.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
              />
            </label>
            <label className="creator-label">
              Tên bạn (người gửi) *
              <input
                type="text"
                className="creator-input"
                placeholder="Ví dụ: Tiu, Thảo..."
                value={draft.senderName}
                onChange={(e) => setDraft((prev) => ({ ...prev, senderName: e.target.value }))}
              />
            </label>
          </div>
          <label className="creator-label">
            Lời chào đầu trang
            <textarea
              className="creator-textarea"
              rows={2}
              value={draft.greeting}
              onChange={(e) => setDraft((prev) => ({ ...prev, greeting: e.target.value }))}
            />
          </label>

          <div className="creator-label">
            <span>Chọn cây thông Giáng sinh 🎄</span>
            <div className="tree-picker-grid">
              {TREE_OPTIONS.map((tree) => {
                const selected = (draft.treeId ?? 'classic-green') === tree.id;
                return (
                  <button
                    key={tree.id}
                    type="button"
                    className={`tree-picker-btn ${selected ? 'selected' : ''}`}
                    onClick={() => setDraft((prev) => ({ ...prev, treeId: tree.id }))}
                    aria-pressed={selected}
                  >
                    <img
                      src={tree.src}
                      alt={tree.label}
                      className="tree-picker-img pixel-art"
                      draggable={false}
                    />
                    <span className="tree-picker-label">{tree.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="creator-json-row">
            <button type="button" className="pixel-btn pixel-btn-small" onClick={handleExportJson}>
              ⬇️ Xuất JSON
            </button>
            <button
              type="button"
              className="pixel-btn pixel-btn-small"
              onClick={() => importInputRef.current?.click()}
            >
              ⬆️ Nhập JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={handleImportJson}
            />
          </div>
        </section>

        <section className="wood-panel creator-card">
          <h3 className="pixel-title creator-section-title">2. Soạn lời chúc & ảnh từng ngày</h3>

          <div className="creator-day-tabs" role="tablist" aria-label="Chọn ngày 1 đến 24">
            {draft.days.map((d) => {
              const hasWish = Boolean(d.wish.trim());
              const hasPhoto = Boolean(d.imageUrl?.trim());
              const hasAudio = Boolean(d.audioUrl?.trim());
              return (
                <button
                  key={d.day}
                  type="button"
                  role="tab"
                  aria-selected={selectedDay === d.day}
                  className={`creator-day-tab ${selectedDay === d.day ? 'active' : ''} ${
                    hasWish ? 'filled' : ''
                  }`}
                  onClick={() => setSelectedDay(d.day)}
                >
                  <span>{d.day}</span>
                  {hasPhoto && <span className="creator-tab-dot" title="Có ảnh">📷</span>}
                  {hasAudio && <span className="creator-tab-dot" title="Có giọng nói">🎙️</span>}
                </button>
              );
            })}
          </div>

          <div className="creator-day-editor">
            <div className="creator-day-banner">
              <span className="modal-day-pill">
                Ngày {selectedDay} tháng 12 {selectedDay === 24 ? '🌟 (Đỉnh cây thông)' : ''}
              </span>
            </div>

            <label className="creator-label">
              Tiêu đề ngày {selectedDay}
              <input
                type="text"
                className="creator-input"
                value={activeDayObj.title}
                onChange={(e) => updateDay(selectedDay, { title: e.target.value })}
              />
            </label>

            <label className="creator-label">
              Lời chúc
              <textarea
                className="creator-textarea"
                rows={3}
                placeholder="Viết lời chúc ấm áp cho ngày này..."
                value={activeDayObj.wish}
                onChange={(e) => updateDay(selectedDay, { wish: e.target.value })}
              />
            </label>

            <div className="creator-label">
              <span>Chọn charm trang trí (đã chọn #{activeDayObj.charmId} / {TOTAL_CHARMS})</span>
              <div className="charm-picker-grid">
                {Array.from({ length: TOTAL_CHARMS }, (_, idx) => idx + 1).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`charm-picker-btn ${activeDayObj.charmId === id ? 'selected' : ''}`}
                    onClick={() => updateDay(selectedDay, { charmId: id })}
                    title={`Charm #${id}`}
                    aria-label={`Chọn charm ${id}`}
                  >
                    <img src={charmSrc(id)} alt="" className="charm-picker-img pixel-art" />
                  </button>
                ))}
              </div>
            </div>

            <div className="creator-photo-section">
              <div className="creator-photo-header">
                <span>Ảnh kỷ niệm (tuỳ chọn)</span>
                <div className="creator-photo-btns">
                  <button
                    type="button"
                    className="pixel-btn pixel-btn-small"
                    onClick={() => photoInputRef.current?.click()}
                  >
                    📷 Tải ảnh từ máy
                  </button>
                  {activeDayObj.imageUrl && (
                    <button
                      type="button"
                      className="pixel-btn pixel-btn-small"
                      onClick={() => updateDay(selectedDay, { imageUrl: '', imageCaption: '' })}
                    >
                      Xoá ảnh
                    </button>
                  )}
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handlePhotoUpload}
                />
              </div>

              <input
                type="url"
                className="creator-input"
                placeholder="Hoặc dán link ảnh trực tiếp (https://...)"
                value={activeDayObj.imageUrl ?? ''}
                onChange={(e) => updateDay(selectedDay, { imageUrl: e.target.value })}
              />

              {activeDayObj.imageUrl && (
                <>
                  <div className="creator-photo-preview-row">
                    <img
                      src={activeDayObj.imageUrl}
                      alt="Xem trước"
                      className="creator-photo-thumb"
                    />
                    <input
                      type="text"
                      className="creator-input"
                      placeholder="Chú thích ảnh (tuỳ chọn)"
                      value={activeDayObj.imageCaption ?? ''}
                      onChange={(e) => updateDay(selectedDay, { imageCaption: e.target.value })}
                    />
                  </div>
                  <label className="creator-checkbox-row">
                    <input
                      type="checkbox"
                      checked={Boolean(activeDayObj.hangPhotoOnTree)}
                      onChange={(e) =>
                        updateDay(selectedDay, { hangPhotoOnTree: e.target.checked })
                      }
                    />
                    <span>Treo ảnh này lên cây thay cho charm 📸</span>
                  </label>
                </>
              )}
            </div>

            <div className="creator-photo-section creator-voice-section">
              <div className="creator-photo-header">
                <span>Lời chúc bằng giọng nói 🎙️ (tuỳ chọn)</span>
                <div className="creator-photo-btns">
                  {supportsMediaRecorder ? (
                    isRecording ? (
                      <button
                        type="button"
                        className="pixel-btn pixel-btn-small pixel-btn-recording"
                        onClick={handleStopRecording}
                      >
                        ⏹️ Dừng ({recordSecondsLeft}s)
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="pixel-btn pixel-btn-small"
                        onClick={handleStartRecording}
                      >
                        🎙️ Ghi âm (tối đa 15s)
                      </button>
                    )
                  ) : (
                    <span className="creator-voice-unsupported">
                      Trình duyệt không hỗ trợ ghi âm trực tiếp
                    </span>
                  )}
                  <button
                    type="button"
                    className="pixel-btn pixel-btn-small"
                    onClick={() => audioInputRef.current?.click()}
                  >
                    🎵 Tải file âm thanh
                  </button>
                  {activeDayObj.audioUrl && (
                    <button
                      type="button"
                      className="pixel-btn pixel-btn-small"
                      onClick={() => updateDay(selectedDay, { audioUrl: '' })}
                    >
                      Xoá ghi âm
                    </button>
                  )}
                </div>
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*,.mp3,.m4a,.ogg,.webm,.wav"
                  className="sr-only"
                  onChange={handleAudioUpload}
                />
              </div>

              <input
                type="url"
                className="creator-input"
                placeholder="Hoặc dán link âm thanh trực tiếp (https://...)"
                value={activeDayObj.audioUrl ?? ''}
                onChange={(e) => updateDay(selectedDay, { audioUrl: e.target.value })}
              />

              {activeDayObj.audioUrl && (
                <div className="creator-voice-preview">
                  <audio controls preload="metadata" src={activeDayObj.audioUrl} />
                </div>
              )}

              <p className="creator-voice-note">
                Ghi âm ngắn gọn vừa đủ cho link <code>#c=...</code>; nếu có nhiều ghi âm/ảnh nặng, hãy dùng{' '}
                <strong>Xuất JSON</strong> hoặc file mã hoá trên GitHub Pages.
              </p>
            </div>
          </div>
        </section>

        <section className="wood-panel creator-card creator-share-card">
          <h3 className="pixel-title creator-section-title">3. Tạo link chia sẻ</h3>

          <label className="creator-checkbox-row">
            <input
              type="checkbox"
              checked={sharePreviewMode}
              onChange={(e) => setSharePreviewMode(e.target.checked)}
            />
            <span>Bật chế độ xem thử (mở sẵn cả 24 ngày để test ngay)</span>
          </label>

          <button
            type="button"
            className="pixel-btn pixel-btn-primary"
            onClick={handleGenerateLink}
            disabled={generating}
          >
            {generating ? 'Đang đóng gói...' : 'Tạo link chia sẻ 🎁'}
          </button>

          {shareUrl && (
            <div className="creator-share-result">
              <div className="creator-url-meta">
                <span>Độ dài link: {shareUrl.length.toLocaleString()} ký tự</span>
              </div>
              {isUrlLong && (
                <p className="creator-url-warning">
                  ⚠️ Link hơi dài (&gt; 12,000 ký tự) do có nhiều ảnh nhúng từ máy. Nếu Zalo/Messenger
                  bị cắt bớt link, bạn hãy dán link ảnh online (https://...) thay cho tải ảnh trực tiếp nhé!
                </p>
              )}
              <textarea className="creator-url-box" readOnly rows={3} value={shareUrl} />
              <div className="creator-share-actions">
                <button type="button" className="pixel-btn pixel-btn-done" onClick={handleCopyLink}>
                  📋 Copy link
                </button>
                <button
                  type="button"
                  className="pixel-btn pixel-btn-small"
                  onClick={() => onOpenGeneratedUrl(shareUrl)}
                >
                  🎄 Mở thử lịch vừa tạo
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
