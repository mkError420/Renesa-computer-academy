import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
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

type FilterMode = 'original' | 'magic' | 'bw' | 'photocopy' | 'contrast';
type LayoutMode = 'side-by-side-portrait' | 'vertical' | 'horizontal';
type CardSizePreset = 'nid' | 'laminated' | 'large' | 'fit';
type BorderStyle = 'solid' | 'dashed' | 'none';

const CARD_PRESETS: Record<CardSizePreset, { label: string; wMm: number; hMm: number }> = {
  nid: { label: 'স্মার্ট NID (85.6×54mm)', wMm: 85.6, hMm: 54 },
  laminated: { label: 'পুরাতন NID (88×56mm)', wMm: 88, hMm: 56 },
  large: { label: 'বড় সাইজ (105×66mm)', wMm: 105, hMm: 66 },
  fit: { label: 'অটো ফিট (Auto Fit)', wMm: 0, hMm: 0 },
};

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
  const bBoost =
    filterMode === 'photocopy'
      ? 18
      : filterMode === 'bw'
        ? 10
        : filterMode === 'magic'
          ? 12
          : 0;
  const cBoost =
    filterMode === 'photocopy'
      ? 55
      : filterMode === 'bw'
        ? 35
        : filterMode === 'magic'
          ? 24
          : filterMode === 'contrast'
            ? 28
            : 0;

  const bMul = Math.max(0, (brightness + bBoost) / 100);
  const cMul = Math.max(0, (contrast + cBoost) / 100);
  const sMul =
    filterMode === 'bw' || filterMode === 'photocopy' ? 0 : filterMode === 'magic' ? 1.16 : 1;

  if (bMul === 1 && cMul === 1 && sMul === 1 && filterMode === 'original') return;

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

    if (filterMode === 'photocopy') {
      // Softly push light gray card backgrounds to clean pure white for photocopy print
      if (r > 188) r = 255;
      else if (r < 72) r = r * 0.55;
      g = r;
      b = r;
    }

    d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  ctx.putImageData(imgData, 0, 0);
}

