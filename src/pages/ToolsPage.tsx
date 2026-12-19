import { useEffect, useMemo, useState } from 'react';
import { fetchPublicTools } from '../client/api.ts';
import { ToolIcon } from '../components/tools/toolIcons.tsx';
import { CalculatorsEngine } from '../components/tools/engines/CalculatorsEngine.tsx';
import { IdAndDocScannerEngine } from '../components/tools/engines/IdAndDocScannerEngine.tsx';
import { ImageEditorEngine } from '../components/tools/engines/ImageEditorEngine.tsx';
import { PdfSuiteEngine } from '../components/tools/engines/PdfSuiteEngine.tsx';
import { PhotoStudioEngine } from '../components/tools/engines/PhotoStudioEngine.tsx';
import { QrBarcodeSignEngine } from '../components/tools/engines/QrBarcodeSignEngine.tsx';
import { VoterSlipEngine } from '../components/tools/engines/VoterSlipEngine.tsx';
import type { ToolItem } from '../shared/types.ts';

const ID_AND_DOC_TOOLS = new Set(['id-card-pdf', 'passport-pdf', 'nid-joiner', 'a4-doc-scan']);
const PHOTO_TOOLS = new Set([
  'ai-passport-maker', 'passport-photo', 'ai-joint-photo', 'joint-photo',
  'photo-sheet', 'teletalk-resizer', 'visa-photo', 'photo-name-date',
]);
const IMAGE_TOOLS = new Set([
  'bg-remover', 'sig-remover', 'image-crop', 'image-enhancer',
  'image-compressor', 'image-converter', 'heic-converter', 'video-copyright',
]);
const PDF_TOOLS = new Set(['img-to-pdf', 'multi-img-pdf', 'pdf-to-image', 'pdf-merge-split', 'pdf-compressor']);
const QR_TOOLS = new Set(['qr-generator', 'barcode-generator', 'code-scanner', 'bangla-sign', 'sig-pad']);
const CALCULATOR_TOOLS = new Set([
  'age-calculator', 'currency-converter', 'date-to-words', 'date-converter',
  'bengali-calendar', 'unit-converter', 'land-calculator', 'property-calc',
  'photocopy-cost', 'digital-tasbih',
]);

function ToolRunner({ tool }: { tool: ToolItem }) {
  if (tool.toolType === 'external' && tool.externalUrl) {
    return (
      <a
        href={tool.externalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[42px] items-center px-5 py-2 text-sm font-medium bg-[#1B365D] text-white hover:bg-[#132744]"
      >
        টুলটি খুলুন
      </a>
    );
  }
  if (ID_AND_DOC_TOOLS.has(tool.slug)) return <IdAndDocScannerEngine slug={tool.slug} />;
  if (PHOTO_TOOLS.has(tool.slug)) return <PhotoStudioEngine slug={tool.slug} />;
  if (IMAGE_TOOLS.has(tool.slug)) return <ImageEditorEngine slug={tool.slug} />;
  if (PDF_TOOLS.has(tool.slug)) return <PdfSuiteEngine slug={tool.slug} />;
  if (QR_TOOLS.has(tool.slug)) return <QrBarcodeSignEngine slug={tool.slug} />;
  if (CALCULATOR_TOOLS.has(tool.slug)) return <CalculatorsEngine slug={tool.slug} />;
  if (tool.slug === 'voter-slip') return <VoterSlipEngine />;
  return <DocumentToolsEngine tool={tool} />;
}

function DocumentToolsEngine({ tool }: { tool: ToolItem }) {
  const [title, setTitle] = useState(tool.title);
  const [person, setPerson] = useState('');
  const [details, setDetails] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  function printDocument() {
    const escapeHtml = (value: string) =>
      value.replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
      })[char] || char);
    const content = details
      .split('\n')
      .map((line) => `<p>${escapeHtml(line) || '&nbsp;'}</p>`)
      .join('');
    const metadata = [person, date].filter(Boolean).map(escapeHtml).join(' · ');
    const html = `<article><h1>${escapeHtml(title)}</h1><p>${metadata}</p><hr>${content}</article>`;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>body{font-family:Arial,sans-serif;margin:20mm;color:#111;line-height:1.6}h1{text-align:center;font-size:22px}hr{margin:24px 0}@page{size:A4;margin:16mm}</style></head><body>${html}<script>window.onload=()=>window.print()</script></body></html>`);
    win.document.close();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#57534E]">{tool.description || 'তথ্য পূরণ করে একটি প্রিন্ট-উপযোগী ডকুমেন্ট তৈরি করুন।'}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-xs font-medium">
          ডকুমেন্টের শিরোনাম
          <input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] bg-white text-sm" />
        </label>
        <label className="text-xs font-medium">
          নাম / প্রতিষ্ঠানের নাম
          <input value={person} onChange={(event) => setPerson(event.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] bg-white text-sm" />
        </label>
        <label className="text-xs font-medium">
          তারিখ
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] bg-white text-sm" />
        </label>
      </div>
      <label className="block text-xs font-medium">
        ডকুমেন্টের বিবরণ
        <textarea
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          rows={8}
          placeholder="প্রয়োজনীয় তথ্য লিখুন; প্রতিটি নতুন লাইনে আলাদা অনুচ্ছেদ হবে।"
          className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] bg-white text-sm"
        />
      </label>
      <button type="button" onClick={printDocument} className="min-h-[42px] px-5 py-2 text-sm font-medium bg-[#1B365D] text-white hover:bg-[#132744]">
        প্রিন্ট / PDF হিসেবে সংরক্ষণ
      </button>
    </div>
  );
}

