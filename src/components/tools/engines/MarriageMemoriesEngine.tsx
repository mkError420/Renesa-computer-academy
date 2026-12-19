import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  CalendarHeart,
  Download,
  FileDown,
  ImagePlus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { downloadBlob, imagesToA4PdfBytes } from '../toolHelpers.ts';
import {
  MARRIAGE_FRAMES,
  renderMarriageFrame,
  type MarriageFrameData,
  type MarriageFrameId,
} from './marriageFrameRenderers.ts';

const STORAGE_KEY = 'renesh_marriage_frames_draft_v2';

const FRAME_DEFAULTS: Record<MarriageFrameId, Partial<MarriageFrameData>> = {
  'butterfly-calendar': { headline: 'Happy anniversary', subtitle: '' },
  'resin-rose-gold': {
    headline: 'Happily ever after',
    message:
      'Happy first anniversary to my sweetheart, loving, amazing partner. I cannot imagine my life without you.',
  },
  'minimal-photo-calendar': { headline: '', subtitle: 'MARRIED' },
  'editorial-collage': {
    headline: 'Happy',
    subtitle: 'Wedding',
    message:
      'Wishing you joy, love and happiness on your wedding day and a lifetime of togetherness.',
  },
  'embroidery-hoop': { headline: '', subtitle: '' },
  'love-story-timeline': {
    subtitle: 'OUR LOVE STORY',
    milestone1Label: 'First Meeting',
    milestone1Date: '20 Aug 2024',
    milestone2Label: 'Engagement',
    milestone2Date: '22 May 2025',
    milestone3Label: 'Marriage',
    milestone3Date: '24 Jan 2026',
  },
  'resin-gold-white': {
    headline: 'The beginning of forever',
    subtitle: 'Together & Forever',
    hashtag: '#TogetherForever',
  },
  'resin-peach-pastel': {
    headline: '',
    subtitle: 'Always & Forever',
    hashtag: '#AlwaysYours',
  },
  'blue-hydrangea-invite': {
    blessingArabic: 'بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ',
    blessingTranslation: 'And we created you in pairs. Quran [78:8]',
    parentsLine: 'MR. & MRS. PARENTS NAME',
    inviteLine: 'CORDIALLY INVITE YOU AT THE WALIMA CEREMONY OF THEIR BELOVED SON',
    programmeTitle: 'PROGRAMME IN-SHA-ALLAH',
    eventTime: '1:30 PM',
    venue: 'Grand Convention Hall, Dhaka',
    contact: '01700-000000 | 01800-000000',
  },
};

