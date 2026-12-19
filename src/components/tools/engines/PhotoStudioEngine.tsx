import { useEffect, useMemo, useRef, useState } from 'react';
import {
  canvasToBlob,
  downloadBlob,
  downloadDataUrl,
  downloadTextFile,
  imagesToA4PdfBytes,
  loadImageFromFile,
  printHtmlContent,
} from '../toolHelpers.ts';
import { CropRect, ManualCropModal } from '../ManualCropModal.tsx';

interface PhotoStudioEngineProps {
  slug: string;
}

const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

const PRESETS: Record<string, { label: string; w: number; h: number; mmW: number; mmH: number; maxKb?: number }> = {
  passport: { label: 'Passport (35×45 mm / 413×531 px)', w: 413, h: 531, mmW: 35, mmH: 45 },
  stamp: { label: 'Stamp Size (20×25 mm / 236×295 px)', w: 236, h: 295, mmW: 20, mmH: 25 },
  teletalk_photo: { label: 'Teletalk Photo (300×300 px, <100KB)', w: 300, h: 300, mmW: 25.4, mmH: 25.4, maxKb: 95 },
  teletalk_sig: { label: 'Teletalk Signature (300×80 px, <60KB)', w: 300, h: 80, mmW: 25.4, mmH: 6.8, maxKb: 55 },
  visa_us: { label: 'US / India Visa (2×2 in / 600×600 px)', w: 600, h: 600, mmW: 50.8, mmH: 50.8 },
  visa_schengen: { label: 'Schengen / UK Visa (35×45 mm)', w: 413, h: 531, mmW: 35, mmH: 45 },
  visa_saudi: { label: 'Saudi / UAE Visa (4×6 cm)', w: 472, h: 708, mmW: 40, mmH: 60 },
  joint: { label: 'Joint Photo (50×38 mm / 590×450 px)', w: 590, h: 450, mmW: 50, mmH: 38 },
};

const BG_SWATCHES = [
  { label: 'Sky Blue', hex: '#e0f2fe' },
  { label: 'Studio Blue', hex: '#1d4ed8' },
  { label: 'White', hex: '#ffffff' },
  { label: 'Light Gray', hex: '#f1f5f9' },
  { label: 'Red', hex: '#dc2626' },
];

function isCropped(c: CropRect): boolean {
  return c.x > 0.001 || c.y > 0.001 || c.w < 0.999 || c.h < 0.999;
}

function rotateCrop90(c: CropRect): CropRect {
  return {
    x: Math.max(0, Math.min(1, 1 - c.y - c.h)),
    y: c.x,
    w: c.h,
    h: c.w,
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function processPhotoPixels(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    brightness: number;
    contrast: number;
    saturate: number;
    autoBg: boolean;
    bgTolerance: number;
    bgColor: string;
  }
) {
  const { brightness, contrast, saturate, autoBg, bgTolerance, bgColor } = options;
  const needFilter = brightness !== 100 || contrast !== 100 || saturate !== 100;
  if (!needFilter && !autoBg) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  const bMul = brightness / 100;
  const cMul = contrast / 100;
  const sMul = saturate / 100;
  const [bgR, bgG, bgB] = hexToRgb(bgColor);

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (autoBg) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const isNeutralLight = lum >= bgTolerance && maxC - minC < 45;
      if (isNeutralLight) {
        d[i] = bgR;
        d[i + 1] = bgG;
        d[i + 2] = bgB;
        continue;
      }
    }

    if (sMul !== 1) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * sMul;
      g = lum + (g - lum) * sMul;
      b = lum + (b - lum) * sMul;
    }

    if (bMul !== 1) {
      r *= bMul;
      g *= bMul;
      b *= bMul;
    }

    if (cMul !== 1) {
      r = (r - 128) * cMul + 128;
      g = (g - 128) * cMul + 128;
      b = (b - 128) * cMul + 128;
    }

    d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  ctx.putImageData(imgData, 0, 0);
}

