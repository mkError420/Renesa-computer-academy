import { useEffect, useRef, useState } from 'react';
import { canvasToBlob, downloadBlob, downloadDataUrl, loadImageFromFile } from '../toolHelpers.ts';

interface ImageEditorEngineProps {
  slug: string;
}

export function ImageEditorEngine({ slug }: ImageEditorEngineProps) {
  const isBg = slug === 'bg-remover' || slug === 'sig-remover';
  const isSig = slug === 'sig-remover';
  const isCompressor = slug === 'image-compressor';
  const isConverter = slug === 'image-converter' || slug === 'heic-converter';
  const isCrop = slug === 'image-crop';
  const isVideo = slug === 'video-copyright';

  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [originalSize, setOriginalSize] = useState<number>(0);
  const [outputSize, setOutputSize] = useState<number | null>(null);

  // BG remover controls
  const [tolerance, setTolerance] = useState(isSig ? 185 : 230);
  const [fillBg, setFillBg] = useState<'transparent' | 'white' | 'blue'>('transparent');

  // Enhancer / Crop controls
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [aspect, setAspect] = useState<'free' | '1:1' | '4:3' | '16:9' | 'passport'>('free');

  // Compressor / Converter controls
  const [targetKb, setTargetKb] = useState(100);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>(
    isBg ? 'image/png' : 'image/jpeg'
  );
  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoMirror, setVideoMirror] = useState(false);
  const [videoSpeed, setVideoSpeed] = useState(1.03);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  async function handleFileChange(files: FileList | null) {
    if (!files || files.length === 0) return;
    if (isConverter && files.length > 1) {
      setBatchFiles(Array.from(files));
    }
    const f = files[0];
    setOriginalSize(f.size);
    const loaded = await loadImageFromFile(f);
    setImg(loaded);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cropW = img.width;
    let cropH = img.height;
    if (isCrop && aspect !== 'free') {
      const ratio =
        aspect === '1:1'
          ? 1
          : aspect === '4:3'
          ? 4 / 3
          : aspect === '16:9'
          ? 16 / 9
          : 35 / 45;
      if (cropW / cropH > ratio) {
        cropW = Math.round(cropH * ratio);
      } else {
        cropH = Math.round(cropW / ratio);
      }
    }

    const rotated = rotate % 180 !== 0;
    canvas.width = rotated ? cropH : cropW;
    canvas.height = rotated ? cropW : cropH;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (isBg && fillBg !== 'transparent') {
      ctx.fillStyle = fillBg === 'blue' ? '#1d4ed8' : '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotate * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, 1);
    const sx = (img.width - cropW) / 2;
    const sy = (img.height - cropH) / 2;
    ctx.drawImage(img, sx, sy, cropW, cropH, -cropW / 2, -cropH / 2, cropW, cropH);
    ctx.restore();

    if (isBg) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum >= tolerance) {
          if (fillBg === 'transparent') {
            d[i + 3] = 0;
          } else if (fillBg === 'blue') {
            d[i] = 29;
            d[i + 1] = 78;
            d[i + 2] = 216;
          } else {
            d[i] = 255;
            d[i + 1] = 255;
            d[i + 2] = 255;
          }
        } else if (isSig) {
          // Darken signature ink
          d[i] = Math.max(0, d[i] - 35);
          d[i + 1] = Math.max(0, d[i + 1] - 35);
          d[i + 2] = Math.max(0, d[i + 2] - 35);
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }
  }, [img, isBg, isSig, isCrop, aspect, tolerance, fillBg, brightness, contrast, saturate, rotate, flipH]);

  async function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (isCompressor) {
      let q = 0.92;
      let blob = await canvasToBlob(canvas, 'image/jpeg', q);
      while (blob.size > targetKb * 1024 && q > 0.12) {
        q -= 0.06;
        blob = await canvasToBlob(canvas, 'image/jpeg', q);
      }
      setOutputSize(blob.size);
      downloadBlob(blob, `${slug}-${targetKb}kb.jpg`);
      return;
    }

    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
    const blob = await canvasToBlob(canvas, format, 0.92);
    setOutputSize(blob.size);
    downloadBlob(blob, `${slug}.${ext}`);
  }

  async function handleBatchConvert() {
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
    for (const file of batchFiles) {
      const loaded = await loadImageFromFile(file);
      const c = document.createElement('canvas');
      c.width = loaded.width;
      c.height = loaded.height;
      c.getContext('2d')?.drawImage(loaded, 0, 0);
      const dataUrl = c.toDataURL(format, 0.92);
      const base = file.name.replace(/\.[^.]+$/, '');
      downloadDataUrl(dataUrl, `${base}.${ext}`);
    }
  }

  if (isVideo) {
    return (
      <div className="space-y-4">
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <p className="text-xs font-medium text-[#1A1A19]">
            ভিডিও ফাইল নির্বাচন করুন (প্রিভিউ ও কপিরাইট সেফটি প্যারামিটার সেট করুন):
          </p>
          <input
            type="file"
            accept="video/*"
            onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
            className="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:border file:border-[#C5BFB3] file:bg-white"
          />
          <div className="flex flex-wrap gap-4 items-center text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={videoMirror}
                onChange={(e) => setVideoMirror(e.target.checked)}
              />
              Horizontal Mirror (Flip)
            </label>
            <label className="flex items-center gap-2">
              Playback Speed:
              <input
                type="number"
                step="0.01"
                min="0.8"
                max="1.5"
                value={videoSpeed}
                onChange={(e) => setVideoSpeed(Number(e.target.value) || 1)}
                className="w-20 px-2 py-1 border border-[#C5BFB3] bg-white"
              />
              x
            </label>
          </div>
        </div>
        {videoFile && (
          <div className="border border-[#DDD9D0] p-4 bg-white">
            <p className="text-xs text-[#57534E] mb-2">
              ফাইল: {videoFile.name} ({Math.round(videoFile.size / 1024)} KB)
            </p>
            <video
              controls
              src={URL.createObjectURL(videoFile)}
              onLoadedMetadata={(e) => {
                e.currentTarget.playbackRate = videoSpeed;
              }}
              style={{ transform: videoMirror ? 'scaleX(-1)' : 'none' }}
              className="max-h-[340px] mx-auto bg-black"
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 space-y-4">
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <label className="block text-xs font-medium text-[#1A1A19]">
            ছবি নির্বাচন করুন {isConverter ? '(একাধিক ফাইল সিলেক্ট করা যাবে)' : ''}
          </label>
          <input
            type="file"
            accept="image/*"
            multiple={isConverter}
            onChange={(e) => void handleFileChange(e.target.files)}
            className="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:border file:border-[#C5BFB3] file:bg-white file:text-xs file:font-medium"
          />
          {originalSize > 0 && (
            <p className="text-xs text-[#57534E]">
              মূল সাইজ: {(originalSize / 1024).toFixed(1)} KB
              {outputSize !== null && ` • আউটপুট: ${(outputSize / 1024).toFixed(1)} KB`}
            </p>
          )}
        </div>

        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          {isBg && (
            <>
              <div>
                <label className="flex justify-between text-xs text-[#57534E]">
                  <span>Background Threshold</span>
                  <span>{tolerance}</span>
                </label>
                <input
                  type="range"
                  min={100}
                  max={250}
                  value={tolerance}
                  onChange={(e) => setTolerance(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div className="flex gap-2">
                {(['transparent', 'white', 'blue'] as const).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setFillBg(bg)}
                    className={`flex-1 py-1.5 text-xs border cursor-pointer capitalize ${
                      fillBg === bg ? 'bg-[#1B365D] text-white border-[#1B365D]' : 'bg-white border-[#C5BFB3]'
                    }`}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </>
          )}

          {isCrop && (
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">Aspect Ratio</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['free', '1:1', '4:3', '16:9', 'passport'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAspect(r)}
                    className={`py-1.5 text-xs border cursor-pointer ${
                      aspect === r ? 'bg-[#1B365D] text-white border-[#1B365D]' : 'bg-white border-[#C5BFB3]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isCompressor && (
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">
                টার্গেট সাইজ (KB)
              </label>
              <input
                type="number"
                min={10}
                max={2048}
                value={targetKb}
                onChange={(e) => setTargetKb(Math.max(10, Number(e.target.value) || 50))}
                className="w-full px-3 py-2 text-xs border border-[#C5BFB3] bg-white"
              />
            </div>
          )}

          {!isCompressor && (
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">আউটপুট ফরম্যাট</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="w-full px-3 py-2 text-xs border border-[#C5BFB3] bg-white"
              >
                <option value="image/png">PNG (Transparent supported)</option>
                <option value="image/jpeg">JPG / JPEG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-[#DDD9D0]">
            <div>
              <label className="flex justify-between text-xs text-[#57534E]">
                <span>Brightness</span>
                <span>{brightness}%</span>
              </label>
              <input
                type="range"
                min={50}
                max={170}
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
                min={50}
                max={180}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="flex justify-between text-xs text-[#57534E]">
                <span>Saturation</span>
                <span>{saturate}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={200}
                value={saturate}
                onChange={(e) => setSaturate(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRotate((r) => (r + 90) % 360)}
                className="flex-1 py-1.5 text-xs border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
              >
                Rotate 90°
              </button>
              <button
                type="button"
                onClick={() => setFlipH((f) => !f)}
                className="flex-1 py-1.5 text-xs border border-[#C5BFB3] bg-white hover:bg-[#F1EFEA] cursor-pointer"
              >
                Flip Horizontal
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!img}
            onClick={() => void handleDownload()}
            className="flex-1 min-h-[42px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-50 cursor-pointer"
          >
            Download Result
          </button>
          {batchFiles.length > 1 && (
            <button
              type="button"
              onClick={() => void handleBatchConvert()}
              className="min-h-[42px] px-4 py-2 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white cursor-pointer"
            >
              Convert All ({batchFiles.length})
            </button>
          )}
        </div>
      </div>

      <div className="lg:col-span-7 border border-[#DDD9D0] bg-[#ECE8DF] p-4 flex items-center justify-center min-h-[360px]">
        {!img ? (
          <p className="text-sm text-[#57534E]">ছবি আপলোড করলে এখানে লাইভ প্রিভিউ দেখা যাবে।</p>
        ) : (
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-[460px] border border-[#C5BFB3]"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
            }}
          />
        )}
      </div>
    </div>
  );
}