export function ToolsPage() {
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('সব টুল');
  const [selectedTool, setSelectedTool] = useState<ToolItem | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicTools()
      .then((items) => {
        if (active) setTools(items);
      })
      .catch(() => {
        if (active) setError('টুলগুলো লোড করা যায়নি। অনুগ্রহ করে পেজটি রিলোড করুন।');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const categories = useMemo(
    () => ['সব টুল', ...Array.from(new Set(tools.map((tool) => tool.category)))],
    [tools]
  );
  const filteredTools = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return tools.filter((tool) => {
      const inCategory = category === 'সব টুল' || tool.category === category;
      const matchesQuery =
        !normalizedQuery ||
        `${tool.title} ${tool.description} ${tool.category} ${tool.slug}`
          .toLocaleLowerCase()
          .includes(normalizedQuery);
      return inCategory && matchesQuery;
    });
  }, [tools, query, category]);
  const groupedTools = useMemo(() => {
    const groups = new Map<string, ToolItem[]>();
    for (const tool of filteredTools) {
      const group = groups.get(tool.sectionName) || [];
      group.push(tool);
      groups.set(tool.sectionName, group);
    }
    return Array.from(groups.entries());
  }, [filteredTools]);

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <header className="max-w-3xl">
        <p className="text-xs font-medium tracking-wider text-[#57534E]">অনলাইন ইউটিলিটি</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-tight">সব টুলস, এক জায়গায়</h1>
        <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#57534E]">
          ছবি, পরিচয়পত্র, PDF, হিসাব ও দৈনন্দিন অফিসের কাজের জন্য বিনামূল্যের ব্রাউজার-ভিত্তিক টুল।
          প্রকাশিত টুল ও বিভাগ অ্যাডমিন ড্যাশবোর্ড থেকে পরিচালিত হয়।
        </p>
      </header>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
        <label className="sr-only" htmlFor="tool-search">টুল খুঁজুন</label>
        <input
          id="tool-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="টুলের নাম বা কাজ লিখে খুঁজুন..."
          className="min-h-[46px] px-4 border border-[#C5BFB3] bg-white text-sm focus:border-[#1B365D] focus:outline-none"
        />
        <label className="sr-only" htmlFor="tool-category">টুলের বিভাগ</label>
        <select
          id="tool-category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="min-h-[46px] px-4 border border-[#C5BFB3] bg-white text-sm"
        >
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>

      {error && <p role="alert" className="mt-6 border border-[#881337]/30 bg-[#FDF2F4] p-4 text-sm text-[#881337]">{error}</p>}
      {loading ? (
        <p className="mt-8 text-sm text-[#57534E]">টুল লোড হচ্ছে...</p>
      ) : selectedTool ? (
        <section className="mt-8 bg-white border border-[#DDD9D0]">
          <div className="p-5 sm:p-7 border-b border-[#DDD9D0]">
            <button type="button" onClick={() => setSelectedTool(null)} className="text-xs font-medium text-[#1B365D] hover:underline">
              ← সব টুলে ফিরুন
            </button>
            <div className="mt-5 flex items-start gap-4">
              <span className="grid place-items-center w-12 h-12 shrink-0" style={{ backgroundColor: `${selectedTool.accentColor}16`, color: selectedTool.accentColor }}>
                <ToolIcon name={selectedTool.icon} className="w-6 h-6" />
              </span>
              <div>
                <p className="text-xs text-[#57534E]">{selectedTool.category}</p>
                <h2 className="mt-1 font-serif text-2xl font-medium">{selectedTool.title}</h2>
                <p className="mt-2 text-sm text-[#57534E]">{selectedTool.description}</p>
              </div>
            </div>
          </div>
          <div className="p-5 sm:p-7">
            <ToolRunner tool={selectedTool} />
          </div>
        </section>
      ) : (
        <div className="mt-10 space-y-12">
          {groupedTools.map(([section, items]) => (
            <section key={section} aria-label={section}>
              <div className="flex items-end justify-between gap-4 pb-3 border-b border-[#DDD9D0]">
                <h2 className="font-serif text-2xl font-medium">{section}</h2>
                <span className="text-xs text-[#57534E]">{items.length}টি টুল</span>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setSelectedTool(tool)}
                    className="group min-h-[132px] p-4 text-left bg-white border border-[#DDD9D0] hover:border-[#1B365D] hover:shadow-sm transition-all"
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="grid place-items-center w-10 h-10 shrink-0" style={{ backgroundColor: `${tool.accentColor}16`, color: tool.accentColor }}>
                          <ToolIcon name={tool.icon} />
                        </span>
                        <span className="font-medium text-sm text-[#1A1A19]">{tool.title}</span>
                      </span>
                      {tool.badge && <span className="shrink-0 text-[10px] uppercase tracking-wide text-[#57534E]">{tool.badge}</span>}
                    </span>
                    <span className="mt-3 block text-xs leading-relaxed text-[#57534E] line-clamp-2">{tool.description}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
          {filteredTools.length === 0 && <p className="border border-[#DDD9D0] bg-white p-8 text-center text-sm text-[#57534E]">কোনো টুল পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।</p>}
        </div>
      )}
    </main>
  );
}
