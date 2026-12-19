import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  CalendarHeart,
  Download,
  FileDown,
  ImagePlus,
  LayoutGrid,
  Palette,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  analyzeUploadedDesign,
  DEFAULT_UPLOAD_DESIGN,
  renderUploadedDesign,
  UPLOAD_LAYOUT_PRESETS,
  type AnalyzedDesignTheme,
  type UploadDesignOptions,
  type UploadScrimMode,
} from './marriageUploadRenderer.ts';
import { downloadBlob, imagesToA4PdfBytes } from '../toolHelpers.ts';
import {
  CUSTOM_CANVAS_SIZES,
  CUSTOM_STYLE_PRESETS,
  DEFAULT_CUSTOM_DESIGN,
  renderCustomMarriageDesign,
  type CustomBgMode,
  type CustomBorder,
  type CustomCalendarMarker,
  type CustomCanvasSize,
  type CustomDesignOptions,
  type CustomFontStyle,
  type CustomLayout,
  type CustomMotif,
  type CustomPattern,
  type CustomPhotoShape,
} from './marriageCustomRenderer.ts';
import {
  MARRIAGE_FRAMES,
  renderMarriageFrame,
  type MarriageFrameData,
  type MarriageFrameId,
} from './marriageFrameRenderers.ts';

const STORAGE_KEY = 'renesh_marriage_frames_draft_v2';
const CUSTOM_STORAGE_KEY = 'renesh_marriage_custom_draft_v1';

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
  const [studioMode, setStudioMode] = useState<'preset' | 'custom' | 'upload'>('preset');
  const [selectedFrame, setSelectedFrame] = useState<MarriageFrameId>('butterfly-calendar');
  const [customTab, setCustomTab] = useState<'style' | 'layout' | 'content' | 'photo'>('style');
  const [uploadOpt, setUploadOpt] = useState<UploadDesignOptions>(DEFAULT_UPLOAD_DESIGN);
  const [analyzedTheme, setAnalyzedTheme] = useState<AnalyzedDesignTheme | null>(null);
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
  const [customOpt, setCustomOpt] = useState<CustomDesignOptions>(() => {
    try {
      const saved = window.localStorage.getItem(CUSTOM_STORAGE_KEY);
      if (saved) {
        return {
          ...DEFAULT_CUSTOM_DESIGN,
          ...(JSON.parse(saved) as Partial<CustomDesignOptions>),
          couplePhoto: '',
        };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_CUSTOM_DESIGN;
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

  useEffect(() => {
    try {
      const { couplePhoto: _cp, ...rest } = customOpt;
      window.localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(rest));
    } catch {
      // Ignore storage quota errors
    }
  }, [customOpt]);

  const frameMeta = useMemo(
    () => MARRIAGE_FRAMES.find((f) => f.id === selectedFrame) || MARRIAGE_FRAMES[0],
    [selectedFrame]
  );

  const activeDate =
    studioMode === 'custom'
      ? customOpt.weddingDate
      : studioMode === 'upload'
        ? uploadOpt.weddingDate
        : data.weddingDate;
  const anniversary = useMemo(() => computeAnniversaryInfo(activeDate), [activeDate]);

  function updateField<K extends keyof MarriageFrameData>(key: K, value: MarriageFrameData[K]) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

  function updateCustom<K extends keyof CustomDesignOptions>(key: K, value: CustomDesignOptions[K]) {
    setCustomOpt((prev) => ({ ...prev, [key]: value }));
  }

  function updateUpload<K extends keyof UploadDesignOptions>(key: K, value: UploadDesignOptions[K]) {
    setUploadOpt((prev) => ({ ...prev, [key]: value }));
  }

  async function handleDesignImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    const theme = await analyzeUploadedDesign(url);
    setAnalyzedTheme(theme);
    setUploadOpt((prev) => ({
      ...prev,
      designImage: url,
      designWidth: theme ? theme.width : prev.designWidth,
      designHeight: theme ? theme.height : prev.designHeight,
      titleColor: theme ? theme.recommendedTitleColor : prev.titleColor,
      nameColor: theme ? theme.recommendedTextColor : prev.nameColor,
      textColor: theme ? theme.recommendedTextColor : prev.textColor,
      accentColor: theme ? theme.accentHex : prev.accentColor,
      scrimColor: theme ? theme.recommendedScrimColor : prev.scrimColor,
      scrimOpacity: theme ? (theme.isDark ? 0.36 : 0.42) : prev.scrimOpacity,
      photoBorderColor: theme ? theme.accentHex : prev.photoBorderColor,
    }));
    event.target.value = '';
  }

  function applyAutoThemeColors() {
    if (!analyzedTheme) return;
    setUploadOpt((prev) => ({
      ...prev,
      titleColor: analyzedTheme.recommendedTitleColor,
      nameColor: analyzedTheme.recommendedTextColor,
      textColor: analyzedTheme.recommendedTextColor,
      accentColor: analyzedTheme.accentHex,
      scrimColor: analyzedTheme.recommendedScrimColor,
      scrimOpacity: analyzedTheme.isDark ? 0.36 : 0.42,
      photoBorderColor: analyzedTheme.accentHex,
    }));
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
    updateCustom('couplePhoto', url);
    updateUpload('couplePhoto', url);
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
    if (studioMode === 'custom') {
      await renderCustomMarriageDesign(canvasRef.current, customOpt);
    } else if (studioMode === 'upload') {
      await renderUploadedDesign(canvasRef.current, uploadOpt);
    } else {
      await renderMarriageFrame(canvasRef.current, selectedFrame, data);
    }
  }, [studioMode, selectedFrame, data, customOpt, uploadOpt]);

  useEffect(() => {
    void draw();
  }, [draw]);

  const exportBaseName =
    studioMode === 'custom'
      ? 'marriage-custom-design'
      : studioMode === 'upload'
        ? 'marriage-uploaded-design'
        : selectedFrame;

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
        downloadBlob(blob, `${exportBaseName}.${format === 'jpeg' ? 'jpg' : 'png'}`);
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
      downloadBlob(pdfBlob, `${exportBaseName}.pdf`);
    } finally {
      setExporting(false);
    }
  }

  function handlePrint() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const title = studioMode === 'custom' ? 'Custom Marriage Design' : frameMeta.title;
    const win = window.open('', '_blank', 'width=900,height=750');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${title}</title><style>body{margin:0;display:flex;justify-content:center;align-items:center;background:#fff}img{max-width:100%;max-height:100vh;object-fit:contain}@page{margin:5mm}</style></head><body><img src="${dataUrl}" alt="${title}" /><script>window.onload=()=>window.print()</script></body></html>`
    );
    win.document.close();
  }

  const customSizeMeta = CUSTOM_CANVAS_SIZES[customOpt.canvasSize];

  return (
    <div className="space-y-6">
      {/* Studio Mode Switcher: 9 Fixed Frames vs Custom Design */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EBE7DF]">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStudioMode('preset')}
            className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold border cursor-pointer ${
              studioMode === 'preset'
                ? 'bg-[#881337] border-[#881337] text-white'
                : 'bg-white border-[#C5BFB3] text-[#1A1A19] hover:border-[#881337]'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            ৯টি ফিক্সড ফ্রেম (Fixed Frames)
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('custom')}
            className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold border cursor-pointer ${
              studioMode === 'custom'
                ? 'bg-[#1B365D] border-[#1B365D] text-white'
                : 'bg-white border-[#C5BFB3] text-[#1A1A19] hover:border-[#1B365D]'
            }`}
          >
            <Palette className="w-4 h-4" />
            কাস্টম ডিজাইন (Custom Design)
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('upload')}
            className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold border cursor-pointer ${
              studioMode === 'upload'
                ? 'bg-[#0F766E] border-[#0F766E] text-white'
                : 'bg-white border-[#C5BFB3] text-[#1A1A19] hover:border-[#0F766E]'
            }`}
          >
            <Upload className="w-4 h-4" />
            আপলোড ডিজাইন (Auto Customize)
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (studioMode === 'custom') {
              setCustomOpt({ ...DEFAULT_CUSTOM_DESIGN, couplePhoto: customOpt.couplePhoto });
            } else if (studioMode === 'upload') {
              setUploadOpt({ ...DEFAULT_UPLOAD_DESIGN });
              setAnalyzedTheme(null);
            } else {
              setData({
                ...INITIAL_DATA,
                ...FRAME_DEFAULTS[selectedFrame],
                couplePhoto: data.couplePhoto,
                collagePhotos: data.collagePhotos,
              });
            }
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#C5BFB3] bg-white hover:border-[#1A1A19] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          ডিফল্ট রিসেট
        </button>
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

      {studioMode === 'upload' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Upload Design Auto-Customizer Controls */}
          <div className="xl:col-span-5 space-y-4">
            {/* Step 1: Upload Design Image */}
            <div className="border border-[#0F766E]/40 bg-[#F0FDFA] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#0F766E]">১. ডিজাইন ইমেজ আপলোড করুন</p>
                  <p className="text-[11px] text-[#475569]">আপলোড করলেই রঙ, কনট্রাস্ট ও সাইজ অটো সেট হবে।</p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0F766E] text-white hover:bg-[#115E59] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadOpt.designImage ? 'অন্য ডিজাইন' : 'ডিজাইন আপলোড'}
                  <input type="file" accept="image/*" onChange={handleDesignImageUpload} className="sr-only" />
                </label>
              </div>

              {analyzedTheme && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#0F766E]/20 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-[#115E59]">
                    <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: analyzedTheme.dominantHex }} />
                    <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: analyzedTheme.accentHex }} />
                    অটো থিম: {analyzedTheme.isDark ? 'Dark' : 'Light'} ({analyzedTheme.width}×{analyzedTheme.height}px)
                  </span>
                  <button
                    type="button"
                    onClick={applyAutoThemeColors}
                    className="inline-flex items-center gap-1 px-2 py-1 border border-[#0F766E]/40 bg-white text-[#0F766E] cursor-pointer hover:bg-[#CCFBF1]"
                  >
                    <Wand2 className="w-3 h-3" />
                    অটো কালার রি-সেট
                  </button>
                </div>
              )}
            </div>

            {/* Smart Layout Presets */}
            <div className="border border-[#DDD9D0] bg-white p-3.5 space-y-2">
              <p className="text-xs font-semibold text-[#1A1A19]">স্মার্ট অটো লেআউট</p>
              <div className="grid grid-cols-2 gap-2">
                {UPLOAD_LAYOUT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setUploadOpt((prev) => ({ ...prev, ...preset.patch }))}
                    className="px-2.5 py-2 text-[11px] font-medium border border-[#C5BFB3] bg-[#FAF9F7] hover:border-[#0F766E] cursor-pointer text-left"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Content & Visibility */}
            <div className="border border-[#DDD9D0] bg-white p-4 space-y-3">
              <div className="flex flex-wrap gap-x-3.5 gap-y-2 pb-2.5 border-b border-[#EBE7DF] text-[11px]">
                {([
                  ['showPhoto', 'কাপল ছবি'],
                  ['showHeadline', 'শিরোনাম'],
                  ['showNames', 'নাম'],
                  ['showSubtitle', 'উপ-শিরোনাম'],
                  ['showCalendar', 'ক্যালেন্ডার'],
                  ['showMessage', 'বার্তা'],
                  ['showVenue', 'স্থান'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={uploadOpt[key]}
                      onChange={(e) => updateUpload(key, e.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input value={uploadOpt.name1} onChange={(e) => updateUpload('name1', e.target.value)} placeholder="প্রথম নাম" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                <input value={uploadOpt.name2} onChange={(e) => updateUpload('name2', e.target.value)} placeholder="দ্বিতীয় নাম" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                <input value={uploadOpt.headline} onChange={(e) => updateUpload('headline', e.target.value)} placeholder="শিরোনাম" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                <input value={uploadOpt.subtitle} onChange={(e) => updateUpload('subtitle', e.target.value)} placeholder="উপ-শিরোনাম" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                <input type="date" value={uploadOpt.weddingDate} onChange={(e) => updateUpload('weddingDate', e.target.value)} className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                <select value={uploadOpt.fontStyle} onChange={(e) => updateUpload('fontStyle', e.target.value as CustomFontStyle)} className="px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs">
                  <option value="romantic">Romantic Script</option>
                  <option value="serif">Classic Serif</option>
                  <option value="modern">Modern Clean</option>
                  <option value="bangla">Bangla Elegant</option>
                </select>
                {uploadOpt.showMessage && (
                  <input value={uploadOpt.message} onChange={(e) => updateUpload('message', e.target.value)} placeholder="শুভেচ্ছা বার্তা" className="sm:col-span-2 px-3 py-2 border border-[#C5BFB3] text-xs" />
                )}
                {uploadOpt.showVenue && (
                  <>
                    <input value={uploadOpt.venue} onChange={(e) => updateUpload('venue', e.target.value)} placeholder="স্থান / ভেন্যু" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                    <input value={uploadOpt.eventTime} onChange={(e) => updateUpload('eventTime', e.target.value)} placeholder="সময় (7:30 PM)" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                  </>
                )}
              </div>
            </div>

            {/* Optional Couple Photo Controls */}
            {uploadOpt.showPhoto && (
              <div className="border border-[#DDD9D0] bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1A1A19]">কাপল ছবি (ওভারলে)</p>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1B365D] text-white cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" />
                    ছবি আপলোড
                    <input type="file" accept="image/*" onChange={handleCouplePhoto} className="sr-only" />
                  </label>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <label>আকার
                    <select value={uploadOpt.photoShape} onChange={(e) => updateUpload('photoShape', e.target.value as CustomPhotoShape)} className="mt-1 block w-full px-1.5 py-1 border border-[#C5BFB3] bg-white">
                      <option value="circle">Circle</option>
                      <option value="arch">Arch</option>
                      <option value="heart">Heart</option>
                      <option value="rounded">Rounded</option>
                      <option value="oval">Oval</option>
                      <option value="square">Square</option>
                    </select>
                  </label>
                  <label>সাইজ ({uploadOpt.photoSize}%)
                    <input type="range" min={18} max={62} value={uploadOpt.photoSize} onChange={(e) => updateUpload('photoSize', Number(e.target.value))} className="mt-2 block w-full" />
                  </label>
                  <label>X ({uploadOpt.photoX}%)
                    <input type="range" min={15} max={85} value={uploadOpt.photoX} onChange={(e) => updateUpload('photoX', Number(e.target.value))} className="mt-2 block w-full" />
                  </label>
                  <label>Y ({uploadOpt.photoY}%)
                    <input type="range" min={15} max={85} value={uploadOpt.photoY} onChange={(e) => updateUpload('photoY', Number(e.target.value))} className="mt-2 block w-full" />
                  </label>
                </div>
              </div>
            )}

            {/* Readability, Overlay & Fine Position Controls */}
            <div className="border border-[#DDD9D0] bg-white p-4 space-y-3">
              <p className="text-xs font-semibold text-[#1A1A19]">পজিশন, কালার ও রিডেবিলিটি</p>
              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <label>ওভারলে স্টাইল (Scrim)
                  <select value={uploadOpt.scrimMode} onChange={(e) => updateUpload('scrimMode', e.target.value as UploadScrimMode)} className="mt-1 block w-full px-2 py-1.5 border border-[#C5BFB3] bg-white">
                    <option value="none">None</option>
                    <option value="bottom">Bottom Fade</option>
                    <option value="center">Center Soft Box</option>
                    <option value="full">Full Tint</option>
                  </select>
                </label>
                <label>ওভারলে গাঢ়ত্ব ({Math.round(uploadOpt.scrimOpacity * 100)}%)
                  <input type="range" min={0} max={85} value={Math.round(uploadOpt.scrimOpacity * 100)} onChange={(e) => updateUpload('scrimOpacity', Number(e.target.value) / 100)} className="mt-2.5 block w-full" />
                </label>
                <label>শিরোনাম Y ({uploadOpt.headlineY}%)
                  <input type="range" min={8} max={90} value={uploadOpt.headlineY} onChange={(e) => updateUpload('headlineY', Number(e.target.value))} className="mt-2 block w-full" />
                </label>
                <label>নাম Y ({uploadOpt.namesY}%)
                  <input type="range" min={10} max={92} value={uploadOpt.namesY} onChange={(e) => updateUpload('namesY', Number(e.target.value))} className="mt-2 block w-full" />
                </label>
                {uploadOpt.showCalendar && (
                  <>
                    <label>ক্যালেন্ডার X ({uploadOpt.calendarX}%)
                      <input type="range" min={18} max={82} value={uploadOpt.calendarX} onChange={(e) => updateUpload('calendarX', Number(e.target.value))} className="mt-2 block w-full" />
                    </label>
                    <label>ক্যালেন্ডার Y ({uploadOpt.calendarY}%)
                      <input type="range" min={15} max={92} value={uploadOpt.calendarY} onChange={(e) => updateUpload('calendarY', Number(e.target.value))} className="mt-2 block w-full" />
                    </label>
                  </>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 text-[10px]">
                <label>শিরোনাম
                  <input type="color" value={uploadOpt.titleColor} onChange={(e) => updateUpload('titleColor', e.target.value)} className="mt-1 block h-7 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                </label>
                <label>নাম
                  <input type="color" value={uploadOpt.nameColor} onChange={(e) => updateUpload('nameColor', e.target.value)} className="mt-1 block h-7 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                </label>
                <label>অ্যাকসেন্ট
                  <input type="color" value={uploadOpt.accentColor} onChange={(e) => updateUpload('accentColor', e.target.value)} className="mt-1 block h-7 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                </label>
                <label>লেখা
                  <input type="color" value={uploadOpt.textColor} onChange={(e) => updateUpload('textColor', e.target.value)} className="mt-1 block h-7 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                </label>
              </div>
            </div>

            {/* Export Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" disabled={exporting} onClick={() => void handleDownload('png')} className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium bg-[#881337] text-white hover:bg-[#6E0F2C] cursor-pointer disabled:opacity-50">
                <Download className="w-3.5 h-3.5" /> PNG
              </button>
              <button type="button" disabled={exporting} onClick={() => void handleDownload('jpeg')} className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer disabled:opacity-50">
                <Download className="w-3.5 h-3.5" /> JPG
              </button>
              <button type="button" disabled={exporting} onClick={() => void handleDownloadPdf()} className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F8F7F4] cursor-pointer disabled:opacity-50">
                <FileDown className="w-3.5 h-3.5" /> A4 PDF
              </button>
              <button type="button" onClick={handlePrint} className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium border border-[#C5BFB3] text-[#1A1A19] bg-white hover:border-[#1A1A19] cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> প্রিন্ট
              </button>
            </div>
          </div>

          {/* Live Preview */}
          <div className="xl:col-span-7">
            <div className="border border-[#DDD9D0] bg-[#EFECE6] p-4 flex flex-col items-center">
              <p className="mb-3 text-xs font-medium text-[#57534E]">
                Upload Design Auto-Customizer ({uploadOpt.designWidth}×{uploadOpt.designHeight}px)
              </p>
              <canvas
                ref={canvasRef}
                className="w-full max-w-[520px] h-auto shadow-lg border border-[#C5BFB3] bg-white"
              />
            </div>
          </div>
        </div>
      ) : studioMode === 'preset' ? (
        <>
          {/* 9-Frame Locked Design Gallery Selector */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#1A1A19]">
              ফ্রেম নির্বাচন করুন (৯টি ফিক্সড ডিজাইন — শুধু ছবি ও লেখা পরিবর্তন হবে)
            </p>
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

          {/* Preset Editor + Live Preview */}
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
        </>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Custom Design Controls */}
          <div className="xl:col-span-5 space-y-4">
            {/* Quick Style Presets */}
            <div className="border border-[#DDD9D0] bg-white p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-[#1A1A19]">কুইক স্টাইল প্রিসেট (১ ক্লিকে থিম)</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CUSTOM_STYLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setCustomOpt((prev) => ({ ...prev, ...preset.patch }))}
                    className="flex items-center gap-2 px-2.5 py-2 text-[11px] font-medium border border-[#DDD9D0] bg-[#FAF9F7] hover:border-[#1B365D] cursor-pointer"
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatch1} 50%, ${preset.swatch2} 50%)`,
                      }}
                    />
                    <span className="truncate">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Control Sub-Tabs */}
            <div className="grid grid-cols-4 border border-[#DDD9D0] bg-white divide-x divide-[#EBE7DF]">
              {([
                { id: 'style', label: 'রঙ ও থিম' },
                { id: 'layout', label: 'লেআউট ও ফন্ট' },
                { id: 'content', label: 'লেখা ও ক্যালেন্ডার' },
                { id: 'photo', label: 'ছবি ও ফ্রেম' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCustomTab(tab.id)}
                  className={`py-2.5 px-1 text-[11px] font-semibold cursor-pointer ${
                    customTab === tab.id ? 'bg-[#1B365D] text-white' : 'text-[#57534E] hover:bg-[#F8F7F4]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab 1: Style / Background / Border / Motifs */}
            {customTab === 'style' && (
              <div className="border border-[#DDD9D0] bg-white p-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    ব্যাকগ্রাউন্ড স্টাইল
                    <select
                      value={customOpt.bgMode}
                      onChange={(e) => updateCustom('bgMode', e.target.value as CustomBgMode)}
                      className="mt-1 block w-full px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs"
                    >
                      <option value="solid">Solid Color</option>
                      <option value="linear">Vertical Gradient</option>
                      <option value="diagonal">Diagonal Gradient</option>
                      <option value="radial">Radial Glow</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium">
                    প্যাটার্ন ওভারলে
                    <select
                      value={customOpt.pattern}
                      onChange={(e) => updateCustom('pattern', e.target.value as CustomPattern)}
                      className="mt-1 block w-full px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs"
                    >
                      <option value="none">কোনোটি নয় (None)</option>
                      <option value="linen">Soft Linen</option>
                      <option value="dots">Polka Dots</option>
                      <option value="stripes">Diagonal Stripes</option>
                      <option value="sparkles">Stars & Sparkles</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    রঙ ১ (Primary BG)
                    <input
                      type="color"
                      value={customOpt.bgColor1}
                      onChange={(e) => updateCustom('bgColor1', e.target.value)}
                      className="mt-1 block h-9 w-full border border-[#C5BFB3] p-0.5 bg-white cursor-pointer"
                    />
                  </label>
                  <label className="text-xs font-medium">
                    রঙ ২ (Secondary BG)
                    <input
                      type="color"
                      value={customOpt.bgColor2}
                      onChange={(e) => updateCustom('bgColor2', e.target.value)}
                      className="mt-1 block h-9 w-full border border-[#C5BFB3] p-0.5 bg-white cursor-pointer"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    বর্ডার স্টাইল
                    <select
                      value={customOpt.border}
                      onChange={(e) => updateCustom('border', e.target.value as CustomBorder)}
                      className="mt-1 block w-full px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs"
                    >
                      <option value="none">বর্ডার নেই</option>
                      <option value="single">Single Line</option>
                      <option value="double">Double Classic</option>
                      <option value="ornate">Ornate Corners</option>
                      <option value="dashed">Dashed Vintage</option>
                      <option value="scalloped">Scalloped Plate</option>
                      <option value="mat">Thick Frame Mat</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium">
                    ডেকোরেটিভ মোটিফ
                    <select
                      value={customOpt.motif}
                      onChange={(e) => updateCustom('motif', e.target.value as CustomMotif)}
                      className="mt-1 block w-full px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs"
                    >
                      <option value="none">কোনোটি নয়</option>
                      <option value="flowers">Corner Flowers</option>
                      <option value="butterflies">Butterflies</option>
                      <option value="hearts">Floating Hearts</option>
                      <option value="gold-foil">Gold Foil Flakes</option>
                      <option value="lovebirds">Lovebirds</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    বর্ডার রঙ
                    <input
                      type="color"
                      value={customOpt.borderColor}
                      onChange={(e) => updateCustom('borderColor', e.target.value)}
                      className="mt-1 block h-9 w-full border border-[#C5BFB3] p-0.5 bg-white cursor-pointer"
                    />
                  </label>
                  <label className="text-xs font-medium">
                    বর্ডার পুরুত্ব ({customOpt.borderWidth}px)
                    <input
                      type="range"
                      min={1}
                      max={14}
                      value={customOpt.borderWidth}
                      onChange={(e) => updateCustom('borderWidth', Number(e.target.value))}
                      className="mt-3 block w-full"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Tab 2: Layout, Canvas Size & Typography */}
            {customTab === 'layout' && (
              <div className="border border-[#DDD9D0] bg-white p-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    ক্যানভাস সাইজ
                    <select
                      value={customOpt.canvasSize}
                      onChange={(e) => updateCustom('canvasSize', e.target.value as CustomCanvasSize)}
                      className="mt-1 block w-full px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs"
                    >
                      {Object.entries(CUSTOM_CANVAS_SIZES).map(([key, meta]) => (
                        <option key={key} value={key}>{meta.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-medium">
                    লেআউট স্টাইল
                    <select
                      value={customOpt.layout}
                      onChange={(e) => updateCustom('layout', e.target.value as CustomLayout)}
                      className="mt-1 block w-full px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs"
                    >
                      <option value="classic">Classic Center</option>
                      <option value="top-photo">Top Wide Photo</option>
                      <option value="split-left">Photo Left / Text Right</option>
                      <option value="split-right">Text Left / Photo Right</option>
                      <option value="overlay">Full-Bleed Overlay</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    ফন্ট স্টাইল (Typography)
                    <select
                      value={customOpt.fontStyle}
                      onChange={(e) => updateCustom('fontStyle', e.target.value as CustomFontStyle)}
                      className="mt-1 block w-full px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs"
                    >
                      <option value="romantic">Romantic Script</option>
                      <option value="serif">Classic Serif</option>
                      <option value="modern">Modern Clean</option>
                      <option value="bangla">Bangla Elegant</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium">
                    ক্যালেন্ডার হার্ট স্টাইল
                    <select
                      value={customOpt.calendarMarker}
                      onChange={(e) => updateCustom('calendarMarker', e.target.value as CustomCalendarMarker)}
                      className="mt-1 block w-full px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs"
                    >
                      <option value="red-heart">Red Heart</option>
                      <option value="pink-heart">Pink Heart</option>
                      <option value="gold-heart">Gold Heart</option>
                      <option value="outline-heart">Outline Heart</option>
                      <option value="circle">Circle Badge</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <label className="text-[11px] font-medium">
                    শিরোনাম রঙ
                    <input type="color" value={customOpt.titleColor} onChange={(e) => updateCustom('titleColor', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                  </label>
                  <label className="text-[11px] font-medium">
                    নামের রঙ
                    <input type="color" value={customOpt.nameColor} onChange={(e) => updateCustom('nameColor', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                  </label>
                  <label className="text-[11px] font-medium">
                    অ্যাকসেন্ট রঙ
                    <input type="color" value={customOpt.accentColor} onChange={(e) => updateCustom('accentColor', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                  </label>
                  <label className="text-[11px] font-medium">
                    লেখার রঙ
                    <input type="color" value={customOpt.textColor} onChange={(e) => updateCustom('textColor', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    শিরোনাম সাইজ ({customOpt.titleSize}px)
                    <input type="range" min={30} max={92} value={customOpt.titleSize} onChange={(e) => updateCustom('titleSize', Number(e.target.value))} className="mt-2 block w-full" />
                  </label>
                  <label className="text-xs font-medium">
                    নামের সাইজ ({customOpt.nameSize}px)
                    <input type="range" min={32} max={96} value={customOpt.nameSize} onChange={(e) => updateCustom('nameSize', Number(e.target.value))} className="mt-2 block w-full" />
                  </label>
                </div>
              </div>
            )}

            {/* Tab 3: Content & Visibility Toggles */}
            {customTab === 'content' && (
              <div className="border border-[#DDD9D0] bg-white p-4 space-y-3">
                <div className="flex flex-wrap gap-x-4 gap-y-2 pb-3 border-b border-[#EBE7DF] text-[11px]">
                  {([
                    ['showBlessing', 'দোয়া'],
                    ['showHeadline', 'শিরোনাম'],
                    ['showNames', 'নাম'],
                    ['showSubtitle', 'উপ-শিরোনাম'],
                    ['showCalendar', 'ক্যালেন্ডার'],
                    ['showMessage', 'বার্তা'],
                    ['showHashtag', 'হ্যাশট্যাগ'],
                    ['showVenue', 'স্থান ও সময়'],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customOpt[key]}
                        onChange={(e) => updateCustom(key, e.target.checked)}
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input value={customOpt.blessing} onChange={(e) => updateCustom('blessing', e.target.value)} placeholder="উপরের দোয়া / হেডার" className="sm:col-span-2 px-3 py-2 border border-[#C5BFB3] text-xs" />
                  <input value={customOpt.name1} onChange={(e) => updateCustom('name1', e.target.value)} placeholder="প্রথম নাম" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                  <input value={customOpt.name2} onChange={(e) => updateCustom('name2', e.target.value)} placeholder="দ্বিতীয় নাম" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                  <input value={customOpt.headline} onChange={(e) => updateCustom('headline', e.target.value)} placeholder="শিরোনাম" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                  <input value={customOpt.subtitle} onChange={(e) => updateCustom('subtitle', e.target.value)} placeholder="উপ-শিরোনাম" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                  <input type="date" value={customOpt.weddingDate} onChange={(e) => updateCustom('weddingDate', e.target.value)} className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                  <input value={customOpt.hashtag} onChange={(e) => updateCustom('hashtag', e.target.value)} placeholder="#Hashtag" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                  <input value={customOpt.venue} onChange={(e) => updateCustom('venue', e.target.value)} placeholder="ভেন্যু / স্থান" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                  <input value={customOpt.eventTime} onChange={(e) => updateCustom('eventTime', e.target.value)} placeholder="সময় (7:30 PM)" className="px-3 py-2 border border-[#C5BFB3] text-xs" />
                  <textarea rows={2} value={customOpt.message} onChange={(e) => updateCustom('message', e.target.value)} placeholder="শুভেচ্ছা বার্তা..." className="sm:col-span-2 px-3 py-2 border border-[#C5BFB3] text-xs" />
                </div>
              </div>
            )}

            {/* Tab 4: Photo & Frame Shape */}
            {customTab === 'photo' && (
              <div className="border border-[#DDD9D0] bg-white p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1A1A19]">কাপল ছবি</p>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1B365D] text-white cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      ছবি আপলোড
                      <input type="file" accept="image/*" onChange={handleCouplePhoto} className="sr-only" />
                    </label>
                    {customOpt.couplePhoto && (
                      <button
                        type="button"
                        onClick={() => updateCustom('couplePhoto', '')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#881337]/40 text-[#881337] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        মুছুন
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    ছবির ফ্রেম আকার
                    <select
                      value={customOpt.photoShape}
                      onChange={(e) => updateCustom('photoShape', e.target.value as CustomPhotoShape)}
                      className="mt-1 block w-full px-2.5 py-2 border border-[#C5BFB3] bg-white text-xs"
                    >
                      <option value="arch">Arch (খিলান)</option>
                      <option value="circle">Circle (গোল)</option>
                      <option value="heart">Heart (হার্ট)</option>
                      <option value="oval">Oval (ডিম্বাকার)</option>
                      <option value="rounded">Rounded (গোল কোণা)</option>
                      <option value="square">Square (চারকোনা)</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium">
                    ফ্রেম বর্ডার রঙ
                    <input
                      type="color"
                      value={customOpt.photoBorderColor}
                      onChange={(e) => updateCustom('photoBorderColor', e.target.value)}
                      className="mt-1 block h-9 w-full border border-[#C5BFB3] p-0.5 bg-white cursor-pointer"
                    />
                  </label>
                </div>

                <label className="block text-xs font-medium">
                  ফ্রেম বর্ডার পুরুত্ব ({customOpt.photoBorderWidth}px)
                  <input type="range" min={0} max={20} value={customOpt.photoBorderWidth} onChange={(e) => updateCustom('photoBorderWidth', Number(e.target.value))} className="mt-1.5 block w-full" />
                </label>

                <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[#EBE7DF]">
                  <label className="text-[11px] text-[#57534E]">
                    জুম ({customOpt.photoZoom.toFixed(1)}x)
                    <input type="range" min={1} max={2.6} step={0.1} value={customOpt.photoZoom} onChange={(e) => updateCustom('photoZoom', Number(e.target.value))} className="mt-1.5 block w-full" />
                  </label>
                  <label className="text-[11px] text-[#57534E]">
                    ডান-বাম ({customOpt.photoOffsetX})
                    <input type="range" min={-120} max={120} step={2} value={customOpt.photoOffsetX} onChange={(e) => updateCustom('photoOffsetX', Number(e.target.value))} className="mt-1.5 block w-full" />
                  </label>
                  <label className="text-[11px] text-[#57534E]">
                    উপর-নিচ ({customOpt.photoOffsetY})
                    <input type="range" min={-120} max={120} step={2} value={customOpt.photoOffsetY} onChange={(e) => updateCustom('photoOffsetY', Number(e.target.value))} className="mt-1.5 block w-full" />
                  </label>
                </div>
              </div>
            )}

            {/* Export Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" disabled={exporting} onClick={() => void handleDownload('png')} className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium bg-[#881337] text-white hover:bg-[#6E0F2C] cursor-pointer disabled:opacity-50">
                <Download className="w-3.5 h-3.5" /> PNG
              </button>
              <button type="button" disabled={exporting} onClick={() => void handleDownload('jpeg')} className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer disabled:opacity-50">
                <Download className="w-3.5 h-3.5" /> JPG
              </button>
              <button type="button" disabled={exporting} onClick={() => void handleDownloadPdf()} className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F8F7F4] cursor-pointer disabled:opacity-50">
                <FileDown className="w-3.5 h-3.5" /> A4 PDF
              </button>
              <button type="button" onClick={handlePrint} className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium border border-[#C5BFB3] text-[#1A1A19] bg-white hover:border-[#1A1A19] cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> প্রিন্ট
              </button>
            </div>
          </div>

          {/* Custom Design Live Canvas Preview */}
          <div className="xl:col-span-7">
            <div className="border border-[#DDD9D0] bg-[#EFECE6] p-4 flex flex-col items-center">
              <p className="mb-3 text-xs font-medium text-[#57534E]">
                Custom Design — {customSizeMeta.label} ({customSizeMeta.w}×{customSizeMeta.h}px)
              </p>
              <canvas
                ref={canvasRef}
                className="w-full max-w-[520px] h-auto shadow-lg border border-[#C5BFB3] bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
