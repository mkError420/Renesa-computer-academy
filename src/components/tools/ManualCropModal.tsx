import { useEffect, useRef, useState } from 'react';

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ManualCropModalProps {
  img: HTMLImageElement;
  rotation: number;
  initialCrop: CropRect;
  title: string;
  onApply: (crop: CropRect) => void;
  onCancel: () => void;
}

type DragMode = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const MIN_SIZE = 0.05;
const ID_CARD_RATIO = 85.6 / 54;

export function ManualCropModal({
  img,
  rotation,
  initialCrop,
  title,
  onApply,
  onCancel,
}: ManualCropModalProps) {
  const [crop, setCrop] = useState<CropRect>(initialCrop);
  const [lockIdRatio, setLockIdRatio] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    startCrop: CropRect;
  } | null>(null);

  const rotated = rotation % 180 !== 0;
  const imgW = rotated ? img.height : img.width;
  const imgH = rotated ? img.width : img.height;

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxW = 760;
    const maxH = 440;
    const scale = Math.min(maxW / imgW, maxH / imgH, 1);
    canvas.width = Math.max(1, Math.round(imgW * scale));
    canvas.height = Math.max(1, Math.round(imgH * scale));

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }, [img, rotation, imgW, imgH]);

  function clamp(val: number, min: number, max: number) {
    return Math.min(Math.max(val, min), max);
  }

  function applyIdRatioPreset() {
    setLockIdRatio(true);
    const targetNormRatio = ID_CARD_RATIO / (imgW / imgH);
    let w = 0.85;
    let h = w / targetNormRatio;
    if (h > 0.85) {
      h = 0.85;
      w = h * targetNormRatio;
    }
    w = clamp(w, MIN_SIZE, 1);
    h = clamp(h, MIN_SIZE, 1);
    setCrop({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      w,
      h,
    });
  }

  function startDrag(mode: DragMode, e: React.PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    };
  }

  function onPointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    const container = containerRef.current;
    if (!drag || !container) return;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (e.clientX - drag.startX) / rect.width;
    const dy = (e.clientY - drag.startY) / rect.height;
    const s = drag.startCrop;

    if (drag.mode === 'move') {
      setCrop({
        x: clamp(s.x + dx, 0, 1 - s.w),
        y: clamp(s.y + dy, 0, 1 - s.h),
        w: s.w,
        h: s.h,
      });
      return;
    }

    let left = s.x;
    let top = s.y;
    let right = s.x + s.w;
    let bottom = s.y + s.h;

    if (drag.mode.includes('w')) {
      left = clamp(s.x + dx, 0, right - MIN_SIZE);
    }
    if (drag.mode.includes('e')) {
      right = clamp(s.x + s.w + dx, left + MIN_SIZE, 1);
    }
    if (drag.mode.includes('n')) {
      top = clamp(s.y + dy, 0, bottom - MIN_SIZE);
    }
    if (drag.mode.includes('s')) {
      bottom = clamp(s.y + s.h + dy, top + MIN_SIZE, 1);
    }

    let w = right - left;
    let h = bottom - top;

    if (lockIdRatio) {
      const targetNormRatio = ID_CARD_RATIO / (imgW / imgH);
      if (drag.mode === 'n' || drag.mode === 's') {
        w = h * targetNormRatio;
        if (left + w > 1) {
          w = 1 - left;
          h = w / targetNormRatio;
        }
      } else {
        h = w / targetNormRatio;
        if (top + h > 1) {
          h = 1 - top;
          w = h * targetNormRatio;
        }
      }
      if (drag.mode.includes('w')) {
        left = Math.max(0, right - w);
      }
      if (drag.mode.includes('n')) {
        top = Math.max(0, bottom - h);
      }
    }

    setCrop({
      x: clamp(left, 0, 1 - MIN_SIZE),
      y: clamp(top, 0, 1 - MIN_SIZE),
      w: clamp(w, MIN_SIZE, 1 - left),
      h: clamp(h, MIN_SIZE, 1 - top),
    });
  }

  function endDrag() {
    dragRef.current = null;
  }

  const cropPxW = Math.round(crop.w * imgW);
  const cropPxH = Math.round(crop.h * imgH);

  const handles: { mode: DragMode; style: React.CSSProperties; cursor: string }[] = [
    { mode: 'nw', style: { left: -6, top: -6 }, cursor: 'nwse-resize' },
    { mode: 'n', style: { left: '50%', top: -6, transform: 'translateX(-50%)' }, cursor: 'ns-resize' },
    { mode: 'ne', style: { right: -6, top: -6 }, cursor: 'nesw-resize' },
    { mode: 'e', style: { right: -6, top: '50%', transform: 'translateY(-50%)' }, cursor: 'ew-resize' },
    { mode: 'se', style: { right: -6, bottom: -6 }, cursor: 'nwse-resize' },
    { mode: 's', style: { left: '50%', bottom: -6, transform: 'translateX(-50%)' }, cursor: 'ns-resize' },
    { mode: 'sw', style: { left: -6, bottom: -6 }, cursor: 'nesw-resize' },
    { mode: 'w', style: { left: -6, top: '50%', transform: 'translateY(-50%)' }, cursor: 'ew-resize' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-white border border-[#C5BFB3] w-full max-w-4xl shadow-xl flex flex-col max-h-[92vh]">
        <div className="px-4 py-3 border-b border-[#DDD9D0] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#1A1A19]">{title}</h3>
            <p className="text-xs text-[#57534E]">
              কোণা বা পাশ টেনে ম্যানুয়ালি ক্রপ করুন ({cropPxW} × {cropPxH} px)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLockIdRatio(false)}
              className={`px-2.5 py-1 text-xs border cursor-pointer ${
                !lockIdRatio
                  ? 'bg-[#1B365D] text-white border-[#1B365D]'
                  : 'bg-white text-[#1A1A19] border-[#C5BFB3]'
              }`}
            >
              Free Crop
            </button>
            <button
              type="button"
              onClick={applyIdRatioPreset}
              className={`px-2.5 py-1 text-xs border cursor-pointer ${
                lockIdRatio
                  ? 'bg-[#1B365D] text-white border-[#1B365D]'
                  : 'bg-white text-[#1A1A19] border-[#C5BFB3]'
              }`}
            >
              ID Card Ratio
            </button>
            <button
              type="button"
              onClick={() => {
                setLockIdRatio(false);
                setCrop({ x: 0, y: 0, w: 1, h: 1 });
              }}
              className="px-2.5 py-1 text-xs border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
            >
              Reset Full
            </button>
          </div>
        </div>

        <div className="p-4 bg-[#262523] flex-1 overflow-auto flex items-center justify-center">
          <div
            ref={containerRef}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="relative inline-block select-none touch-none overflow-hidden"
          >
            <canvas ref={previewCanvasRef} className="block max-w-full h-auto" />

            {/* Crop Selection Box */}
            <div
              onPointerDown={(e) => startDrag('move', e)}
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)',
              }}
              className="absolute border-2 border-white cursor-move"
            >
              {/* Rule of thirds guides */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/35" />
                <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/35" />
                <div className="absolute top-1/3 left-0 right-0 h-px bg-white/35" />
                <div className="absolute top-2/3 left-0 right-0 h-px bg-white/35" />
              </div>

              {/* 8 Resize Handles */}
              {handles.map((h) => (
                <div
                  key={h.mode}
                  onPointerDown={(e) => startDrag(h.mode, e)}
                  style={{ ...h.style, cursor: h.cursor }}
                  className="absolute w-3.5 h-3.5 bg-white border-2 border-[#1B365D] rounded-xs"
                />
              ))}
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-[#DDD9D0] bg-[#FAF9F6] flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onApply(crop)}
            className="px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer"
          >
            Apply Crop
          </button>
        </div>
      </div>
    </div>
  );
}