export function PhotoStudioEngine({ slug }: PhotoStudioEngineProps) {
  const isJoint = slug === 'ai-joint-photo' || slug === 'joint-photo';
  const isTeletalk = slug === 'teletalk-resizer';
  const isNameDate = slug === 'photo-name-date';
  const isSheet = slug === 'photo-sheet';

  const [presetKey, setPresetKey] = useState<string>(() => {
    if (isTeletalk) return 'teletalk_photo';
    if (slug === 'visa-photo') return 'visa_us';
    if (isJoint) return 'joint';
    return 'passport';
  });

  // Custom size state (for "custom" preset / Adobe Illustrator)
  const [customUnit, setCustomUnit] = useState<'mm' | 'inch' | 'px'>('mm');
  const [customW, setCustomW] = useState(35);
  const [customH, setCustomH] = useState(45);
  const [customDpi, setCustomDpi] = useState(300);

  const [img1, setImg1] = useState<HTMLImageElement | null>(null);
  const [img2, setImg2] = useState<HTMLImageElement | null>(null);
  const [rot1, setRot1] = useState(0);
  const [rot2, setRot2] = useState(0);
  const [crop1, setCrop1] = useState<CropRect>(FULL_CROP);
  const [crop2, setCrop2] = useState<CropRect>(FULL_CROP);
  const [cropTarget, setCropTarget] = useState<1 | 2 | null>(null);

  // Studio & AI custom options
  const [bgColor, setBgColor] = useState('#e0f2fe');
  const [autoBg, setAutoBg] = useState(false);
  const [bgTolerance, setBgTolerance] = useState(218);
  const [zoom, setZoom] = useState(100);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);

  // Sheet & Illustrator options
  const [copies, setCopies] = useState(isSheet ? 28 : 6);
  const [gapMm, setGapMm] = useState(isSheet ? 3.5 : 3);
  const [rotateOnSheet, setRotateOnSheet] = useState(isSheet);
  const [cutMarks, setCutMarks] = useState(false);
  const [personName, setPersonName] = useState('');
  const [photoDate, setPhotoDate] = useState(new Date().toISOString().slice(0, 10));
  const [borderWidth, setBorderWidth] = useState(2);

  const singleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const preset = useMemo(() => {
    if (presetKey !== 'custom') {
      return PRESETS[presetKey] || PRESETS.passport;
    }
    const safeW = Math.max(1, customW);
    const safeH = Math.max(1, customH);
    const safeDpi = Math.max(72, customDpi);

    const pxW =
      customUnit === 'mm'
        ? Math.round((safeW / 25.4) * safeDpi)
        : customUnit === 'inch'
        ? Math.round(safeW * safeDpi)
        : Math.round(safeW);
    const pxH =
      customUnit === 'mm'
        ? Math.round((safeH / 25.4) * safeDpi)
        : customUnit === 'inch'
        ? Math.round(safeH * safeDpi)
        : Math.round(safeH);

    const mmW =
      customUnit === 'mm'
        ? safeW
        : customUnit === 'inch'
        ? +(safeW * 25.4).toFixed(2)
        : +((safeW / safeDpi) * 25.4).toFixed(2);
    const mmH =
      customUnit === 'mm'
        ? safeH
        : customUnit === 'inch'
        ? +(safeH * 25.4).toFixed(2)
        : +((safeH / safeDpi) * 25.4).toFixed(2);

    return {
      label: `Custom (${safeW}×${safeH} ${customUnit})`,
      w: Math.max(40, Math.min(2400, pxW)),
      h: Math.max(40, Math.min(2400, pxH)),
      mmW: Math.max(5, Math.min(200, mmW)),
      mmH: Math.max(5, Math.min(280, mmH)),
    };
  }, [presetKey, customUnit, customW, customH, customDpi]);

  async function handleUpload(which: 1 | 2, file: File | undefined) {
    if (!file) return;
    const loaded = await loadImageFromFile(file);
    if (which === 1) {
      setImg1(loaded);
      setRot1(0);
      setCrop1(FULL_CROP);
    } else {
      setImg2(loaded);
      setRot2(0);
      setCrop2(FULL_CROP);
    }
  }

  useEffect(() => {
    const canvas = singleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = preset.w;
    canvas.height = preset.h;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, preset.w, preset.h);

    const drawSlot = (
      img: HTMLImageElement,
      rotDeg: number,
      crop: CropRect,
      dx: number,
      dy: number,
      dw: number,
      dh: number
    ) => {
      const rotated = rotDeg % 180 !== 0;
      const rotW = rotated ? img.height : img.width;
      const rotH = rotated ? img.width : img.height;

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

      const sx = Math.max(0, Math.round(crop.x * rotW));
      const sy = Math.max(0, Math.round(crop.y * rotH));
      const sw = Math.max(1, Math.min(rotW - sx, Math.round(crop.w * rotW)));
      const sh = Math.max(1, Math.min(rotH - sy, Math.round(crop.h * rotH)));

      const slotCanvas = document.createElement('canvas');
      slotCanvas.width = Math.max(1, dw);
      slotCanvas.height = Math.max(1, dh);
      const slotCtx = slotCanvas.getContext('2d');
      if (!slotCtx) return;

      slotCtx.fillStyle = bgColor;
      slotCtx.fillRect(0, 0, dw, dh);

      const baseScale = Math.max(dw / sw, dh / sh) * (zoom / 100);
      const drawW = sw * baseScale;
      const drawH = sh * baseScale;
      const panX = (offsetX / 100) * dw;
      const panY = (offsetY / 100) * dh;
      const drawX = (dw - drawW) / 2 + panX;
      const drawY = (dh - drawH) / 2 + panY;

      slotCtx.drawImage(rotCanvas, sx, sy, sw, sh, drawX, drawY, drawW, drawH);
      processPhotoPixels(slotCtx, dw, dh, {
        brightness,
        contrast,
        saturate,
        autoBg,
        bgTolerance,
        bgColor,
      });

      ctx.drawImage(slotCanvas, dx, dy);
    };

    const footerH = isNameDate ? Math.round(preset.h * 0.16) : 0;
    const usableH = preset.h - footerH;

    if (isJoint) {
      const halfW = Math.floor(preset.w / 2);
      if (img1) drawSlot(img1, rot1, crop1, 0, 0, halfW, usableH);
      if (img2) drawSlot(img2, rot2, crop2, halfW, 0, preset.w - halfW, usableH);
    } else if (img1) {
      drawSlot(img1, rot1, crop1, 0, 0, preset.w, usableH);
    }

    if (isNameDate && (personName.trim() || photoDate.trim())) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, usableH, preset.w, footerH);
      ctx.fillStyle = '#111827';
      ctx.textAlign = 'center';
      ctx.font = `bold ${Math.max(12, Math.round(footerH * 0.36))}px sans-serif`;
      ctx.fillText(personName.trim() || 'NAME', preset.w / 2, usableH + footerH * 0.45);
      ctx.font = `${Math.max(11, Math.round(footerH * 0.3))}px sans-serif`;
      ctx.fillText(photoDate.trim(), preset.w / 2, usableH + footerH * 0.85);
    }

    if (borderWidth > 0) {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = borderWidth;
      ctx.strokeRect(borderWidth / 2, borderWidth / 2, preset.w - borderWidth, preset.h - borderWidth);
    }

    // Render A4 print sheet (150 DPI = 1240 x 1754 px; 1 mm ≈ 5.9055 px)
    const sheet = sheetCanvasRef.current;
    if (sheet && img1) {
      const sctx = sheet.getContext('2d');
      if (sctx) {
        sheet.width = 1240;
        sheet.height = 1754;
        sctx.fillStyle = '#ffffff';
        sctx.fillRect(0, 0, sheet.width, sheet.height);

        const pxPerMm = 1240 / 210;
        const minMarginMm = 8;
        const cellMmW = rotateOnSheet ? preset.mmH : preset.mmW;
        const cellMmH = rotateOnSheet ? preset.mmW : preset.mmH;
        const cols = Math.max(1, Math.floor((210 - minMarginMm * 2 + gapMm) / (cellMmW + gapMm)));
        const maxRows = Math.max(1, Math.floor((297 - minMarginMm * 2 + gapMm) / (cellMmH + gapMm)));
        const usedCols = Math.min(cols, Math.max(1, copies));
        const usedRows = Math.min(maxRows, Math.ceil(copies / cols));

        const totalGridW = usedCols * cellMmW + (usedCols - 1) * gapMm;
        const totalGridH = usedRows * cellMmH + (usedRows - 1) * gapMm;
        const startX = ((210 - totalGridW) / 2) * pxPerMm;
        const startY = Math.max(minMarginMm, (297 - totalGridH) / 2) * pxPerMm;

        const thumbW = cellMmW * pxPerMm;
        const thumbH = cellMmH * pxPerMm;
        const gapPx = gapMm * pxPerMm;

        for (let i = 0; i < copies; i++) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          if (row >= maxRows) break;
          const x = startX + col * (thumbW + gapPx);
          const y = startY + row * (thumbH + gapPx);

          if (rotateOnSheet) {
            sctx.save();
            sctx.translate(x + thumbW / 2, y + thumbH / 2);
            sctx.rotate(-Math.PI / 2);
            sctx.drawImage(canvas, -thumbH / 2, -thumbW / 2, thumbH, thumbW);
            sctx.restore();
          } else {
            sctx.drawImage(canvas, x, y, thumbW, thumbH);
          }

          if (cutMarks) {
            const m = 6;
            sctx.save();
            sctx.strokeStyle = '#64748b';
            sctx.lineWidth = 1;
            sctx.beginPath();
            // Top-left
            sctx.moveTo(x - m, y);
            sctx.lineTo(x + m, y);
            sctx.moveTo(x, y - m);
            sctx.lineTo(x, y + m);
            // Top-right
            sctx.moveTo(x + thumbW - m, y);
            sctx.lineTo(x + thumbW + m, y);
            sctx.moveTo(x + thumbW, y - m);
            sctx.lineTo(x + thumbW, y + m);
            // Bottom-left
            sctx.moveTo(x - m, y + thumbH);
            sctx.lineTo(x + m, y + thumbH);
            sctx.moveTo(x, y + thumbH - m);
            sctx.lineTo(x, y + thumbH + m);
            // Bottom-right
            sctx.moveTo(x + thumbW - m, y + thumbH);
            sctx.lineTo(x + thumbW + m, y + thumbH);
            sctx.moveTo(x + thumbW, y + thumbH - m);
            sctx.lineTo(x + thumbW, y + thumbH + m);
            sctx.stroke();
            sctx.restore();
          }
        }
      }
    }
  }, [
    img1,
    img2,
    rot1,
    rot2,
    crop1,
    crop2,
    preset,
    bgColor,
    autoBg,
    bgTolerance,
    zoom,
    offsetX,
    offsetY,
    brightness,
    contrast,
    saturate,
    copies,
    gapMm,
    rotateOnSheet,
    cutMarks,
    personName,
    photoDate,
    borderWidth,
    isJoint,
    isNameDate,
  ]);

  async function handleDownloadSingle() {
    const canvas = singleCanvasRef.current;
    if (!canvas) return;
    if (preset.maxKb) {
      let q = 0.92;
      let blob = await canvasToBlob(canvas, 'image/jpeg', q);
      while (blob.size > preset.maxKb * 1024 && q > 0.25) {
        q -= 0.07;
        blob = await canvasToBlob(canvas, 'image/jpeg', q);
      }
      downloadBlob(blob, `${slug}-${presetKey}.jpg`);
      return;
    }
    downloadDataUrl(canvas.toDataURL('image/png'), `${slug}-${presetKey}.png`);
  }

  async function handleDownloadSheetPdf() {
    const sheet = sheetCanvasRef.current;
    if (!sheet) return;
    const bytes = await imagesToA4PdfBytes([sheet.toDataURL('image/jpeg', 0.94)], { marginPt: 0 });
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${slug}-sheet-a4.pdf`);
  }

  function handleExportIllustratorSvg() {
    const canvas = singleCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');

    const minMarginMm = 8;
    const cellMmW = rotateOnSheet ? preset.mmH : preset.mmW;
    const cellMmH = rotateOnSheet ? preset.mmW : preset.mmH;
    const cols = Math.max(1, Math.floor((210 - minMarginMm * 2 + gapMm) / (cellMmW + gapMm)));
    const maxRows = Math.max(1, Math.floor((297 - minMarginMm * 2 + gapMm) / (cellMmH + gapMm)));
    const usedCols = Math.min(cols, Math.max(1, copies));
    const usedRows = Math.min(maxRows, Math.ceil(copies / cols));
    const startX = (210 - (usedCols * cellMmW + (usedCols - 1) * gapMm)) / 2;
    const startY = Math.max(minMarginMm, (297 - (usedRows * cellMmH + (usedRows - 1) * gapMm)) / 2);

    const imagesSvg: string[] = [];
    const marksSvg: string[] = [];

    for (let i = 0; i < copies; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      if (row >= maxRows) break;
      const x = +(startX + col * (cellMmW + gapMm)).toFixed(2);
      const y = +(startY + row * (cellMmH + gapMm)).toFixed(2);

      if (rotateOnSheet) {
        const cx = +(x + cellMmW / 2).toFixed(2);
        const cy = +(y + cellMmH / 2).toFixed(2);
        const imgX = +(cx - preset.mmW / 2).toFixed(2);
        const imgY = +(cy - preset.mmH / 2).toFixed(2);
        imagesSvg.push(
          `    <image x="${imgX}" y="${imgY}" width="${preset.mmW}" height="${preset.mmH}" preserveAspectRatio="none" transform="rotate(-90 ${cx} ${cy})" href="${dataUrl}" />`
        );
      } else {
        imagesSvg.push(
          `    <image x="${x}" y="${y}" width="${cellMmW}" height="${cellMmH}" preserveAspectRatio="none" href="${dataUrl}" />`
        );
      }

      if (cutMarks) {
        const m = 1.5;
        marksSvg.push(
          `    <path d="M${x - m},${y} H${x + m} M${x},${y - m} V${y + m} M${x + cellMmW - m},${y} H${x + cellMmW + m} M${x + cellMmW},${y - m} V${y + m} M${x - m},${y + cellMmH} H${x + m} M${x},${y + cellMmH - m} V${y + cellMmH + m} M${x + cellMmW - m},${y + cellMmH} H${x + cellMmW + m} M${x + cellMmW},${y + cellMmH - m} V${y + cellMmH + m}" />`
        );
      }
    }

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
  <title>Adobe Illustrator A4 Print Sheet (${preset.mmW}x${preset.mmH} mm)</title>
  <rect x="0" y="0" width="210" height="297" fill="#ffffff" />
  <g id="Photos">
${imagesSvg.join('\n')}
  </g>
${
  cutMarks
    ? `  <g id="Cut_Marks" stroke="#64748b" stroke-width="0.2" fill="none">
${marksSvg.join('\n')}
  </g>`
    : ''
}
</svg>`;

    downloadTextFile(svg, `${slug}-illustrator-a4.svg`, 'image/svg+xml;charset=utf-8');
  }

  function handlePrintSheet() {
    const sheet = sheetCanvasRef.current;
    if (!sheet) return;
    printHtmlContent(
      'Studio Photo Sheet',
      `<img src="${sheet.toDataURL('image/png')}" style="width:100%;height:auto;" />`,
      '@media print { body { padding: 0; } }'
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 space-y-4">
        {/* Upload & Crop */}
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#1A1A19] mb-1">
              {isJoint ? 'প্রথম ছবি (Left Photo)' : 'ছবি আপলোড করুন'}
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleUpload(1, e.target.files?.[0])}
              className="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:border file:border-[#C5BFB3] file:bg-white file:text-xs file:font-medium"
            />
            {img1 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setRot1((r) => (r + 90) % 360);
                    setCrop1((c) => rotateCrop90(c));
                  }}
                  className="text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
                >
                  Rotate 90° ({rot1}°)
                </button>
                <button
                  type="button"
                  onClick={() => setCropTarget(1)}
                  className={`text-xs px-2.5 py-1 border cursor-pointer ${
                    isCropped(crop1)
                      ? 'border-[#1B365D] bg-[#1B365D] text-white'
                      : 'border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] text-[#1A1A19]'
                  }`}
                >
                  {isCropped(crop1) ? 'Edit Crop' : 'Manual Crop'}
                </button>
                {isCropped(crop1) && (
                  <button
                    type="button"
                    onClick={() => setCrop1(FULL_CROP)}
                    className="text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] text-[#57534E] cursor-pointer"
                  >
                    Reset Crop
                  </button>
                )}
              </div>
            )}
          </div>

          {isJoint && (
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">
                দ্বিতীয় ছবি (Right Photo)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleUpload(2, e.target.files?.[0])}
                className="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:border file:border-[#C5BFB3] file:bg-white file:text-xs file:font-medium"
              />
              {img2 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRot2((r) => (r + 90) % 360);
                      setCrop2((c) => rotateCrop90(c));
                    }}
                    className="text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
                  >
                    Rotate 90° ({rot2}°)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCropTarget(2)}
                    className={`text-xs px-2.5 py-1 border cursor-pointer ${
                      isCropped(crop2)
                        ? 'border-[#1B365D] bg-[#1B365D] text-white'
                        : 'border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] text-[#1A1A19]'
                    }`}
                  >
                    {isCropped(crop2) ? 'Edit Crop' : 'Manual Crop'}
                  </button>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1A1A19] mb-1">ফটো সাইজ প্রিসেট</label>
            <select
              value={presetKey}
              onChange={(e) => setPresetKey(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-[#C5BFB3] bg-white"
            >
              {Object.entries(PRESETS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
              <option value="custom">Custom Size (Adobe Illustrator / Studio)</option>
            </select>
          </div>

          {presetKey === 'custom' && (
            <div className="p-3 bg-white border border-[#DDD9D0] space-y-2">
              <p className="text-[11px] font-semibold text-[#1B365D] uppercase tracking-wider">
                Custom Artboard / Photo Size
              </p>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-0.5">Width</label>
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    value={customW}
                    onChange={(e) => setCustomW(Number(e.target.value) || 1)}
                    className="w-full px-2 py-1.5 text-xs border border-[#C5BFB3]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-0.5">Height</label>
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    value={customH}
                    onChange={(e) => setCustomH(Number(e.target.value) || 1)}
                    className="w-full px-2 py-1.5 text-xs border border-[#C5BFB3]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-0.5">Unit</label>
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value as 'mm' | 'inch' | 'px')}
                    className="w-full px-1.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                  >
                    <option value="mm">mm</option>
                    <option value="inch">inch</option>
                    <option value="px">px</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#57534E] mb-0.5">DPI</label>
                  <select
                    value={customDpi}
                    onChange={(e) => setCustomDpi(Number(e.target.value))}
                    className="w-full px-1.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                  >
                    <option value={150}>150</option>
                    <option value={300}>300</option>
                    <option value={600}>600</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Studio Background & Framing */}
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
              Adobe Illustrator (AI) ও কাস্টম সেটিংস
            </p>
            {(zoom !== 100 || offsetX !== 0 || offsetY !== 0 || brightness !== 100 || contrast !== 100 || saturate !== 100) && (
              <button
                type="button"
                onClick={() => {
                  setZoom(100);
                  setOffsetX(0);
                  setOffsetY(0);
                  setBrightness(100);
                  setContrast(100);
                  setSaturate(100);
                }}
                className="text-[11px] underline text-[#1B365D] cursor-pointer"
              >
                Reset All
              </button>
            )}
          </div>

          {/* Background swatches + AI Auto BG */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#1A1A19]">ব্যাকগ্রাউন্ড কালার</label>
              <label className="flex items-center gap-1.5 text-xs text-[#1B365D] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoBg}
                  onChange={(e) => setAutoBg(e.target.checked)}
                />
                AI Auto BG Replace
              </label>
            </div>
            <div className="flex items-center gap-2">
              {BG_SWATCHES.map((s) => (
                <button
                  key={s.hex}
                  type="button"
                  title={s.label}
                  onClick={() => setBgColor(s.hex)}
                  style={{ backgroundColor: s.hex }}
                  className={`w-7 h-7 border cursor-pointer ${
                    bgColor.toLowerCase() === s.hex ? 'ring-2 ring-[#1B365D] border-[#1B365D]' : 'border-[#C5BFB3]'
                  }`}
                />
              ))}
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-9 h-7 border border-[#C5BFB3] bg-white p-0.5 cursor-pointer"
              />
            </div>
            {autoBg && (
              <div>
                <label className="flex justify-between text-[11px] text-[#57534E]">
                  <span>BG Tolerance</span>
                  <span>{bgTolerance}</span>
                </label>
                <input
                  type="range"
                  min={160}
                  max={250}
                  value={bgTolerance}
                  onChange={(e) => setBgTolerance(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            )}
          </div>

          {/* Framing (Zoom & Offset) */}
          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#DDD9D0]">
            <div>
              <label className="flex justify-between text-[11px] text-[#57534E]">
                <span>Zoom</span>
                <span>{zoom}%</span>
              </label>
              <input
                type="range"
                min={100}
                max={220}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="flex justify-between text-[11px] text-[#57534E]">
                <span>Move X</span>
                <span>{offsetX}%</span>
              </label>
              <input
                type="range"
                min={-40}
                max={40}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="flex justify-between text-[11px] text-[#57534E]">
                <span>Move Y</span>
                <span>{offsetY}%</span>
              </label>
              <input
                type="range"
                min={-40}
                max={40}
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          {/* Brightness / Contrast / Saturation */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="flex justify-between text-[11px] text-[#57534E]">
                <span>Brightness</span>
                <span>{brightness}%</span>
              </label>
              <input
                type="range"
                min={40}
                max={180}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="flex justify-between text-[11px] text-[#57534E]">
                <span>Contrast</span>
                <span>{contrast}%</span>
              </label>
              <input
                type="range"
                min={40}
                max={180}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="flex justify-between text-[11px] text-[#57534E]">
                <span>Color</span>
                <span>{saturate}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={180}
                value={saturate}
                onChange={(e) => setSaturate(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          {/* Sheet layout options */}
          <div className="pt-2 border-t border-[#DDD9D0] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#57534E] uppercase tracking-wider">
                A4 প্রিন্ট শিট লেআউট
              </span>
              <button
                type="button"
                onClick={() => {
                  setPresetKey('passport');
                  setCopies(28);
                  setRotateOnSheet(true);
                  setGapMm(3.5);
                  setBorderWidth(2);
                }}
                className="px-2.5 py-1 text-[11px] font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer"
              >
                28 Passport on A4 (4×7)
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-[#57534E] mb-0.5">A4 কপি</label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={copies}
                  onChange={(e) => setCopies(Math.max(1, Math.min(40, Number(e.target.value) || 1)))}
                  className="w-full px-2 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#57534E] mb-0.5">গ্যাপ (mm)</label>
                <input
                  type="number"
                  min={0}
                  max={15}
                  step="0.5"
                  value={gapMm}
                  onChange={(e) => setGapMm(Math.max(0, Math.min(15, Number(e.target.value) || 0)))}
                  className="w-full px-2 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#57534E] mb-0.5">বর্ডার ({borderWidth}px)</label>
                <input
                  type="range"
                  min={0}
                  max={6}
                  value={borderWidth}
                  onChange={(e) => setBorderWidth(Number(e.target.value))}
                  className="w-full mt-1.5"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <label className="flex items-center gap-1.5 text-xs text-[#1A1A19] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rotateOnSheet}
                  onChange={(e) => setRotateOnSheet(e.target.checked)}
                />
                Rotate 90° on A4 (4×7 ফিট)
              </label>
              <label className="flex items-center gap-1.5 text-xs text-[#1A1A19] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cutMarks}
                  onChange={(e) => setCutMarks(e.target.checked)}
                />
                Cut Marks
              </label>
            </div>
          </div>

          {isNameDate && (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#DDD9D0]">
              <input
                type="text"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="নাম (Name)"
                className="px-2.5 py-2 text-xs border border-[#C5BFB3] bg-white"
              />
              <input
                type="text"
                value={photoDate}
                onChange={(e) => setPhotoDate(e.target.value)}
                placeholder="তারিখ (Date)"
                className="px-2.5 py-2 text-xs border border-[#C5BFB3] bg-white"
              />
            </div>
          )}
        </div>

        {/* Export actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!img1}
            onClick={() => void handleDownloadSingle()}
            className="min-h-[42px] px-3 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-50 cursor-pointer"
          >
            Download Single Photo
          </button>
          <button
            type="button"
            disabled={!img1}
            onClick={() => void handleDownloadSheetPdf()}
            className="min-h-[42px] px-3 py-2 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F1EFEA] disabled:opacity-50 cursor-pointer"
          >
            A4 Sheet PDF
          </button>
          <button
            type="button"
            disabled={!img1}
            onClick={handleExportIllustratorSvg}
            className="min-h-[42px] px-3 py-2 text-xs font-medium border border-[#1B365D] bg-[#EEF2F7] text-[#1B365D] hover:bg-[#E2E8F0] disabled:opacity-50 cursor-pointer"
          >
            Adobe Illustrator (.SVG)
          </button>
          <button
            type="button"
            disabled={!img1}
            onClick={handlePrintSheet}
            className="min-h-[42px] px-3 py-2 text-xs font-medium border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] disabled:opacity-50 cursor-pointer"
          >
            Print Sheet
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 border border-[#DDD9D0] bg-[#ECE8DF] p-4 flex flex-col items-center gap-4">
        {!img1 ? (
          <p className="text-sm text-[#57534E] my-auto">
            ছবি আপলোড করলে এখানে পাসপোর্ট সাইজ ও A4 প্রিন্ট শিট প্রিভিউ দেখা যাবে।
          </p>
        ) : (
          <>
            <div className="text-center">
              <p className="text-xs text-[#57534E] mb-1">
                একক ছবি ({preset.w}×{preset.h} px / {preset.mmW}×{preset.mmH} mm)
              </p>
              <canvas ref={singleCanvasRef} className="max-h-[210px] border border-[#C5BFB3] bg-white mx-auto" />
            </div>
            <div className="text-center w-full">
              <p className="text-xs text-[#57534E] mb-1">
                A4 প্রিন্ট ও Illustrator লেআউট ({copies} কপি)
              </p>
              <canvas ref={sheetCanvasRef} className="max-h-[320px] border border-[#C5BFB3] bg-white mx-auto" />
            </div>
          </>
        )}
      </div>

      {cropTarget === 1 && img1 && (
        <ManualCropModal
          img={img1}
          rotation={rot1}
          initialCrop={crop1}
          title="Manual Crop — Photo"
          onApply={(next) => {
            setCrop1(next);
            setCropTarget(null);
          }}
          onCancel={() => setCropTarget(null)}
        />
      )}

      {cropTarget === 2 && img2 && (
        <ManualCropModal
          img={img2}
          rotation={rot2}
          initialCrop={crop2}
          title="Manual Crop — Second Photo"
          onApply={(next) => {
            setCrop2(next);
            setCropTarget(null);
          }}
          onCancel={() => setCropTarget(null)}
        />
      )}
    </div>
  );
}
