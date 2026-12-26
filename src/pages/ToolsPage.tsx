import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ExternalLink, Eye, EyeOff, Globe, Lock, LogOut, User, Wrench, X } from 'lucide-react';
import {
  ApiError,
  fetchPublicOnlineServices,
  fetchPublicTools,
  fetchToolAuthStatus,
  loginToolAccess,
  logoutToolAccess,
} from '../client/api.ts';
import { ToolIcon } from '../components/tools/toolIcons.tsx';
import { CalculatorsEngine } from '../components/tools/engines/CalculatorsEngine.tsx';
import { CvBuilderEngine } from '../components/tools/engines/CvBuilderEngine.tsx';
import { HeightWeightEngine } from '../components/tools/engines/HeightWeightEngine.tsx';
import { IdAndDocScannerEngine } from '../components/tools/engines/IdAndDocScannerEngine.tsx';
import { ImageEditorEngine } from '../components/tools/engines/ImageEditorEngine.tsx';
import { InvoiceMakerEngine } from '../components/tools/engines/InvoiceMakerEngine.tsx';
import { MarriageMemoriesEngine } from '../components/tools/engines/MarriageMemoriesEngine.tsx';
import { PdfSuiteEngine } from '../components/tools/engines/PdfSuiteEngine.tsx';
import { PhotoStudioEngine } from '../components/tools/engines/PhotoStudioEngine.tsx';
import { PoliceGdWritingEngine } from '../components/tools/engines/PoliceGdWritingEngine.tsx';
import { QrBarcodeSignEngine } from '../components/tools/engines/QrBarcodeSignEngine.tsx';
import { VoterSlipEngine } from '../components/tools/engines/VoterSlipEngine.tsx';
import type { OnlineServiceItem, ToolItem } from '../shared/types.ts';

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
  if (tool.slug === 'cv-builder') return <CvBuilderEngine />;
  if (tool.slug === 'invoice-maker' || tool.slug === 'cash-memo') return <InvoiceMakerEngine />;
  if (tool.slug === 'height-weight-measurement') return <HeightWeightEngine />;
  if (tool.slug === 'marriage-memories') return <MarriageMemoriesEngine />;
  if (tool.slug === 'police-gd-writing') return <PoliceGdWritingEngine />;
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

const TOOL_TOKEN_KEY = 'renesh_tool_access_token';
const TOOL_USER_KEY = 'renesh_tool_access_user';

