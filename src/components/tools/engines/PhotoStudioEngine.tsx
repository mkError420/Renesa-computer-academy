import { useEffect, useRef, useState } from 'react';
import {
  canvasToBlob,
  downloadBlob,
  downloadDataUrl,
  imagesToA4PdfBytes,
  loadImageFromFile,
  printHtmlContent,
} from '../toolHelpers.ts';

interface PhotoStudioEngineProps {
  slug: string;
}

const PRESETS: Record<string, { label: string; w: number; h: number; maxKb?: number }> = {
  passport: { label: 'Passport (35×45 mm / 413×531 px)', w: 413, h: 531 },
  stamp: { label: 'Stamp Size (20×25 mm / 236×295 px)', w: 236, h: 295 },
  teletalk_photo: { label: 'Teletalk Photo (300×300 px, <100KB)', w: 300, h: 300, maxKb: 95 },
  teletalk_sig: { label: 'Teletalk Signature (300×80 px, <60KB)', w: 300, h: 80, maxKb: 55 },
  visa_us: { label: 'US / India Visa (2×2 in / 600×600 px)', w: 600, h: 600 },
  visa_schengen: { label: 'Schengen / UK Visa (35×45 mm)', w: 413, h: 531 },
  visa_saudi: { label: 'Saudi / UAE Visa (4×6 cm)', w: 472, h: 708 },
  joint: { label: 'Joint Photo (50×38 mm / 590×450 px)', w: 590, h: 450 },
};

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

  const [img1, setImg1] = useState<HTMLImageElement | null>(null);
  const [img2, setImg2] = useState<HTMLImageElement | null>(null);
  const [bgColor, setBgColor] = useState('#e0f2fe');
  const [copies, setCopies] = useState(isSheet ? 12 : 6);
  const [personName, setPersonName] = useState('');
  const [photoDate, setPhotoDate] = useState(new Date().toISOString().slice(0, 10));
  const [borderWidth, setBorderWidth] = useState(2);

  const singleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const preset = PRESETS[presetKey] || PRESETS.passport;

  async function handleUpload(which: 1 | 2, file: File | undefined) {
    if (!file) return;
    const loaded = await loadImageFromFile(file);
    if (which === 1) setImg1(loaded);
    else setImg2(loaded);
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

    const drawCover = (img: HTMLImageElement, dx: number, dy: number, dw: number, dh: number) => {
      const scale = Math.max(dw / img.width, dh / img.height);
      const sw = dw / scale;
      const sh = dh / scale;
      const sx = (img.width - sw) / 2;
      const sy = (img.height - sh) / 2;
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    };

    const footerH = isNameDate ? Math.round(preset.h * 0.16) : 0;
    const usableH = preset.h - footerH;

    if (isJoint) {
      const halfW = Math.floor(preset.w / 2);
      if (img1) drawCover(img1, 0, 0, halfW, usableH);
      if (img2) drawCover(img2, halfW, 0, preset.w - halfW, usableH);
    } else if (img1) {
      drawCover(img1, 0, 0, preset.w, usableH);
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

    // Render A4 print sheet
    const sheet = sheetCanvasRef.current;
    if (sheet && img1) {
      const sctx = sheet.getContext('2d');
      if (sctx) {
        sheet.width = 1240;
        sheet.height = 1754;
        sctx.fillStyle = '#ffffff';
        sctx.fillRect(0, 0, sheet.width, sheet.height);

        const gap = 24;
        const margin = 45;
        const cols = Math.max(1, Math.floor((sheet.width - margin * 2 + gap) / (preset.w * 0.65 + gap)));
        const thumbW = Math.min(preset.w * 0.65, (sheet.width - margin * 2 - gap * (cols - 1)) / cols);
        const thumbH = (thumbW * preset.h) / preset.w;

        for (let i = 0; i < copies; i++) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = margin + col * (thumbW + gap);
          const y = margin + row * (thumbH + gap);
          if (y + thumbH > sheet.height - margin) break;
          sctx.drawImage(canvas, x, y, thumbW, thumbH);
        }
      }
    }
  }, [img1, img2, preset, bgColor, copies, personName, photoDate, borderWidth, isJoint, isNameDate]);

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
    const bytes = await imagesToA4PdfBytes([sheet.toDataURL('image/jpeg', 0.92)], { marginPt: 0 });
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${slug}-sheet-a4.pdf`);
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
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">ব্যাকগ্রাউন্ড</label>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-full h-9 border border-[#C5BFB3] bg-white p-0.5 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">A4 কপি সংখ্যা</label>
              <input
                type="number"
                min={1}
                max={30}
                value={copies}
                onChange={(e) => setCopies(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                className="w-full px-3 py-2 text-xs border border-[#C5BFB3] bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1A19] mb-1">
              বর্ডার ({borderWidth}px)
            </label>
            <input
              type="range"
              min={0}
              max={6}
              value={borderWidth}
              onChange={(e) => setBorderWidth(Number(e.target.value))}
              className="w-full"
            />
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

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!img1}
            onClick={() => void handleDownloadSingle()}
            className="flex-1 min-h-[42px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-50 cursor-pointer"
          >
            Download Single Photo
          </button>
          <button
            type="button"
            disabled={!img1}
            onClick={() => void handleDownloadSheetPdf()}
            className="min-h-[42px] px-4 py-2 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F1EFEA] disabled:opacity-50 cursor-pointer"
          >
            A4 Sheet PDF
          </button>
          <button
            type="button"
            disabled={!img1}
            onClick={handlePrintSheet}
            className="min-h-[42px] px-4 py-2 text-xs font-medium border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] disabled:opacity-50 cursor-pointer"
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
              <p className="text-xs text-[#57534E] mb-1">একক ছবি ({preset.w}×{preset.h} px)</p>
              <canvas ref={singleCanvasRef} className="max-h-[200px] border border-[#C5BFB3] bg-white mx-auto" />
            </div>
            <div className="text-center w-full">
              <p className="text-xs text-[#57534E] mb-1">A4 প্রিন্ট লেআউট ({copies} কপি)</p>
              <canvas ref={sheetCanvasRef} className="max-h-[300px] border border-[#C5BFB3] bg-white mx-auto" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