const INITIAL_DATA: MarriageFrameData = {
  name1: 'Tanvir',
  name2: 'Fariha',
  weddingDate: '2026-04-04',
  headline: 'Happy anniversary',
  subtitle: 'MARRIED',
  message:
    'Happy anniversary to my sweetheart, loving, amazing partner. I cannot imagine my life without you.',
  hashtag: '#TanvirAndFariha',
  milestone1Label: 'First Meeting',
  milestone1Date: '20 Aug 2024',
  milestone2Label: 'Engagement',
  milestone2Date: '22 May 2025',
  milestone3Label: 'Marriage',
  milestone3Date: '04 Apr 2026',
  blessingArabic: 'بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ',
  blessingTranslation: 'And we created you in pairs. Quran [78:8]',
  parentsLine: 'MR. & MRS. ABDUL KARIM',
  inviteLine: 'CORDIALLY INVITE YOU AT THE WALIMA CEREMONY OF THEIR BELOVED SON',
  programmeTitle: 'PROGRAMME IN-SHA-ALLAH',
  eventTime: '1:30 PM',
  venue: 'Rose Garden Hall, Dhaka',
  contact: '01700-000000 | 01800-000000',
  couplePhoto: '',
  photoZoom: 1,
  photoOffsetX: 0,
  photoOffsetY: 0,
  collagePhotos: ['', '', '', ''],
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function computeAnniversaryInfo(isoDate: string): { summary: string; nextCountdown: string } | null {
  if (!isoDate) return null;
  const wedding = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(wedding.getTime())) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - wedding.getTime();
  const dayMs = 86_400_000;

  if (diffMs < 0) {
    const daysLeft = Math.ceil(Math.abs(diffMs) / dayMs);
    return {
      summary: `বিবাহের বাকি ${daysLeft} দিন`,
      nextCountdown: wedding.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' }),
    };
  }
  if (diffMs === 0) {
    return { summary: 'আজ শুভ বিবাহ / বিবাহবার্ষিকী!', nextCountdown: 'শুভকামনা' };
  }

  let years = today.getFullYear() - wedding.getFullYear();
  let months = today.getMonth() - wedding.getMonth();
  let days = today.getDate() - wedding.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const nextAnniv = new Date(today.getFullYear(), wedding.getMonth(), wedding.getDate());
  if (nextAnniv.getTime() <= today.getTime()) {
    nextAnniv.setFullYear(today.getFullYear() + 1);
  }
  const daysToNext = Math.ceil((nextAnniv.getTime() - today.getTime()) / dayMs);

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} বছর`);
  if (months > 0) parts.push(`${months} মাস`);
  parts.push(`${days} দিন`);

  return {
    summary: `দাম্পত্য জীবন: ${parts.join(', ')}`,
    nextCountdown: `পরবর্তী বার্ষিকী: ${daysToNext} দিন বাকি`,
  };
}

export function MarriageMemoriesEngine() {
  const [selectedFrame, setSelectedFrame] = useState<MarriageFrameId>('butterfly-calendar');
  const [data, setData] = useState<MarriageFrameData>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<MarriageFrameData>;
        return {
          ...INITIAL_DATA,
          ...parsed,
          couplePhoto: '',
          collagePhotos: ['', '', '', ''],
        };
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_DATA;
  });
  const [exporting, setExporting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    try {
      // Persist text fields only (keep images in memory to avoid storage quota issues)
      const { couplePhoto: _cp, collagePhotos: _cols, ...textOnly } = data;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(textOnly));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  const frameMeta = useMemo(
    () => MARRIAGE_FRAMES.find((f) => f.id === selectedFrame) || MARRIAGE_FRAMES[0],
    [selectedFrame]
  );

  const anniversary = useMemo(() => computeAnniversaryInfo(data.weddingDate), [data.weddingDate]);

  function updateField<K extends keyof MarriageFrameData>(key: K, value: MarriageFrameData[K]) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

  function handleSelectFrame(nextId: MarriageFrameId) {
    setSelectedFrame(nextId);
    const defaults = FRAME_DEFAULTS[nextId];
    setData((prev) => ({
      ...prev,
      headline: defaults.headline ?? prev.headline,
      subtitle: defaults.subtitle ?? prev.subtitle,
    }));
  }

  async function handleCouplePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    updateField('couplePhoto', url);
    event.target.value = '';
  }

  async function handleCollagePhoto(index: number, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    setData((prev) => {
      const next = [...prev.collagePhotos];
      next[index] = url;
      return { ...prev, collagePhotos: next };
    });
    event.target.value = '';
  }

  const draw = useCallback(async () => {
    if (!canvasRef.current) return;
    await renderMarriageFrame(canvasRef.current, selectedFrame, data);
  }, [selectedFrame, data]);

  useEffect(() => {
    void draw();
  }, [draw]);

  async function handleDownload(format: 'png' | 'jpeg') {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    try {
      await draw();
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mime, format === 'jpeg' ? 0.94 : undefined)
      );
      if (blob) {
        downloadBlob(blob, `${selectedFrame}.${format === 'jpeg' ? 'jpg' : 'png'}`);
      }
    } finally {
      setExporting(false);
    }
  }

  async function handleDownloadPdf() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    try {
      await draw();
      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
      const pdfBytes = await imagesToA4PdfBytes([dataUrl]);
      const pdfBlob = new Blob([pdfBytes.slice().buffer], { type: 'application/pdf' });
      downloadBlob(pdfBlob, `${selectedFrame}.pdf`);
    } finally {
      setExporting(false);
    }
  }

  function handlePrint() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const win = window.open('', '_blank', 'width=900,height=750');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${frameMeta.title}</title><style>body{margin:0;display:flex;justify-content:center;align-items:center;background:#fff}img{max-width:100%;max-height:100vh;object-fit:contain}@page{margin:5mm}</style></head><body><img src="${dataUrl}" alt="${frameMeta.title}" /><script>window.onload=()=>window.print()</script></body></html>`
    );
    win.document.close();
  }

  return (
    <div className="space-y-6">
      {/* 9-Frame Locked Design Gallery Selector */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#1A1A19]">
            ফ্রেম নির্বাচন করুন (৯টি ফিক্সড ডিজাইন — শুধু ছবি ও লেখা পরিবর্তন হবে)
          </p>
          <button
            type="button"
            onClick={() =>
              setData({
                ...INITIAL_DATA,
                ...FRAME_DEFAULTS[selectedFrame],
                couplePhoto: data.couplePhoto,
                collagePhotos: data.collagePhotos,
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] border border-[#C5BFB3] bg-white hover:border-[#1A1A19] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            ডিফল্ট লেখা রিসেট
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {MARRIAGE_FRAMES.map((frame) => {
            const active = frame.id === selectedFrame;
            return (
              <button
                key={frame.id}
                type="button"
                onClick={() => handleSelectFrame(frame.id)}
                className={`p-2.5 text-left border transition-all cursor-pointer ${
                  active
                    ? 'border-[#881337] bg-[#FFF8F6] ring-1 ring-[#881337]'
                    : 'border-[#DDD9D0] bg-white hover:border-[#881337]/60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-6 h-6 rounded-sm border border-black/15 shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: frame.swatchBg }}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: frame.swatchAccent }} />
                  </span>
                  <span className="text-[11px] font-semibold leading-tight text-[#1A1A19] truncate">
                    {frame.title}
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-[#57534E] line-clamp-1">{frame.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Anniversary Calculator Strip */}
      {anniversary && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border border-[#D48A9B]/50 bg-[#FFF8F6] text-xs text-[#881337]">
          <span className="inline-flex items-center gap-2 font-medium">
            <CalendarHeart className="w-4 h-4 shrink-0" />
            {anniversary.summary}
          </span>
          <span className="text-[#6E4C55]">{anniversary.nextCountdown}</span>
        </div>
      )}

      {/* Main Editor + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Dynamic Content & Photo Controls */}
        <div className="xl:col-span-5 space-y-4">
          {/* Couple Photo Upload & Transform */}
          <div className="border border-[#DDD9D0] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1A1A19]">কাপল / প্রধান ছবি</p>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  ছবি আপলোড
                  <input type="file" accept="image/*" onChange={handleCouplePhoto} className="sr-only" />
                </label>
                {data.couplePhoto && (
                  <button
                    type="button"
                    onClick={() => updateField('couplePhoto', '')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#881337]/40 text-[#881337] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    মুছুন
                  </button>
                )}
              </div>
            </div>

            {data.couplePhoto && (
              <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[#EBE7DF]">
                <label className="text-[11px] text-[#57534E]">
                  জুম ({data.photoZoom.toFixed(1)}x)
                  <input
                    type="range"
                    min={1}
                    max={2.6}
                    step={0.1}
                    value={data.photoZoom}
                    onChange={(e) => updateField('photoZoom', Number(e.target.value))}
                    className="mt-1.5 block w-full"
                  />
                </label>
                <label className="text-[11px] text-[#57534E]">
                  ডান-বাম ({data.photoOffsetX})
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={2}
                    value={data.photoOffsetX}
                    onChange={(e) => updateField('photoOffsetX', Number(e.target.value))}
                    className="mt-1.5 block w-full"
                  />
                </label>
                <label className="text-[11px] text-[#57534E]">
                  উপর-নিচ ({data.photoOffsetY})
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={2}
                    value={data.photoOffsetY}
                    onChange={(e) => updateField('photoOffsetY', Number(e.target.value))}
                    className="mt-1.5 block w-full"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Core Editable Fields (All Frames) */}
          <div className="border border-[#DDD9D0] bg-white p-4 space-y-3">
            <p className="text-xs font-semibold text-[#1A1A19]">মূল তথ্য (ক্যালেন্ডার অটো আপডেট হবে)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium">
                প্রথম নাম (বর / Name 1)
                <input
                  value={data.name1}
                  onChange={(e) => updateField('name1', e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm"
                />
              </label>
              <label className="text-xs font-medium">
                দ্বিতীয় নাম (কনে / Name 2)
                <input
                  value={data.name2}
                  onChange={(e) => updateField('name2', e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm"
                />
              </label>
              <label className="sm:col-span-2 text-xs font-medium">
                বিবাহ / অ্যানিভার্সারির তারিখ (ক্যালেন্ডারে হার্ট মার্ক বসবে)
                <input
                  type="date"
                  value={data.weddingDate}
                  onChange={(e) => updateField('weddingDate', e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm"
                />
              </label>
              <label className="text-xs font-medium">
                শিরোনাম (Headline)
                <input
                  value={data.headline}
                  onChange={(e) => updateField('headline', e.target.value)}
                  placeholder="যেমন: Happy anniversary"
                  className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm"
                />
              </label>
              <label className="text-xs font-medium">
                উপ-শিরোনাম (Subtitle)
                <input
                  value={data.subtitle}
                  onChange={(e) => updateField('subtitle', e.target.value)}
                  placeholder="যেমন: MARRIED / Always & Forever"
                  className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm"
                />
              </label>
            </div>
          </div>

          {/* Frame-Specific Dynamic Inputs */}
          {frameMeta.supportsHashtag && (
            <div className="border border-[#DDD9D0] bg-white p-4">
              <label className="block text-xs font-semibold text-[#1A1A19]">
                হ্যাশট্যাগ (Hashtag)
                <input
                  value={data.hashtag}
                  onChange={(e) => updateField('hashtag', e.target.value)}
                  placeholder="#TanvirAndFariha"
                  className="mt-1.5 block w-full px-3 py-2 border border-[#C5BFB3] text-sm font-normal"
                />
              </label>
            </div>
          )}

          {frameMeta.supportsMessage && (
            <div className="border border-[#DDD9D0] bg-white p-4">
              <label className="block text-xs font-semibold text-[#1A1A19]">
                শুভেচ্ছা বার্তা / মেমোরি নোট
                <textarea
                  rows={3}
                  value={data.message}
                  onChange={(e) => updateField('message', e.target.value)}
                  className="mt-1.5 block w-full px-3 py-2 border border-[#C5BFB3] text-sm font-normal"
                />
              </label>
            </div>
          )}

          {frameMeta.supportsCollage && (
            <div className="border border-[#DDD9D0] bg-white p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#1A1A19]">ডান পাশের ৪টি কোলাজ ছবি</p>
              <div className="grid grid-cols-2 gap-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="border border-[#EBE7DF] p-2 flex items-center gap-2 bg-[#FAF9F7]">
                    {data.collagePhotos[idx] ? (
                      <img src={data.collagePhotos[idx]} alt="" className="w-10 h-10 object-cover border border-[#C5BFB3] shrink-0" />
                    ) : (
                      <span className="w-10 h-10 bg-[#E7E5E4] text-[10px] grid place-items-center text-[#78716C] shrink-0">
                        #{idx + 1}
                      </span>
                    )}
                    <label className="flex-1 text-[11px] font-medium text-[#1B365D] cursor-pointer hover:underline">
                      {data.collagePhotos[idx] ? 'বদলান' : 'আপলোড'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleCollagePhoto(idx, e)}
                        className="sr-only"
                      />
                    </label>
                    {data.collagePhotos[idx] && (
                      <button
                        type="button"
                        onClick={() =>
                          setData((prev) => {
                            const next = [...prev.collagePhotos];
                            next[idx] = '';
                            return { ...prev, collagePhotos: next };
                          })
                        }
                        aria-label="মুছুন"
                        className="text-[#881337] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {frameMeta.supportsTimeline && (
            <div className="border border-[#DDD9D0] bg-white p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#1A1A19]">লাভ স্টোরি টাইমলাইন (৩টি ধাপ)</p>
              {[1, 2, 3].map((num) => {
                const lKey = `milestone${num}Label` as keyof MarriageFrameData;
                const dKey = `milestone${num}Date` as keyof MarriageFrameData;
                return (
                  <div key={num} className="grid grid-cols-2 gap-2">
                    <input
                      placeholder={`ধাপ ${num} নাম`}
                      value={String(data[lKey])}
                      onChange={(e) => updateField(lKey, e.target.value)}
                      className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs"
                    />
                    <input
                      placeholder={`তারিখ (যেমন: 20 Aug 2024)`}
                      value={String(data[dKey])}
                      onChange={(e) => updateField(dKey, e.target.value)}
                      className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {frameMeta.supportsInvite && (
            <div className="border border-[#DDD9D0] bg-white p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#1A1A19]">দাওয়াতপত্রের বিস্তারিত তথ্য</p>
              <input
                placeholder="আরবি / বাংলা দোয়া"
                value={data.blessingArabic}
                onChange={(e) => updateField('blessingArabic', e.target.value)}
                className="block w-full px-3 py-1.5 border border-[#C5BFB3] text-xs"
              />
              <input
                placeholder="অনুবাদ / কুরআন আয়াত"
                value={data.blessingTranslation}
                onChange={(e) => updateField('blessingTranslation', e.target.value)}
                className="block w-full px-3 py-1.5 border border-[#C5BFB3] text-xs"
              />
              <input
                placeholder="পিতা-মাতার নাম (MR. & MRS. ...)"
                value={data.parentsLine}
                onChange={(e) => updateField('parentsLine', e.target.value)}
                className="block w-full px-3 py-1.5 border border-[#C5BFB3] text-xs"
              />
              <input
                placeholder="আমন্ত্রণ বার্তা"
                value={data.inviteLine}
                onChange={(e) => updateField('inviteLine', e.target.value)}
                className="block w-full px-3 py-1.5 border border-[#C5BFB3] text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="প্রোগ্রাম শিরোনাম"
                  value={data.programmeTitle}
                  onChange={(e) => updateField('programmeTitle', e.target.value)}
                  className="px-3 py-1.5 border border-[#C5BFB3] text-xs"
                />
                <input
                  placeholder="সময় (যেমন: 1:30 PM)"
                  value={data.eventTime}
                  onChange={(e) => updateField('eventTime', e.target.value)}
                  className="px-3 py-1.5 border border-[#C5BFB3] text-xs"
                />
              </div>
              <input
                placeholder="ভেন্যু / স্থান"
                value={data.venue}
                onChange={(e) => updateField('venue', e.target.value)}
                className="block w-full px-3 py-1.5 border border-[#C5BFB3] text-xs"
              />
              <input
                placeholder="যোগাযোগ নম্বর"
                value={data.contact}
                onChange={(e) => updateField('contact', e.target.value)}
                className="block w-full px-3 py-1.5 border border-[#C5BFB3] text-xs"
              />
            </div>
          )}

          {/* Export Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleDownload('png')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium bg-[#881337] text-white hover:bg-[#6E0F2C] cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              PNG
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleDownload('jpeg')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              JPG
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F8F7F4] cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5" />
              A4 PDF
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium border border-[#C5BFB3] text-[#1A1A19] bg-white hover:border-[#1A1A19] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              প্রিন্ট
            </button>
          </div>
        </div>

        {/* Locked-Design Live Canvas Preview */}
        <div className="xl:col-span-7">
          <div className="border border-[#DDD9D0] bg-[#EFECE6] p-4 flex flex-col items-center">
            <p className="mb-3 text-xs font-medium text-[#57534E]">
              {frameMeta.title} — {frameMeta.subtitle} ({frameMeta.width}×{frameMeta.height}px)
            </p>
            <canvas
              ref={canvasRef}
              className="w-full max-w-[520px] h-auto shadow-lg border border-[#C5BFB3] bg-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
