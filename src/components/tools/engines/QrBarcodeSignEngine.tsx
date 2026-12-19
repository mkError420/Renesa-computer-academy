import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { downloadDataUrl, loadImageFromFile } from '../toolHelpers.ts';

interface QrBarcodeSignEngineProps {
  slug: string;
}

export function QrBarcodeSignEngine({ slug }: QrBarcodeSignEngineProps) {
  // QR Generator
  const [qrText, setQrText] = useState('https://renesacomputer.com');
  const [qrColor, setQrColor] = useState('#111827');
  const [qrBg, setQrBg] = useState('#ffffff');
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Barcode Generator
  const [barText, setBarText] = useState('RC-2026-001');
  const barcodeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Scanner
  const [scanResult, setScanResult] = useState('');
  const [scanError, setScanError] = useState('');

  // Bangla Sign Maker
  const [signName, setSignName] = useState('রেনেশ কম্পিউটার');
  const [signColor, setSignColor] = useState('#1B365D');
  const [signFont, setSignFont] = useState("'Hind Siliguri', cursive");
  const signCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Signature Pad
  const padCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [penColor, setPenColor] = useState('#111827');
  const [penSize, setPenSize] = useState(3);

  useEffect(() => {
    if (slug !== 'qr-generator') return;
    QRCode.toDataURL(qrText || ' ', {
      width: 320,
      margin: 2,
      color: { dark: qrColor, light: qrBg },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [slug, qrText, qrColor, qrBg]);

  useEffect(() => {
    if (slug !== 'barcode-generator') return;
    const c = barcodeCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const text = barText.trim() || '0000';
    c.width = Math.max(320, text.length * 24 + 60);
    c.height = 130;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#111111';

    let x = 30;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      for (let b = 0; b < 7; b++) {
        const bit = (code >> b) & 1;
        const w = bit ? 3 : 1.5;
        if (b % 2 === 0) {
          ctx.fillRect(x, 16, w, 76);
        }
        x += w + 1.5;
      }
    }
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, c.width / 2, 114);
  }, [slug, barText]);

  useEffect(() => {
    if (slug !== 'bangla-sign') return;
    const c = signCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    c.width = 600;
    c.height = 200;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = signColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 600 54px ${signFont}`;
    ctx.fillText(signName || 'Signature', c.width / 2, c.height / 2);
  }, [slug, signName, signColor, signFont]);

  async function handleScanImage(file: File | undefined) {
    if (!file) return;
    setScanError('');
    setScanResult('');
    try {
      const img = await loadImageFromFile(file);
      const Detector = (window as unknown as { BarcodeDetector?: new () => { detect: (img: HTMLImageElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
      if (Detector) {
        const detector = new Detector();
        const found = await detector.detect(img);
        if (found.length > 0) {
          setScanResult(found.map((f) => f.rawValue).join('\n'));
        } else {
          setScanError('ছবিতে কোনো QR বা বারকোড শনাক্ত হয়নি।');
        }
      } else {
        setScanError('আপনার ব্রাউজারে BarcodeDetector API সক্রিয় নেই। Chrome/Edge সর্বশেষ ভার্সন ব্যবহার করুন।');
      }
    } catch {
      setScanError('ছবি স্ক্যান করা যায়নি।');
    }
  }

  function startDraw(x: number, y: number) {
    const c = padCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function moveDraw(x: number, y: number) {
    if (!drawingRef.current) return;
    const c = padCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
    ctx.lineCap = 'round';
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function endDraw() {
    drawingRef.current = false;
  }

  function getCoords(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * e.currentTarget.width) / rect.width,
      y: ((e.clientY - rect.top) * e.currentTarget.height) / rect.height,
    };
  }

  if (slug === 'qr-generator') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="space-y-3">
          <label className="block text-xs font-medium">URL / Text / Phone / WiFi</label>
          <textarea
            rows={4}
            value={qrText}
            onChange={(e) => setQrText(e.target.value)}
            className="w-full p-3 text-sm border border-[#C5BFB3] bg-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs mb-1">QR Color</label>
              <input type="color" value={qrColor} onChange={(e) => setQrColor(e.target.value)} className="w-full h-9" />
            </div>
            <div>
              <label className="block text-xs mb-1">Background</label>
              <input type="color" value={qrBg} onChange={(e) => setQrBg(e.target.value)} className="w-full h-9" />
            </div>
          </div>
          {qrDataUrl && (
            <button
              type="button"
              onClick={() => downloadDataUrl(qrDataUrl, 'qr-code.png')}
              className="w-full py-2.5 text-xs font-medium bg-[#1B365D] text-white cursor-pointer"
            >
              Download QR Code (PNG)
            </button>
          )}
        </div>
        <div className="border border-[#DDD9D0] bg-[#FAF9F6] p-6 flex items-center justify-center">
          {qrDataUrl && <img src={qrDataUrl} alt="QR Code" className="w-60 h-60 border border-[#DDD9D0]" />}
        </div>
      </div>
    );
  }

  if (slug === 'barcode-generator') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-medium mb-1">বারকোড টেক্সট / কোড নম্বর</label>
            <input
              type="text"
              value={barText}
              onChange={(e) => setBarText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#C5BFB3] bg-white"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (barcodeCanvasRef.current) {
                downloadDataUrl(barcodeCanvasRef.current.toDataURL('image/png'), `barcode-${barText}.png`);
              }
            }}
            className="px-5 py-2.5 text-xs font-medium bg-[#1B365D] text-white cursor-pointer"
          >
            Download PNG
          </button>
        </div>
        <div className="border border-[#DDD9D0] bg-[#FAF9F6] p-6 flex justify-center">
          <canvas ref={barcodeCanvasRef} className="border border-[#DDD9D0] bg-white" />
        </div>
      </div>
    );
  }

  if (slug === 'code-scanner') {
    return (
      <div className="space-y-4">
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-2">
          <label className="block text-xs font-medium">QR কোড বা বারকোডের ছবি আপলোড করুন</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => void handleScanImage(e.target.files?.[0])}
            className="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:border file:border-[#C5BFB3] file:bg-white"
          />
        </div>
        {scanResult && (
          <div className="p-4 border border-[#2D5A3D] bg-[#F2F7F4] space-y-2">
            <p className="text-xs font-semibold text-[#2D5A3D]">স্ক্যান ফলাফল:</p>
            <pre className="text-sm whitespace-pre-wrap break-all">{scanResult}</pre>
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(scanResult)}
              className="px-3 py-1.5 text-xs bg-[#1B365D] text-white cursor-pointer"
            >
              Copy Result
            </button>
          </div>
        )}
        {scanError && <p className="text-xs text-[#8B2635]">{scanError}</p>}
      </div>
    );
  }

  if (slug === 'bangla-sign') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={signName}
            onChange={(e) => setSignName(e.target.value)}
            placeholder="আপনার নাম লিখুন"
            className="px-3 py-2 text-sm border border-[#C5BFB3] bg-white"
          />
          <select
            value={signFont}
            onChange={(e) => setSignFont(e.target.value)}
            className="px-3 py-2 text-xs border border-[#C5BFB3] bg-white"
          >
            <option value="'Hind Siliguri', cursive">Hind Siliguri Italic</option>
            <option value="Georgia, serif">Classic Serif</option>
            <option value="'Brush Script MT', cursive">Calligraphy Script</option>
          </select>
          <input
            type="color"
            value={signColor}
            onChange={(e) => setSignColor(e.target.value)}
            className="w-full h-10 border border-[#C5BFB3] bg-white p-1"
          />
        </div>
        <div className="border border-[#DDD9D0] bg-[#FAF9F6] p-4 flex justify-center">
          <canvas ref={signCanvasRef} className="max-w-full border border-[#DDD9D0] bg-white" />
        </div>
        <button
          type="button"
          onClick={() => {
            if (signCanvasRef.current) {
              downloadDataUrl(signCanvasRef.current.toDataURL('image/png'), 'bangla-signature.png');
            }
          }}
          className="px-5 py-2.5 text-xs font-medium bg-[#1B365D] text-white cursor-pointer"
        >
          Download Transparent PNG
        </button>
      </div>
    );
  }

  // sig-pad
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-xs">
          Pen Color:
          <input type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} />
        </label>
        <label className="flex items-center gap-2 text-xs">
          Width:
          <input type="range" min={1} max={10} value={penSize} onChange={(e) => setPenSize(Number(e.target.value))} />
        </label>
        <button
          type="button"
          onClick={() => {
            const c = padCanvasRef.current;
            c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
          }}
          className="px-3 py-1.5 text-xs border border-[#C5BFB3] bg-white cursor-pointer"
        >
          Clear Pad
        </button>
        <button
          type="button"
          onClick={() => {
            if (padCanvasRef.current) {
              downloadDataUrl(padCanvasRef.current.toDataURL('image/png'), 'digital-signature.png');
            }
          }}
          className="px-4 py-1.5 text-xs font-medium bg-[#1B365D] text-white cursor-pointer"
        >
          Download Transparent PNG
        </button>
      </div>
      <canvas
        ref={padCanvasRef}
        width={680}
        height={240}
        onMouseDown={(e) => {
          const p = getCoords(e);
          startDraw(p.x, p.y);
        }}
        onMouseMove={(e) => {
          const p = getCoords(e);
          moveDraw(p.x, p.y);
        }}
        onMouseUp={endDraw}
        onMouseLeave={endDraw}
        className="w-full border border-[#C5BFB3] bg-white cursor-crosshair touch-none"
      />
    </div>
  );
}
