import { useEffect, useRef, useState } from 'react';
import {
  downloadBlob,
  downloadDataUrl,
  imagesToA4PdfBytes,
  loadImageFromFile,
  printHtmlContent,
} from '../toolHelpers.ts';
import { CropRect, ManualCropModal } from '../ManualCropModal.tsx';

interface IdAndDocScannerEngineProps {
  slug: string;
}

type FilterMode = 'original' | 'magic' | 'bw' | 'contrast';

const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

function isCropped(crop: CropRect): boolean {
  return crop.x > 0.001 || crop.y > 0.001 || crop.w < 0.999 || crop.h < 0.999;
}

function rotateCrop90(c: CropRect): CropRect {
  return {
    x: Math.max(0, Math.min(1, 1 - c.y - c.h)),
    y: c.x,
    w: c.h,
    h: c.w,
  };
}

function applyPixelFilters(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  brightness: number,
  contrast: number,
  filterMode: FilterMode
) {
  const bBoost = filterMode === 'bw' ? 8 : filterMode === 'magic' ? 10 : 0;
  const cBoost =
    filterMode === 'bw' ? 35 : filterMode === 'magic' ? 20 : filterMode === 'contrast' ? 25 : 0;

  const bMul = Math.max(0, (brightness + bBoost) / 100);
  const cMul = Math.max(0, (contrast + cBoost) / 100);
  const sMul = filterMode === 'bw' ? 0 : filterMode === 'magic' ? 1.18 : 1;

  if (bMul === 1 && cMul === 1 && sMul === 1) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (sMul !== 1) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * sMul;
      g = lum + (g - lum) * sMul;
      b = lum + (b - lum) * sMul;
    }

    r *= bMul;
    g *= bMul;
    b *= bMul;

    r = (r - 128) * cMul + 128;
    g = (g - 128) * cMul + 128;
    b = (b - 128) * cMul + 128;

    d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  ctx.putImageData(imgData, 0, 0);
}

