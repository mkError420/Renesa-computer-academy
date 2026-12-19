import { useEffect, useRef, useState } from 'react';
import {
  downloadBlob,
  downloadDataUrl,
  imagesToA4PdfBytes,
  loadImageFromFile,
  printHtmlContent,
} from '../toolHelpers.ts';

interface IdAndDocScannerEngineProps {
  slug: string;
}

type FilterMode = 'original' | 'magic' | 'bw' | 'contrast';

export function IdAndDocScannerEngine({ slug }: IdAndDocScannerEngineProps) {
  const isSingleSide = slug === 'passport-pdf' || slug === 'a4-doc-scan';
  const isJoiner = slug === 'nid-joiner';

  const [frontImg, setFrontImg] = useState<HTMLImageElement | null>(null);
  const [backImg, setBackImg] = useState<HTMLImageElement | null>(null);
  const [frontRotate, setFrontRotate] = useState(0);
  const [backRotate, setBackRotate] = useState(0);
  const [brightness, setBrightness] = useState(105);
  const [contrast, setContrast] = useState(112);
  const [filterMode, setFilterMode] = useState<FilterMode>(slug === 'a4-doc-scan' ? 'magic' : 'original');
  const [layout, setLayout] = useState<'vertical' | 'horizontal'>('vertical');
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  async function handleFile(side: 'front' | 'back', file: File | undefined) {
    if (!file) return;
    const img = await loadImageFromFile(file);
    if (side === 'front') setFrontImg(img);
    else setBackImg(img);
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
      boxX: number,
      boxY: number,
      boxW: number,
      boxH: number
    ) => {
      ctx.save();
      const filterStr =
        filterMode === 'bw'
          ? `grayscale(100%) contrast(${contrast + 35}%) brightness(${brightness + 8}%)`
          : filterMode === 'magic'
          ? `contrast(${contrast + 20}%) brightness(${brightness + 10}%) saturate(118%)`
          : filterMode === 'contrast'
          ? `contrast(${contrast + 25}%) brightness(${brightness}%)`
          : `contrast(${contrast}%) brightness(${brightness}%)`;
      ctx.filter = filterStr;

      const rad = (rotDeg * Math.PI) / 180;
      const rotated = rotDeg % 180 !== 0;
      const srcW = rotated ? img.height : img.width;
      const srcH = rotated ? img.width : img.height;
      const scale = Math.min(boxW / srcW, boxH / srcH);
      const drawW = img.width * scale;
      const drawH = img.height * scale;

      ctx.translate(boxX + boxW / 2, boxY + boxH / 2);
      ctx.rotate(rad);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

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
        drawCard(frontImg, frontRotate, pad, pad, W - pad * 2, H - pad * 2);
      }
    } else if (layout === 'vertical') {
      const cardW = isJoiner ? 760 : 680;
      const cardH = isJoiner ? 480 : 440;
      const x = (W - cardW) / 2;
      if (frontImg) drawCard(frontImg, frontRotate, x, 140, cardW, cardH);
      if (backImg) drawCard(backImg, backRotate, x, 720, cardW, cardH);
    } else {
      const cardW = 740;
      const cardH = 470;
      const y = (H - cardH) / 2;
      if (frontImg) drawCard(frontImg, frontRotate, 90, y, cardW, cardH);
      if (backImg) drawCard(backImg, backRotate, W - cardW - 90, y, cardW, cardH);
    }
  }, [frontImg, backImg, frontRotate, backRotate, brightness, contrast, filterMode, layout, isSingleSide, isJoiner, slug]);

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
              <button
                type="button"
                onClick={() => setFrontRotate((r) => (r + 90) % 360)}
                className="mt-1.5 text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
              >
                Rotate Front 90° ({frontRotate}°)
              </button>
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
                <button
                  type="button"
                  onClick={() => setBackRotate((r) => (r + 90) % 360)}
                  className="mt-1.5 text-xs px-2.5 py-1 border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
                >
                  Rotate Back 90° ({backRotate}°)
                </button>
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
            <label className="flex justify-between text-xs text-[#57534E]">
              <span>Brightness</span>
              <span>{brightness}%</span>
            </label>
            <input
              type="range"
              min={60}
              max={160}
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
              min={60}
              max={180}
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
    </div>
  );
}