export function ToolsPage() {
  const [activeView, setActiveView] = useState<'tools' | 'onlineServices'>('tools');
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [onlineServices, setOnlineServices] = useState<OnlineServiceItem[]>([]);
  const [onlineCategory, setOnlineCategory] = useState('সব সেবা');
  const [onlineQuery, setOnlineQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('সব টুল');
  const [selectedTool, setSelectedTool] = useState<ToolItem | null>(null);

  // Tool access authentication state
  const [toolToken, setToolToken] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(TOOL_TOKEN_KEY);
    } catch {
      return null;
    }
  });
  const [toolUsername, setToolUsername] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(TOOL_USER_KEY);
    } catch {
      return null;
    }
  });
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login popup state
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [pendingTool, setPendingTool] = useState<ToolItem | null>(null);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const usernameInputRef = useRef<HTMLInputElement>(null);

  const clearToolSession = useCallback(() => {
    setToolToken(null);
    setToolUsername(null);
    setIsAuthorized(false);
    setSelectedTool(null);
    try {
      window.localStorage.removeItem(TOOL_TOKEN_KEY);
      window.localStorage.removeItem(TOOL_USER_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const verifySession = useCallback(async (tokenToCheck: string | null) => {
    if (!tokenToCheck) {
      setIsAuthorized(false);
      setToolUsername(null);
      setCheckingAuth(false);
      return false;
    }
    try {
      const status = await fetchToolAuthStatus(tokenToCheck);
      if (status.authenticated && status.username) {
        setIsAuthorized(true);
        setToolUsername(status.username);
        try {
          window.localStorage.setItem(TOOL_USER_KEY, status.username);
        } catch {
          // Ignore storage errors
        }
        return true;
      }
      clearToolSession();
      return false;
    } catch {
      clearToolSession();
      return false;
    } finally {
      setCheckingAuth(false);
    }
  }, [clearToolSession]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchPublicTools(), fetchPublicOnlineServices().catch(() => [])])
      .then(([items, govServices]) => {
        if (active) {
          setTools(items);
          setOnlineServices(govServices);
        }
      })
      .catch(() => {
        if (active) setError('টুলগুলো লোড করা যায়নি। অনুগ্রহ করে পেজটি রিলোড করুন।');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    void verifySession(toolToken);
  }, [toolToken, verifySession]);

  useEffect(() => {
    if (!loginModalOpen) return;
    const timer = window.setTimeout(() => usernameInputRef.current?.focus(), 50);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loginSubmitting) {
        setLoginModalOpen(false);
        setPendingTool(null);
        setLoginError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [loginModalOpen, loginSubmitting]);

  function handleToolClick(tool: ToolItem) {
    if (!isAuthorized) {
      setPendingTool(tool);
      setLoginError('');
      setLoginPass('');
      setLoginModalOpen(true);
      return;
    }
    setSelectedTool(tool);
  }

  function openLoginPopup() {
    setPendingTool(null);
    setLoginError('');
    setLoginPass('');
    setLoginModalOpen(true);
  }

  function closeLoginPopup() {
    if (loginSubmitting) return;
    setLoginModalOpen(false);
    setPendingTool(null);
    setLoginError('');
  }

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedUser = loginUser.trim();
    if (!trimmedUser || !loginPass) {
      setLoginError('অনুগ্রহ করে ইউজারনেম ও পাসওয়ার্ড দিন।');
      return;
    }
    setLoginSubmitting(true);
    setLoginError('');
    try {
      const result = await loginToolAccess({ username: trimmedUser, password: loginPass });
      setToolToken(result.token);
      setToolUsername(result.username);
      setIsAuthorized(true);
      try {
        window.localStorage.setItem(TOOL_TOKEN_KEY, result.token);
        window.localStorage.setItem(TOOL_USER_KEY, result.username);
      } catch {
        // Ignore storage errors
      }
      const nextTool = pendingTool;
      setLoginModalOpen(false);
      setPendingTool(null);
      setLoginPass('');
      if (nextTool) {
        setSelectedTool(nextTool);
      }
    } catch (err) {
      setLoginError(err instanceof ApiError ? err.message : 'লগইন করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setLoginSubmitting(false);
    }
  }

  async function handleToolLogout() {
    if (toolToken) {
      try {
        await logoutToolAccess(toolToken);
      } catch {
        // Ignore network errors during logout
      }
    }
    clearToolSession();
  }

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

  const onlineCategories = useMemo(
    () => ['সব সেবা', ...Array.from(new Set(onlineServices.map((s) => s.category)))],
    [onlineServices]
  );
  const filteredOnlineServices = useMemo(() => {
    const needle = onlineQuery.trim().toLocaleLowerCase();
    return onlineServices.filter((s) => {
      const inCat = onlineCategory === 'সব সেবা' || s.category === onlineCategory;
      const matches =
        !needle ||
        `${s.title} ${s.category} ${s.description} ${s.url}`.toLocaleLowerCase().includes(needle);
      return inCat && matches;
    });
  }, [onlineServices, onlineCategory, onlineQuery]);
  const groupedOnlineServices = useMemo(() => {
    const groups = new Map<string, OnlineServiceItem[]>();
    for (const item of filteredOnlineServices) {
      const group = groups.get(item.category) || [];
      group.push(item);
      groups.set(item.category, group);
    }
    return Array.from(groups.entries());
  }, [filteredOnlineServices]);

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wider text-[#57534E]">অনলাইন ইউটিলিটি</p>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-tight">সব টুলস, এক জায়গায়</h1>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#57534E]">
            ছবি, পরিচয়পত্র, PDF, হিসাব ও দৈনন্দিন অফিসের কাজের জন্য ব্রাউজার-ভিত্তিক টুল।
            টুল ব্যবহার করতে অনুমোদিত ইউজারনেম ও পাসওয়ার্ড দিয়ে প্রবেশ করুন।
          </p>
        </div>

        <div className="shrink-0">
          {checkingAuth ? (
            <div className="text-xs text-[#57534E] px-3 py-2 border border-[#DDD9D0] bg-white">
              অ্যাক্সেস যাচাই হচ্ছে...
            </div>
          ) : isAuthorized ? (
            <div className="flex items-center gap-3 px-4 py-2.5 border border-[#14532D]/30 bg-[#F2F9F4] text-xs text-[#14532D]">
              <User className="w-4 h-4 shrink-0" />
              <span className="font-medium">{toolUsername}</span>
              <button
                type="button"
                onClick={() => void handleToolLogout()}
                className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 border border-[#14532D]/30 bg-white text-[#1A1A19] hover:bg-[#F8F7F4] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                লগ আউট
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={openLoginPopup}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              ইউজার লগইন
            </button>
          )}
        </div>
      </header>

      {/* View Switcher: Tools vs Online Service (Bangladesh Govt Portals) */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#DDD9D0] pb-4">
        <button
          type="button"
          onClick={() => setActiveView('tools')}
          className={`inline-flex items-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold border cursor-pointer transition-colors ${
            activeView === 'tools'
              ? 'bg-[#1B365D] border-[#1B365D] text-white'
              : 'bg-white border-[#C5BFB3] text-[#1A1A19] hover:border-[#1B365D]'
          }`}
        >
          <Wrench className="w-4 h-4" />
          সব টুলস ({tools.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView('onlineServices');
            setSelectedTool(null);
          }}
          className={`inline-flex items-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold border cursor-pointer transition-colors ${
            activeView === 'onlineServices'
              ? 'bg-[#0F766E] border-[#0F766E] text-white'
              : 'bg-white border-[#C5BFB3] text-[#1A1A19] hover:border-[#0F766E]'
          }`}
        >
          <Globe className="w-4 h-4" />
          Online Service ({onlineServices.length})
        </button>
      </div>

      {activeView === 'onlineServices' ? (
        <div className="mt-6 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
            <label className="sr-only" htmlFor="online-service-search">সরকারি সেবা খুঁজুন</label>
            <input
              id="online-service-search"
              type="search"
              value={onlineQuery}
              onChange={(event) => setOnlineQuery(event.target.value)}
              placeholder="সরকারি সাইটের নাম বা সেবা লিখুন (যেমন: NID, পাসপোর্ট, ভূমি, ফলাফল)..."
              className="min-h-[46px] px-4 border border-[#C5BFB3] bg-white text-sm focus:border-[#0F766E] focus:outline-none"
            />
            <label className="sr-only" htmlFor="online-service-category">সেবার বিভাগ</label>
            <select
              id="online-service-category"
              value={onlineCategory}
              onChange={(event) => setOnlineCategory(event.target.value)}
              className="min-h-[46px] px-4 border border-[#C5BFB3] bg-white text-sm"
            >
              {onlineCategories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>

          {groupedOnlineServices.map(([cat, items]) => (
            <section key={cat} aria-label={cat}>
              <div className="flex items-end justify-between gap-4 pb-3 border-b border-[#DDD9D0]">
                <h2 className="font-serif text-2xl font-medium">{cat}</h2>
                <span className="text-xs text-[#57534E]">{items.length}টি পোর্টাল</span>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((service) => (
                  <a
                    key={service.id}
                    href={service.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group min-h-[126px] p-4 text-left bg-white border border-[#DDD9D0] hover:border-[#0F766E] hover:shadow-sm transition-all flex flex-col justify-between"
                  >
                    <div>
                      <span className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-3 min-w-0">
                          <span
                            className="grid place-items-center w-10 h-10 shrink-0"
                            style={{ backgroundColor: `${service.accentColor}16`, color: service.accentColor }}
                          >
                            <ToolIcon name={service.icon} />
                          </span>
                          <span className="font-medium text-sm text-[#1A1A19] group-hover:text-[#0F766E]">
                            {service.title}
                          </span>
                        </span>
                        <ExternalLink className="w-4 h-4 shrink-0 text-[#57534E] group-hover:text-[#0F766E]" />
                      </span>
                      <span className="mt-3 block text-xs leading-relaxed text-[#57534E] line-clamp-2">
                        {service.description}
                      </span>
                    </div>
                    <span className="mt-2.5 block text-[11px] text-[#0F766E] truncate">
                      {service.url}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          ))}

          {filteredOnlineServices.length === 0 && (
            <p className="border border-[#DDD9D0] bg-white p-8 text-center text-sm text-[#57534E]">
              কোনো সরকারি সেবা লিঙ্ক পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।
            </p>
          )}
        </div>
      ) : (
      <>
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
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
      ) : selectedTool && isAuthorized ? (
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
                    onClick={() => handleToolClick(tool)}
                    className="group min-h-[132px] p-4 text-left bg-white border border-[#DDD9D0] hover:border-[#1B365D] hover:shadow-sm transition-all cursor-pointer"
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="grid place-items-center w-10 h-10 shrink-0" style={{ backgroundColor: `${tool.accentColor}16`, color: tool.accentColor }}>
                          <ToolIcon name={tool.icon} />
                        </span>
                        <span className="font-medium text-sm text-[#1A1A19]">{tool.title}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {tool.badge && <span className="text-[10px] uppercase tracking-wide text-[#57534E]">{tool.badge}</span>}
                        {!isAuthorized && (
                          <Lock className="w-3.5 h-3.5 text-[#57534E] group-hover:text-[#1B365D]" aria-label="লগইন প্রয়োজন" />
                        )}
                      </span>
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
      </>
      )}

      {loginModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tool-login-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeLoginPopup();
          }}
        >
          <div className="w-full max-w-md bg-white border border-[#DDD9D0] shadow-xl">
            <div className="flex items-start justify-between gap-4 p-5 border-b border-[#EBE7DF]">
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 bg-[#1B365D]/10 text-[#1B365D] shrink-0">
                  <Lock className="w-5 h-5" />
                </span>
                <div>
                  <h2 id="tool-login-title" className="font-serif text-xl font-medium text-[#1A1A19]">
                    অনলাইন টুলস লগইন
                  </h2>
                  <p className="mt-0.5 text-xs text-[#57534E]">
                    {pendingTool
                      ? `"${pendingTool.title}" ব্যবহার করতে লগইন করুন`
                      : 'টুলস সেকশনে প্রবেশ করতে ইউজার ও পাসওয়ার্ড দিন'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeLoginPopup}
                disabled={loginSubmitting}
                aria-label="বন্ধ করুন"
                className="p-1 text-[#57534E] hover:text-[#1A1A19] cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLoginSubmit} className="p-5 space-y-4">
              {loginError && (
                <div role="alert" className="px-3.5 py-2.5 text-xs border border-[#881337]/30 bg-[#FDF2F4] text-[#881337]">
                  {loginError}
                </div>
              )}

              <label className="block text-xs font-semibold text-[#1A1A19]">
                ইউজার (Username)
                <input
                  ref={usernameInputRef}
                  type="text"
                  required
                  autoComplete="username"
                  value={loginUser}
                  onChange={(event) => setLoginUser(event.target.value)}
                  disabled={loginSubmitting}
                  placeholder="ইউজারনেম লিখুন"
                  className="mt-1.5 block w-full min-h-[42px] px-3 border border-[#C5BFB3] bg-white text-sm text-[#1A1A19] focus:border-[#1B365D] focus:outline-none disabled:bg-[#F8F7F4]"
                />
              </label>

              <label className="block text-xs font-semibold text-[#1A1A19]">
                পাসওয়ার্ড (Password)
                <div className="relative mt-1.5">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={loginPass}
                    onChange={(event) => setLoginPass(event.target.value)}
                    disabled={loginSubmitting}
                    placeholder="পাসওয়ার্ড লিখুন"
                    className="block w-full min-h-[42px] pl-3 pr-10 border border-[#C5BFB3] bg-white text-sm text-[#1A1A19] focus:border-[#1B365D] focus:outline-none disabled:bg-[#F8F7F4]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((prev) => !prev)}
                    aria-label={showPass ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#1A1A19] cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeLoginPopup}
                  disabled={loginSubmitting}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium border border-[#C5BFB3] bg-white text-[#1A1A19] hover:border-[#1A1A19] cursor-pointer disabled:opacity-50"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={loginSubmitting}
                  className="min-h-[42px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer disabled:opacity-50"
                >
                  {loginSubmitting ? 'যাচাই হচ্ছে...' : 'প্রবেশ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