export function IdAndDocScannerEngine({ slug }: IdAndDocScannerEngineProps) {
  const isSingleSide = slug === 'passport-pdf' || slug === 'a4-doc-scan';
  const isJoiner = slug === 'nid-joiner';

  const [frontImg, setFrontImg] = useState<HTMLImageElement | null>(null);
  const [backImg, setBackImg] = useState<HTMLImageElement | null>(null);
  const [frontRotate, setFrontRotate] = useState(0);
  const [backRotate, setBackRotate] = useState(0);
  const [frontCrop, setFrontCrop] = useState<CropRect>(FULL_CROP);
  const [backCrop, setBackCrop] = useState<CropRect>(FULL_CROP);
  const [cropTarget, setCropTarget] = useState<'front' | 'back' | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [filterMode, setFilterMode] = useState<FilterMode>(slug === 'a4-doc-scan' ? 'magic' : 'original');
  const [layout, setLayout] = useState<'vertical' | 'horizontal'>('vertical');
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  async function handleFile(side: 'front' | 'back', file: File | undefined) {
    if (!file) return;
    const img = await loadImageFromFile(file);
    if (side === 'front') {
      setFrontImg(img);
      setFrontRotate(0);
      setFrontCrop(FULL_CROP);
    } else {
      setBackImg(img);
      setBackRotate(0);
      setBackCrop(FULL_CROP);
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // A4 @ 150 DPI = 1240 x 1754 px
    const W = layout === 'horizontal' && !isSingleSide ? 1754 : 1240;
    const H = layout === 'horizontal' && !isSingleSide ? 1240 : 1754;
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const drawCard = (
      img: HTMLImageElement,
      rotDeg: number,
      crop: CropRect,
      boxX: number,
      boxY: number,
      boxW: number,
      boxH: number
    ) => {
      const rotated = rotDeg % 180 !== 0;
      const rotW = rotated ? img.height : img.width;
      const rotH = rotated ? img.width : img.height;

      // 1. Render rotated full image to offscreen canvas so crop coordinates align with display
      const rotCanvas = document.createElement('canvas');
      rotCanvas.width = rotW;
      rotCanvas.height = rotH;
      const rotCtx = rotCanvas.getContext('2d');
      if (!rotCtx) return;

      rotCtx.save();
      rotCtx.translate(rotW / 2, rotH / 2);
      rotCtx.rotate((rotDeg * Math.PI) / 180);
      rotCtx.drawImage(img, -img.width / 2, -img.height / 2);
      rotCtx.restore();

      // 2. Compute cropped source rectangle
      const sx = Math.max(0, Math.round(crop.x * rotW));
      const sy = Math.max(0, Math.round(crop.y * rotH));
      const sw = Math.max(1, Math.min(rotW - sx, Math.round(crop.w * rotW)));
      const sh = Math.max(1, Math.min(rotH - sy, Math.round(crop.h * rotH)));

      // 3. Scale cropped region to target box and apply pixel-level brightness/contrast/filter
      const scale = Math.min(boxW / sw, boxH / sh);
      const drawW = Math.max(1, Math.round(sw * scale));
      const drawH = Math.max(1, Math.round(sh * scale));

      const cardCanvas = document.createElement('canvas');
      cardCanvas.width = drawW;
      cardCanvas.height = drawH;
      const cardCtx = cardCanvas.getContext('2d');
      if (!cardCtx) return;

      cardCtx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, drawW, drawH);
      applyPixelFilters(cardCtx, drawW, drawH, brightness, contrast, filterMode);

      const destX = Math.round(boxX + (boxW - drawW) / 2);
      const destY = Math.round(boxY + (boxH - drawH) / 2);
      ctx.drawImage(cardCanvas, destX, destY);

      if (slug === 'id-card-pdf' || isJoiner) {
        ctx.save();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(boxX + 4, boxY + 4, boxW - 8, boxH - 8);
        ctx.restore();
      }
    };

    const pad = 70;
    if (isSingleSide) {
      if (frontImg) {
        drawCard(frontImg, frontRotate, frontCrop, pad, pad, W - pad * 2, H - pad * 2);
      }
    } else if (layout === 'vertical') {
      const cardW = isJoiner ? 760 : 680;
      const cardH = isJoiner ? 480 : 440;
      const x = (W - cardW) / 2;
      if (frontImg) drawCard(frontImg, frontRotate, frontCrop, x, 140, cardW, cardH);
      if (backImg) drawCard(backImg, backRotate, backCrop, x, 720, cardW, cardH);
    } else {
      const cardW = 740;
      const cardH = 470;
      const y = (H - cardH) / 2;
      if (frontImg) drawCard(frontImg, frontRotate, frontCrop, 90, y, cardW, cardH);
      if (backImg) drawCard(backImg, backRotate, backCrop, W - cardW - 90, y, cardW, cardH);
    }
  }, [
    frontImg,
    backImg,
    frontRotate,
    backRotate,
    frontCrop,
    backCrop,
    brightness,
    contrast,
    filterMode,
    layout,
    isSingleSide,
    isJoiner,
    slug,
  ]);

  async function handleExportPdf() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      const bytes = await imagesToA4PdfBytes([dataUrl], {
        orientation: layout === 'horizontal' && !isSingleSide ? 'landscape' : 'portrait',
        marginPt: 0,
      });
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${slug}-a4.pdf`);
    } finally {
      setExporting(false);
    }
  }

  function handleExportPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    downloadDataUrl(canvas.toDataURL('image/png'), `${slug}.png`);
  }

  function handlePrint() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    printHtmlContent(
      'Print Document',
      `<div style="text-align:center;"><img src="${dataUrl}" style="max-width:100%;height:auto;" /></div>`,
      '@media print { body { padding: 0; } }'
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 space-y-4">
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
            {isSingleSide ? 'ডকুমেন্ট / পাসপোর্ট ছবি আপলোড' : 'কার্ডের উভয় পাশ আপলোড করুন'}
          </p>

          <div>
            <label className="block text-xs font-medium text-[#1A1A19] mb-1">
              {isSingleSide ? 'ছবি নির্বাচন করুন' : 'সামনের অংশ (Front Side)'}
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleFile('front', e.target.files?.[0])}
              className="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:border file:border-[#C5BFB3] file:bg-white file:text-xs file:font-medium hover:file:bg-[#F1EFEA]"
            />
            {frontImg && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setFrontRotate((r) => (r + 90) % 360);
                    setFrontCrop((c) => rotateCrop90(c));
                  }}
                  className="text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
                >
                  Rotate 90° ({frontRotate}°)
                </button>
                <button
                  type="button"
                  onClick={() => setCropTarget('front')}
                  className={`text-xs px-2.5 py-1 border cursor-pointer ${
                    isCropped(frontCrop)
                      ? 'border-[#1B365D] bg-[#1B365D] text-white'
                      : 'border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] text-[#1A1A19]'
                  }`}
                >
                  {isCropped(frontCrop) ? 'Edit Crop' : 'Manual Crop'}
                </button>
                {isCropped(frontCrop) && (
                  <button
                    type="button"
                    onClick={() => setFrontCrop(FULL_CROP)}
                    className="text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] text-[#57534E] cursor-pointer"
                  >
                    Reset Crop
                  </button>
                )}
              </div>
            )}
          </div>

          {!isSingleSide && (
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">
                পেছনের অংশ (Back Side)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleFile('back', e.target.files?.[0])}
                className="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:border file:border-[#C5BFB3] file:bg-white file:text-xs file:font-medium hover:file:bg-[#F1EFEA]"
              />
              {backImg && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setBackRotate((r) => (r + 90) % 360);
                      setBackCrop((c) => rotateCrop90(c));
                    }}
                    className="text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
                  >
                    Rotate 90° ({backRotate}°)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCropTarget('back')}
                    className={`text-xs px-2.5 py-1 border cursor-pointer ${
                      isCropped(backCrop)
                        ? 'border-[#1B365D] bg-[#1B365D] text-white'
                        : 'border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] text-[#1A1A19]'
                    }`}
                  >
                    {isCropped(backCrop) ? 'Edit Crop' : 'Manual Crop'}
                  </button>
                  {isCropped(backCrop) && (
                    <button
                      type="button"
                      onClick={() => setBackCrop(FULL_CROP)}
                      className="text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] text-[#57534E] cursor-pointer"
                    >
                      Reset Crop
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
            ফিল্টার ও লেআউট সেটিংস
          </p>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['original', 'Original'],
                ['magic', 'Magic Scan'],
                ['bw', 'B&W Document'],
                ['contrast', 'High Contrast'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterMode(key)}
                className={`px-3 py-2 text-xs font-medium border cursor-pointer ${
                  filterMode === key
                    ? 'bg-[#1B365D] text-white border-[#1B365D]'
                    : 'bg-white text-[#1A1A19] border-[#C5BFB3]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {!isSingleSide && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLayout('vertical')}
                className={`flex-1 py-2 text-xs font-medium border cursor-pointer ${
                  layout === 'vertical'
                    ? 'bg-[#1B365D] text-white border-[#1B365D]'
                    : 'bg-white text-[#1A1A19] border-[#C5BFB3]'
                }`}
              >
                উপর-নিচে (Portrait)
              </button>
              <button
                type="button"
                onClick={() => setLayout('horizontal')}
                className={`flex-1 py-2 text-xs font-medium border cursor-pointer ${
                  layout === 'horizontal'
                    ? 'bg-[#1B365D] text-white border-[#1B365D]'
                    : 'bg-white text-[#1A1A19] border-[#C5BFB3]'
                }`}
              >
                পাশাপাশি (Landscape)
              </button>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between text-xs text-[#57534E] mb-1">
              <span>Brightness</span>
              <div className="flex items-center gap-2">
                <span>{brightness}%</span>
                {(brightness !== 100 || contrast !== 100) && (
                  <button
                    type="button"
                    onClick={() => {
                      setBrightness(100);
                      setContrast(100);
                    }}
                    className="text-[11px] underline text-[#1B365D] cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            <input
              type="range"
              min={20}
              max={200}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="flex justify-between text-xs text-[#57534E]">
              <span>Contrast</span>
              <span>{contrast}%</span>
            </label>
            <input
              type="range"
              min={20}
              max={200}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!frontImg && !backImg}
            onClick={() => void handleExportPdf()}
            className="flex-1 min-h-[42px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-50 cursor-pointer"
          >
            {exporting ? 'তৈরি হচ্ছে...' : 'Download A4 PDF'}
          </button>
          <button
            type="button"
            disabled={!frontImg && !backImg}
            onClick={handleExportPng}
            className="min-h-[42px] px-4 py-2 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F1EFEA] disabled:opacity-50 cursor-pointer"
          >
            Download PNG
          </button>
          <button
            type="button"
            disabled={!frontImg && !backImg}
            onClick={handlePrint}
            className="min-h-[42px] px-4 py-2 text-xs font-medium border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] disabled:opacity-50 cursor-pointer"
          >
            Print
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 border border-[#DDD9D0] bg-[#ECE8DF] p-4 flex flex-col items-center justify-center min-h-[380px]">
        {!frontImg && !backImg ? (
          <p className="text-sm text-[#57534E] text-center">
            বাম পাশ থেকে ছবি আপলোড করলে এখানে A4 প্রিন্ট প্রিভিউ দেখা যাবে।
          </p>
        ) : (
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-[520px] bg-white shadow-sm border border-[#DDD9D0]"
          />
        )}
      </div>

      {cropTarget === 'front' && frontImg && (
        <ManualCropModal
          img={frontImg}
          rotation={frontRotate}
          initialCrop={frontCrop}
          title={isSingleSide ? 'Manual Crop Document' : 'Manual Crop — Front Side'}
          onApply={(next) => {
            setFrontCrop(next);
            setCropTarget(null);
          }}
          onCancel={() => setCropTarget(null)}
        />
      )}

      {cropTarget === 'back' && backImg && (
        <ManualCropModal
          img={backImg}
          rotation={backRotate}
          initialCrop={backCrop}
          title="Manual Crop — Back Side"
          onApply={(next) => {
            setBackCrop(next);
            setCropTarget(null);
          }}
          onCancel={() => setCropTarget(null)}
        />
      )}
    </div>
  );
}