export function IdAndDocScannerEngine({ slug }: IdAndDocScannerEngineProps) {
  const isSingleSide = slug === 'passport-pdf' || slug === 'a4-doc-scan';
  const isIdCardTool = slug === 'id-card-pdf' || slug === 'nid-joiner';

  const [frontImg, setFrontImg] = useState<HTMLImageElement | null>(null);
  const [backImg, setBackImg] = useState<HTMLImageElement | null>(null);
  const [frontRotate, setFrontRotate] = useState(0);
  const [backRotate, setBackRotate] = useState(0);
  const [frontCrop, setFrontCrop] = useState<CropRect>(FULL_CROP);
  const [backCrop, setBackCrop] = useState<CropRect>(FULL_CROP);
  const [cropTarget, setCropTarget] = useState<'front' | 'back' | null>(null);

  // Filter & enhancement
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [filterMode, setFilterMode] = useState<FilterMode>(
    slug === 'a4-doc-scan' ? 'magic' : isIdCardTool ? 'magic' : 'original'
  );

  // Bangladesh shop-ready layout & size settings
  const [layout, setLayout] = useState<LayoutMode>(
    isIdCardTool ? 'side-by-side-portrait' : 'vertical'
  );
  const [cardPreset, setCardPreset] = useState<CardSizePreset>('nid');
  const [cardScale, setCardScale] = useState(100);
  const [copiesPerPage, setCopiesPerPage] = useState<1 | 2 | 3 | 4>(1);
  const [cardGapMm, setCardGapMm] = useState(8);
  const [topMarginMm, setTopMarginMm] = useState(12);
  const [borderStyle, setBorderStyle] = useState<BorderStyle>('solid');
  const [roundedCorners, setRoundedCorners] = useState(true);
  const [showLabels, setShowLabels] = useState(false);

  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<'front' | 'back' | null>(null);
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadSideFile = useCallback(async (side: 'front' | 'back', file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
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
  }, []);

  // Support Ctrl+V clipboard paste (very common in BD shops using WhatsApp Web)
  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          const target: 'front' | 'back' =
            isSingleSide || !frontImg ? 'front' : !backImg ? 'back' : 'front';
          void loadSideFile(target, file);
          setPasteNotice(
            target === 'front'
              ? 'ক্লিপবোর্ড থেকে সামনের অংশ (Front) লোড হয়েছে।'
              : 'ক্লিপবোর্ড থেকে পেছনের অংশ (Back) লোড হয়েছে।'
          );
          window.setTimeout(() => setPasteNotice(null), 2600);
          break;
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [frontImg, backImg, isSingleSide, loadSideFile]);

  function handleDrop(side: 'front' | 'back', event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragTarget(null);
    const file = event.dataTransfer.files?.[0];
    if (file) void loadSideFile(side, file);
  }

  function swapSides() {
    setFrontImg(backImg);
    setBackImg(frontImg);
    setFrontRotate(backRotate);
    setBackRotate(frontRotate);
    setFrontCrop(backCrop);
    setBackCrop(frontCrop);
  }

  function resetAll() {
    setFrontImg(null);
    setBackImg(null);
    setFrontRotate(0);
    setBackRotate(0);
    setFrontCrop(FULL_CROP);
    setBackCrop(FULL_CROP);
    setBrightness(100);
    setContrast(100);
    setCardScale(100);
    setCopiesPerPage(1);
    setPasteNotice(null);
  }

  // Render A4 @ 200 DPI (1654 x 2339 px) for sharp photocopy-ready NID text
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isLandscape = layout === 'horizontal' && !isSingleSide;
    const pageWMm = isLandscape ? 297 : 210;
    const pageHMm = isLandscape ? 210 : 297;
    const pxPerMm = 1654 / 210; // ~7.876 px/mm (200 DPI)
    const W = Math.round(pageWMm * pxPerMm);
    const H = Math.round(pageHMm * pxPerMm);
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const prepareCardCanvas = (
      img: HTMLImageElement,
      rotDeg: number,
      crop: CropRect,
      maxW: number,
      maxH: number
    ): HTMLCanvasElement | null => {
      const rotated = rotDeg % 180 !== 0;
      const rotW = rotated ? img.height : img.width;
      const rotH = rotated ? img.width : img.height;

      const rotCanvas = document.createElement('canvas');
      rotCanvas.width = rotW;
      rotCanvas.height = rotH;
      const rotCtx = rotCanvas.getContext('2d');
      if (!rotCtx) return null;

      rotCtx.save();
      rotCtx.translate(rotW / 2, rotH / 2);
      rotCtx.rotate((rotDeg * Math.PI) / 180);
      rotCtx.drawImage(img, -img.width / 2, -img.height / 2);
      rotCtx.restore();

      const sx = Math.max(0, Math.round(crop.x * rotW));
      const sy = Math.max(0, Math.round(crop.y * rotH));
      const sw = Math.max(1, Math.min(rotW - sx, Math.round(crop.w * rotW)));
      const sh = Math.max(1, Math.min(rotH - sy, Math.round(crop.h * rotH)));

      const scale = Math.min(maxW / sw, maxH / sh);
      const drawW = Math.max(1, Math.round(sw * scale));
      const drawH = Math.max(1, Math.round(sh * scale));

      const cardCanvas = document.createElement('canvas');
      cardCanvas.width = drawW;
      cardCanvas.height = drawH;
      const cardCtx = cardCanvas.getContext('2d');
      if (!cardCtx) return null;

      cardCtx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, drawW, drawH);
      applyPixelFilters(cardCtx, drawW, drawH, brightness, contrast, filterMode);
      return cardCanvas;
    };

    const drawCardFrame = (
      prepared: HTMLCanvasElement,
      boxX: number,
      boxY: number,
      boxW: number,
      boxH: number,
      label?: string
    ) => {
      const destX = Math.round(boxX + (boxW - prepared.width) / 2);
      const destY = Math.round(boxY + (boxH - prepared.height) / 2);
      const radius = roundedCorners && isIdCardTool ? Math.round(3 * pxPerMm) : 0;

      ctx.save();
      if (radius > 0) {
        ctx.beginPath();
        ctx.roundRect(destX, destY, prepared.width, prepared.height, radius);
        ctx.clip();
      }
      ctx.drawImage(prepared, destX, destY);
      ctx.restore();

      if (borderStyle !== 'none' && isIdCardTool) {
        ctx.save();
        ctx.strokeStyle = borderStyle === 'dashed' ? '#64748b' : '#94a3b8';
        ctx.lineWidth = borderStyle === 'dashed' ? 2.5 : 2;
        if (borderStyle === 'dashed') ctx.setLineDash([10, 7]);
        ctx.beginPath();
        if (radius > 0) {
          ctx.roundRect(destX, destY, prepared.width, prepared.height, radius);
        } else {
          ctx.rect(destX, destY, prepared.width, prepared.height);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (showLabels && label) {
        ctx.save();
        ctx.fillStyle = '#475569';
        ctx.font = `600 ${Math.round(3 * pxPerMm)}px "Noto Sans Bengali", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(label, destX + prepared.width / 2, destY - 10);
        ctx.restore();
      }
    };

    if (isSingleSide) {
      const pad = Math.round(10 * pxPerMm);
      if (frontImg) {
        const card = prepareCardCanvas(frontImg, frontRotate, frontCrop, W - pad * 2, H - pad * 2);
        if (card) {
          const dx = Math.round((W - card.width) / 2);
          const dy = Math.round((H - card.height) / 2);
          ctx.drawImage(card, dx, dy);
        }
      }
      return;
    }

    // Calculate card dimensions in pixels
    const preset = CARD_PRESETS[cardPreset];
    const sideGapPx = Math.round(cardGapMm * pxPerMm);
    const marginTopPx = Math.round(topMarginMm * pxPerMm);
    const sideMarginPx = Math.round(10 * pxPerMm);
    const scaleMul = cardScale / 100;

    let cardW: number;
    let cardH: number;

    if (cardPreset === 'fit') {
      if (layout === 'side-by-side-portrait' || layout === 'horizontal') {
        cardW = Math.round(((W - sideMarginPx * 2 - sideGapPx) / 2) * scaleMul);
        cardH = Math.round(cardW * (54 / 85.6));
      } else {
        cardW = Math.round(Math.min(W - sideMarginPx * 2, 130 * pxPerMm) * scaleMul);
        cardH = Math.round(cardW * (54 / 85.6));
      }
    } else {
      cardW = Math.round(preset.wMm * pxPerMm * scaleMul);
      cardH = Math.round(preset.hMm * pxPerMm * scaleMul);
    }

    // Clamp so two side-by-side cards never overflow A4 width
    if (layout === 'side-by-side-portrait' || layout === 'horizontal') {
      const maxPairW = Math.floor((W - sideMarginPx * 2 - sideGapPx) / 2);
      if (cardW > maxPairW) {
        const ratio = maxPairW / cardW;
        cardW = maxPairW;
        cardH = Math.round(cardH * ratio);
      }
    } else if (cardW > W - sideMarginPx * 2) {
      const ratio = (W - sideMarginPx * 2) / cardW;
      cardW = W - sideMarginPx * 2;
      cardH = Math.round(cardH * ratio);
    }

    const frontPrepared = frontImg
      ? prepareCardCanvas(frontImg, frontRotate, frontCrop, cardW, cardH)
      : null;
    const backPrepared = backImg
      ? prepareCardCanvas(backImg, backRotate, backCrop, cardW, cardH)
      : null;

    const labelGap = showLabels ? Math.round(6 * pxPerMm) : 0;

    if (layout === 'side-by-side-portrait' || layout === 'horizontal') {
      const rowStep = cardH + sideGapPx + labelGap;
      const maxCopies = Math.max(1, Math.min(copiesPerPage, Math.floor((H - marginTopPx) / rowStep)));
      const pairTotalW = cardW * 2 + sideGapPx;
      const startX = Math.round((W - pairTotalW) / 2);

      for (let i = 0; i < maxCopies; i += 1) {
        const rowY = marginTopPx + labelGap + i * rowStep;
        if (frontPrepared && backPrepared) {
          drawCardFrame(frontPrepared, startX, rowY, cardW, cardH, 'সামনের অংশ (Front)');
          drawCardFrame(
            backPrepared,
            startX + cardW + sideGapPx,
            rowY,
            cardW,
            cardH,
            'পেছনের অংশ (Back)'
          );
        } else if (frontPrepared) {
          drawCardFrame(
            frontPrepared,
            Math.round((W - cardW) / 2),
            rowY,
            cardW,
            cardH,
            'সামনের অংশ (Front)'
          );
        } else if (backPrepared) {
          drawCardFrame(
            backPrepared,
            Math.round((W - cardW) / 2),
            rowY,
            cardW,
            cardH,
            'পেছনের অংশ (Back)'
          );
        }
      }
    } else {
      // Vertical stack (Front on top, Back below)
      const hasBoth = Boolean(frontPrepared && backPrepared);
      const setH = hasBoth ? cardH * 2 + sideGapPx + labelGap : cardH;
      const maxCopies = Math.max(
        1,
        Math.min(copiesPerPage, Math.floor((H - marginTopPx) / (setH + sideGapPx)))
      );
      const startX = Math.round((W - cardW) / 2);

      for (let i = 0; i < maxCopies; i += 1) {
        const baseY = marginTopPx + labelGap + i * (setH + sideGapPx * 1.6);
        if (frontPrepared) {
          drawCardFrame(frontPrepared, startX, baseY, cardW, cardH, 'সামনের অংশ (Front)');
        }
        if (backPrepared) {
          const backY = frontPrepared ? baseY + cardH + sideGapPx + labelGap : baseY;
          drawCardFrame(backPrepared, startX, backY, cardW, cardH, 'পেছনের অংশ (Back)');
        }
      }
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
    cardPreset,
    cardScale,
    copiesPerPage,
    cardGapMm,
    topMarginMm,
    borderStyle,
    roundedCorners,
    showLabels,
    isSingleSide,
    isIdCardTool,
  ]);

  async function handleExportPdf() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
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
    downloadDataUrl(canvas.toDataURL('image/png'), `${slug}-a4.png`);
  }

  function handleExportJpg() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    downloadDataUrl(canvas.toDataURL('image/jpeg', 0.94), `${slug}-a4.jpg`);
  }

  function handlePrint() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isLandscape = layout === 'horizontal' && !isSingleSide;
    const dataUrl = canvas.toDataURL('image/png');
    printHtmlContent(
      'Print ID Card A4',
      `<div style="text-align:center;"><img src="${dataUrl}" style="width:100%;height:auto;display:block;" /></div>`,
      `@page { size: A4 ${isLandscape ? 'landscape' : 'portrait'}; margin: 0; } body { margin: 0; padding: 0; }`
    );
  }

  const hasAnyImage = Boolean(frontImg || backImg);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-4">
        {pasteNotice && (
          <div className="px-3 py-2 text-xs border border-[#14532D]/30 bg-[#F2F9F4] text-[#14532D]">
            {pasteNotice}
          </div>
        )}

        {/* Step 1: Upload Front & Back */}
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#1A1A19]">
              {isSingleSide ? '১. ডকুমেন্ট ছবি আপলোড' : '১. কার্ডের সামনের ও পেছনের ছবি দিন'}
            </p>
            <div className="flex gap-1.5">
              {!isSingleSide && hasAnyImage && (
                <button
                  type="button"
                  onClick={swapSides}
                  className="text-[11px] px-2 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
                  title="সামনের ও পেছনের অংশ বদল করুন"
                >
                  ⇅ Swap
                </button>
              )}
              {hasAnyImage && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-[11px] px-2 py-1 border border-[#881337]/40 text-[#881337] bg-white hover:bg-[#FDF2F4] cursor-pointer"
                >
                  সব মুছুন
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-[#57534E]">
            টিপস: WhatsApp Web থেকে ছবি কপি করে সরাসরি <strong>Ctrl+V</strong> দিয়ে পেস্ট অথবা Drag &amp; Drop করতে পারবেন।
          </p>

          {/* Front side box */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragTarget('front');
            }}
            onDragLeave={() => setDragTarget(null)}
            onDrop={(e) => handleDrop('front', e)}
            className={`p-3 border border-dashed transition-colors ${
              dragTarget === 'front' ? 'border-[#1B365D] bg-[#EFF6FF]' : 'border-[#C5BFB3] bg-white'
            }`}
          >
            <label className="block text-xs font-medium text-[#1A1A19] mb-1.5">
              {isSingleSide ? 'ছবি নির্বাচন করুন' : 'সামনের অংশ (Front Side)'}
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void loadSideFile('front', e.target.files?.[0])}
              className="block w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:border file:border-[#C5BFB3] file:bg-[#FAF9F6] file:text-xs file:font-medium hover:file:bg-[#F1EFEA]"
            />
            {frontImg && (
              <div className="mt-2 flex flex-wrap gap-1.5">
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
                  {isCropped(frontCrop) ? 'Edit Crop ✓' : 'Manual Crop'}
                </button>
                {isCropped(frontCrop) && (
                  <button
                    type="button"
                    onClick={() => setFrontCrop(FULL_CROP)}
                    className="text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white text-[#57534E] cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Back side box */}
          {!isSingleSide && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragTarget('back');
              }}
              onDragLeave={() => setDragTarget(null)}
              onDrop={(e) => handleDrop('back', e)}
              className={`p-3 border border-dashed transition-colors ${
                dragTarget === 'back' ? 'border-[#1B365D] bg-[#EFF6FF]' : 'border-[#C5BFB3] bg-white'
              }`}
            >
              <label className="block text-xs font-medium text-[#1A1A19] mb-1.5">
                পেছনের অংশ (Back Side)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void loadSideFile('back', e.target.files?.[0])}
                className="block w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:border file:border-[#C5BFB3] file:bg-[#FAF9F6] file:text-xs file:font-medium hover:file:bg-[#F1EFEA]"
              />
              {backImg && (
                <div className="mt-2 flex flex-wrap gap-1.5">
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
                    {isCropped(backCrop) ? 'Edit Crop ✓' : 'Manual Crop'}
                  </button>
                  {isCropped(backCrop) && (
                    <button
                      type="button"
                      onClick={() => setBackCrop(FULL_CROP)}
                      className="text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white text-[#57534E] cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 2: Bangladesh Shop Layout & Real Size Controls */}
        {!isSingleSide && (
          <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
            <p className="text-xs font-semibold text-[#1A1A19]">২. পেজ লেআউট ও আসল সাইজ (দোকান সেটিংস)</p>

            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  ['side-by-side-portrait', 'পাশাপাশি — A4 পোর্ট্রেট (বাংলাদেশি দোকান স্ট্যান্ডার্ড)'],
                  ['vertical', 'উপর-নিচে — A4 পোর্ট্রেট'],
                  ['horizontal', 'পাশাপাশি — A4 ল্যান্ডস্কেপ'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLayout(key)}
                  className={`px-3 py-2 text-left text-xs font-medium border cursor-pointer ${
                    layout === key
                      ? 'bg-[#1B365D] text-white border-[#1B365D]'
                      : 'bg-white text-[#1A1A19] border-[#C5BFB3]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-xs font-medium">
                কার্ডের সাইজ
                <select
                  value={cardPreset}
                  onChange={(e) => setCardPreset(e.target.value as CardSizePreset)}
                  className="mt-1 block w-full px-2 py-1.5 border border-[#C5BFB3] bg-white text-xs"
                >
                  {Object.entries(CARD_PRESETS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-medium">
                প্রতি পাতায় কপি
                <select
                  value={copiesPerPage}
                  onChange={(e) => setCopiesPerPage(Number(e.target.value) as 1 | 2 | 3 | 4)}
                  className="mt-1 block w-full px-2 py-1.5 border border-[#C5BFB3] bg-white text-xs"
                >
                  <option value={1}>১ কপি</option>
                  <option value={2}>২ কপি</option>
                  <option value={3}>৩ কপি</option>
                  <option value={4}>৪ কপি (সাশ্রয়ী)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px] text-[#57534E]">
              <label>
                জুম ({cardScale}%)
                <input
                  type="range"
                  min={75}
                  max={140}
                  value={cardScale}
                  onChange={(e) => setCardScale(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <label>
                গ্যাপ ({cardGapMm}mm)
                <input
                  type="range"
                  min={2}
                  max={24}
                  value={cardGapMm}
                  onChange={(e) => setCardGapMm(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <label>
                উপরের মার্জিন ({topMarginMm}mm)
                <input
                  type="range"
                  min={5}
                  max={40}
                  value={topMarginMm}
                  onChange={(e) => setTopMarginMm(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs pt-1 border-t border-[#E5E0D8]">
              <select
                value={borderStyle}
                onChange={(e) => setBorderStyle(e.target.value as BorderStyle)}
                aria-label="বর্ডার স্টাইল"
                className="px-2 py-1 border border-[#C5BFB3] bg-white text-xs"
              >
                <option value="solid">পাতলা বর্ডার</option>
                <option value="dashed">কাটার দাগ (Dashed)</option>
                <option value="none">বর্ডার নেই</option>
              </select>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={roundedCorners}
                  onChange={(e) => setRoundedCorners(e.target.checked)}
                />
                গোল কোণা
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showLabels}
                  onChange={(e) => setShowLabels(e.target.checked)}
                />
                Front/Back লেখা
              </label>
            </div>
          </div>
        )}

        {/* Step 3: Photocopy Filter Controls */}
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <p className="text-xs font-semibold text-[#1A1A19]">৩. ফিল্টার ও স্ক্যান কোয়ালিটি</p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(
              [
                ['original', 'Original'],
                ['magic', 'Magic Scan'],
                ['photocopy', 'ফটোকপি (সাদা-কালো)'],
                ['bw', 'B&W Clear'],
                ['contrast', 'High Contrast'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterMode(key)}
                className={`px-2.5 py-2 text-[11px] font-medium border cursor-pointer ${
                  filterMode === key
                    ? 'bg-[#1B365D] text-white border-[#1B365D]'
                    : 'bg-white text-[#1A1A19] border-[#C5BFB3]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between text-xs text-[#57534E] mb-1">
                <span>Brightness</span>
                <span>{brightness}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={190}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-[#57534E] mb-1">
                <span>Contrast</span>
                <span>{contrast}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={190}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </div>

        {/* Export Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            disabled={!hasAnyImage || exporting}
            onClick={() => void handleExportPdf()}
            className="sm:col-span-2 min-h-[42px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-50 cursor-pointer"
          >
            {exporting ? 'তৈরি হচ্ছে...' : 'Download A4 PDF'}
          </button>
          <button
            type="button"
            disabled={!hasAnyImage}
            onClick={handleExportPng}
            className="min-h-[42px] px-3 py-2 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F1EFEA] disabled:opacity-50 cursor-pointer"
          >
            PNG
          </button>
          <button
            type="button"
            disabled={!hasAnyImage}
            onClick={handleExportJpg}
            className="min-h-[42px] px-3 py-2 text-xs font-medium border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] disabled:opacity-50 cursor-pointer"
          >
            JPG
          </button>
          <button
            type="button"
            disabled={!hasAnyImage}
            onClick={handlePrint}
            className="col-span-2 sm:col-span-4 min-h-[42px] px-4 py-2 text-xs font-medium bg-[#166534] text-white hover:bg-[#14532D] disabled:opacity-50 cursor-pointer"
          >
            সরাসরি A4 প্রিন্ট করুন
          </button>
        </div>
      </div>

      {/* Live A4 Preview */}
      <div className="lg:col-span-7 border border-[#DDD9D0] bg-[#475569] p-4 flex flex-col items-center justify-center min-h-[460px]">
        {!hasAnyImage ? (
          <div className="text-center text-white/90 space-y-2 max-w-sm">
            <p className="text-sm font-medium">
              বাম পাশ থেকে কার্ডের ছবি আপলোড করুন অথবা Ctrl+V দিয়ে পেস্ট করুন।
            </p>
            <p className="text-xs text-white/70">
              এখানে আসল A4 পাতার প্রিন্ট প্রিভিউ (200 DPI) সাথে সাথে দেখা যাবে।
            </p>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center gap-2">
            <p className="text-[11px] text-white/85">
              A4 লাইভ প্রিভিউ — {CARD_PRESETS[cardPreset].label} · {copiesPerPage} কপি · {cardScale}%
            </p>
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[680px] bg-white shadow-xl border border-black/15"
            />
          </div>
        )}
      </div>

      {cropTarget === 'front' && frontImg && (
        <ManualCropModal
          img={frontImg}
          rotation={frontRotate}
          initialCrop={frontCrop}
          title={isSingleSide ? 'Manual Crop Document' : 'Manual Crop — সামনের অংশ (Front)'}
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
          title="Manual Crop — পেছনের অংশ (Back)"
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
