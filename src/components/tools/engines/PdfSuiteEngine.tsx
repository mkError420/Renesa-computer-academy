import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { downloadBlob, imagesToA4PdfBytes } from '../toolHelpers.ts';

interface PdfSuiteEngineProps {
  slug: string;
}

export function PdfSuiteEngine({ slug }: PdfSuiteEngineProps) {
  const isImageToPdf = slug === 'img-to-pdf' || slug === 'multi-img-pdf';
  const isPdfToImage = slug === 'pdf-to-image';
  const isMergeSplit = slug === 'pdf-merge-split';

  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [splitRange, setSplitRange] = useState('1-2');
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleImageFiles(files: FileList | null) {
    if (!files) return;
    const urls: string[] = [];
    for (const f of Array.from(files)) {
      const url = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(f);
      });
      urls.push(url);
    }
    setImageUrls((prev) => [...prev, ...urls]);
  }

  async function handleGeneratePdfFromImages() {
    if (imageUrls.length === 0) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const bytes = await imagesToA4PdfBytes(imageUrls, { orientation, marginPt: 20 });
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${slug}.pdf`);
      setStatusMsg(`${imageUrls.length}টি ছবি দিয়ে PDF তৈরি ও ডাউনলোড হয়েছে।`);
    } catch {
      setStatusMsg('PDF তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setBusy(false);
    }
  }

  async function handlePdfUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setPdfFiles(list);
    setStatusMsg('');
    try {
      const buf = await list[0].arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setPageCount(doc.getPageCount());
    } catch {
      setPageCount(null);
      setStatusMsg('PDF ফাইলটি পড়া যায়নি (পাসওয়ার্ড প্রোটেক্টেড হতে পারে)।');
    }
  }

  async function handleMergePdfs() {
    if (pdfFiles.length < 2) {
      setStatusMsg('মার্জ করার জন্য কমপক্ষে ২টি PDF ফাইল নির্বাচন করুন।');
      return;
    }
    setBusy(true);
    try {
      const merged = await PDFDocument.create();
      for (const file of pdfFiles) {
        const doc = await PDFDocument.load(await file.arrayBuffer());
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }
      const bytes = await merged.save();
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'merged-document.pdf');
      setStatusMsg(`${pdfFiles.length}টি PDF সফলভাবে মার্জ করা হয়েছে।`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSplitPdf() {
    if (pdfFiles.length === 0) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(await pdfFiles[0].arrayBuffer());
      const total = src.getPageCount();
      const indices: number[] = [];
      for (const part of splitRange.split(',')) {
        const trimmed = part.trim();
        if (trimmed.includes('-')) {
          const [a, b] = trimmed.split('-').map((n) => parseInt(n.trim(), 10));
          if (!Number.isNaN(a) && !Number.isNaN(b)) {
            for (let i = Math.max(1, a); i <= Math.min(total, b); i++) indices.push(i - 1);
          }
        } else {
          const n = parseInt(trimmed, 10);
          if (!Number.isNaN(n) && n >= 1 && n <= total) indices.push(n - 1);
        }
      }
      if (indices.length === 0) {
        setStatusMsg(`সঠিক পেজ রেঞ্জ দিন (১ থেকে ${total})।`);
        return;
      }
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, indices);
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'split-pages.pdf');
      setStatusMsg(`${indices.length}টি পৃষ্ঠা আলাদা করে ডাউনলোড করা হয়েছে।`);
    } finally {
      setBusy(false);
    }
  }

  async function handleCompressPdf() {
    if (pdfFiles.length === 0) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(await pdfFiles[0].arrayBuffer());
      const bytes = await src.save({ useObjectStreams: true });
      const origKb = Math.round(pdfFiles[0].size / 1024);
      const newKb = Math.round(bytes.byteLength / 1024);
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `compressed-${pdfFiles[0].name}`);
      setStatusMsg(`অপ্টিমাইজ সম্পন্ন: ${origKb} KB → ${newKb} KB`);
    } finally {
      setBusy(false);
    }
  }

  if (isImageToPdf) {
    return (
      <div className="space-y-4">
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#1A1A19]">
              ছবি আপলোড করুন (JPG/PNG — একাধিক সিলেক্ট করতে পারবেন)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg"
              multiple
              onChange={(e) => void handleImageFiles(e.target.files)}
              className="block text-xs file:mr-3 file:py-2 file:px-3 file:border file:border-[#C5BFB3] file:bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
              className="px-3 py-2 text-xs border border-[#C5BFB3] bg-white"
            >
              <option value="portrait">A4 Portrait</option>
              <option value="landscape">A4 Landscape</option>
            </select>
            <button
              type="button"
              disabled={imageUrls.length === 0 || busy}
              onClick={() => void handleGeneratePdfFromImages()}
              className="min-h-[38px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'তৈরি হচ্ছে...' : `Create PDF (${imageUrls.length})`}
            </button>
            {imageUrls.length > 0 && (
              <button
                type="button"
                onClick={() => setImageUrls([])}
                className="min-h-[38px] px-3 py-2 text-xs border border-[#C5BFB3] bg-white cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        {statusMsg && <p className="text-xs text-[#2D5A3D] font-medium">{statusMsg}</p>}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {imageUrls.map((url, idx) => (
            <div key={idx} className="border border-[#DDD9D0] bg-white p-2 text-center">
              <img src={url} alt={`Page ${idx + 1}`} className="h-32 w-full object-contain bg-[#FAF9F6]" />
              <p className="text-[11px] text-[#57534E] mt-1">Page {idx + 1}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
        <label className="block text-xs font-medium text-[#1A1A19]">
          {isMergeSplit ? '১ বা একাধিক PDF ফাইল আপলোড করুন' : 'PDF ফাইল আপলোড করুন'}
        </label>
        <input
          type="file"
          accept="application/pdf"
          multiple={isMergeSplit}
          onChange={(e) => void handlePdfUpload(e.target.files)}
          className="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:border file:border-[#C5BFB3] file:bg-white"
        />
        {pdfFiles.length > 0 && (
          <p className="text-xs text-[#57534E]">
            নির্বাচিত ফাইল: {pdfFiles.map((f) => f.name).join(', ')}
            {pageCount !== null && ` • মোট পৃষ্ঠা: ${pageCount}`}
          </p>
        )}
      </div>

      {isMergeSplit && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 border border-[#DDD9D0] bg-white space-y-3">
            <h4 className="text-sm font-semibold text-[#1A1A19]">PDF Merge (একাধিক ফাইল জোড়া দিন)</h4>
            <p className="text-xs text-[#57534E]">উপরে ২ বা ততোধিক PDF সিলেক্ট করে একসাথে মার্জ করুন।</p>
            <button
              type="button"
              disabled={pdfFiles.length < 2 || busy}
              onClick={() => void handleMergePdfs()}
              className="w-full py-2 text-xs font-medium bg-[#1B365D] text-white disabled:opacity-50 cursor-pointer"
            >
              Merge PDFs
            </button>
          </div>
          <div className="p-4 border border-[#DDD9D0] bg-white space-y-3">
            <h4 className="text-sm font-semibold text-[#1A1A19]">PDF Split (নির্দিষ্ট পৃষ্ঠা আলাদা করুন)</h4>
            <input
              type="text"
              value={splitRange}
              onChange={(e) => setSplitRange(e.target.value)}
              placeholder="যেমন: 1-3, 5"
              className="w-full px-3 py-2 text-xs border border-[#C5BFB3]"
            />
            <button
              type="button"
              disabled={pdfFiles.length === 0 || busy}
              onClick={() => void handleSplitPdf()}
              className="w-full py-2 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white disabled:opacity-50 cursor-pointer"
            >
              Extract Pages
            </button>
          </div>
        </div>
      )}

      {!isMergeSplit && !isPdfToImage && (
        <button
          type="button"
          disabled={pdfFiles.length === 0 || busy}
          onClick={() => void handleCompressPdf()}
          className="px-5 py-2.5 text-xs font-medium bg-[#1B365D] text-white disabled:opacity-50 cursor-pointer"
        >
          Compress & Download PDF
        </button>
      )}

      {isPdfToImage && pdfFiles.length > 0 && (
        <div className="p-4 border border-[#DDD9D0] bg-white space-y-3">
          <p className="text-xs text-[#57534E]">
            PDF প্রিভিউ নিচে দেখুন এবং প্রয়োজনে পেজ প্রিন্ট/সেভ বা স্ক্রিনশট নিন:
          </p>
          <iframe
            title="PDF Preview"
            src={URL.createObjectURL(pdfFiles[0])}
            className="w-full h-[420px] border border-[#DDD9D0]"
          />
        </div>
      )}

      {statusMsg && <p className="text-xs font-medium text-[#2D5A3D]">{statusMsg}</p>}
    </div>
  );
}
