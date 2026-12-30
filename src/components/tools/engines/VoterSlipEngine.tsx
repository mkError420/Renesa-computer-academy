import { useMemo, useState } from 'react';
import { downloadBlob, imagesToA4PdfBytes } from '../toolHelpers.ts';
import {
  parseBangladeshEcPdfFiles,
  parseEcVoterBlocks,
  type ParsedVoterRecord as VoterRecord,
} from '../ecVoterParser.ts';

type DesignTemplate = 'classic' | 'sidebar' | 'symbol' | 'minimal';
type SlipMode = 'poster' | 'candidate';

const SAMPLE_VOTERS: VoterRecord[] = Array.from({ length: 8 }, (_, idx) => ({
  id: `sample-${idx + 1}`,
  serial: String(idx + 1).padStart(3, '0'),
  voterNo: `১৯৯৪০০০০০০০০${idx + 1}`,
  name: idx === 0 ? 'মোঃ রফিকুল ইসলাম' : `ভোটারের নাম ${idx + 1}`,
  guardian: idx === 0 ? 'মৃত আব্দুল করিম' : 'পিতার / স্বামীর নাম',
  mother: idx === 0 ? 'মোছাঃ আমেনা বেগম' : 'মাতার নাম',
  occupation: 'ব্যবসা',
  dob: '০১/০১/১৯৯০',
  address: 'গ্রাম, ইউনিয়ন, উপজেলা, জেলা',
  area: '১নং ওয়ার্ড, সদর ইউনিয়ন',
}));

async function compressImageToDataUrl(
  file: File,
  maxW: number,
  maxH: number,
  preserveAlpha = false
): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to decode image'));
    el.src = rawUrl;
  });

  const scale = Math.min(maxW / img.width, maxH / img.height, 1);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawUrl;
  if (!preserveAlpha) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL(preserveAlpha ? 'image/png' : 'image/jpeg', 0.88);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function parseVoterTextBlock(raw: string, defaultArea = ''): VoterRecord[] {
  const ecParsed = parseEcVoterBlocks(raw, defaultArea);
  if (ecParsed.length > 0) return ecParsed;

  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  // Support CSV / pipe / tab separated lines: serial | voterNo | name | guardian | mother | address
  const records: VoterRecord[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const sep = line.includes('|') ? '|' : line.includes('\t') ? '\t' : line.includes(',') ? ',' : null;
    if (sep) {
      const parts = line.split(sep).map((p) => p.trim());
      if (parts.length >= 2) {
        records.push({
          id: `imp-${Date.now()}-${i}`,
          serial: parts[0] || String(i + 1).padStart(3, '0'),
          voterNo: parts[1] || '',
          name: parts[2] || parts[0] || 'ভোটার',
          guardian: parts[3] || '',
          mother: parts[4] || '',
          occupation: parts[5] || '',
          dob: parts[6] || '',
          address: parts[7] || parts[5] || '',
          area: parts[8] || defaultArea,
        });
        continue;
      }
    }

    // Fallback: single name per line
    records.push({
      id: `imp-${Date.now()}-${i}`,
      serial: String(i + 1).padStart(3, '0'),
      voterNo: '',
      name: line,
      guardian: '',
      mother: '',
      occupation: '',
      dob: '',
      address: '',
      area: defaultArea,
    });
  }

  return records;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char)
  );
}

function SizeControl({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="inline-flex items-center border border-[#C5BFB3] bg-white text-xs shrink-0">
      <button
        type="button"
        onClick={() => onChange(Math.max(60, value - 10))}
        className="px-2 py-1.5 hover:bg-[#F1EFEA] border-r border-[#DDD9D0] cursor-pointer font-bold"
      >
        -
      </button>
      <span className="px-2 py-1.5 min-w-[46px] text-center font-medium text-[#1A1A19]">{value}%</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(160, value + 10))}
        className="px-2 py-1.5 hover:bg-[#F1EFEA] border-l border-[#DDD9D0] cursor-pointer font-bold"
      >
        +
      </button>
    </div>
  );
}

export function VoterSlipEngine() {
  // Voters state
  const [voters, setVoters] = useState<VoterRecord[]>(SAMPLE_VOTERS);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [bulkText, setBulkText] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState('');
  const [pageScope, setPageScope] = useState<'all' | 'current' | 'range'>('all');
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(5);
  const [addressFilter, setAddressFilter] = useState('');
  const [addressSearch, setAddressSearch] = useState('');
  const [filterMatchMode, setFilterMatchMode] = useState<'first' | 'any'>('first');

  // Mode & Media
  const [slipMode, setSlipMode] = useState<SlipMode>('candidate');
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [candidatePhoto, setCandidatePhoto] = useState<string | null>(null);
  const [symbolPhoto, setSymbolPhoto] = useState<string | null>(null);

  // Candidate & Election Fields + Sizes
  const [candidateName, setCandidateName] = useState('প্রার্থীর নাম');
  const [candidateNameSize, setCandidateNameSize] = useState(100);
  const [symbolName, setSymbolName] = useState('');
  const [symbolNameSize, setSymbolNameSize] = useState(100);
  const [positionTitle, setPositionTitle] = useState('চেয়ারম্যান পদপ্রার্থী');
  const [positionSize, setPositionSize] = useState(100);
  const [electionTitle, setElectionTitle] = useState('জাতীয় সংসদ নির্বাচন');
  const [electionSize, setElectionSize] = useState(100);
  const [voteDate, setVoteDate] = useState('');
  const [voteDateSize, setVoteDateSize] = useState(100);
  const [pollingCenter, setPollingCenter] = useState('');
  const [pollingCenterSize, setPollingCenterSize] = useState(100);
  const [slogan, setSlogan] = useState('সৎ, যোগ্য ও জনবান্ধব প্রার্থীকে জয়যুক্ত করুন');
  const [sloganSize, setSloganSize] = useState(100);
  const [appealText, setAppealText] = useState('আপনার মূল্যবান ভোট দিন');
  const [appealSize, setAppealSize] = useState(100);
  const [voterAreaText, setVoterAreaText] = useState('');
  const [voterAreaSize, setVoterAreaSize] = useState(100);
  const [printCredit, setPrintCredit] = useState('');
  const [printCreditSize, setPrintCreditSize] = useState(90);

  // Design & Page Setup
  const [template, setTemplate] = useState<DesignTemplate>('classic');
  const [slipsPerPage, setSlipsPerPage] = useState<4 | 6 | 8 | 10 | 16 | 18>(8);
  const [fontFamily, setFontFamily] = useState('Hind Siliguri');
  const [primaryColor, setPrimaryColor] = useState('#166534');
  const [accentColor, setAccentColor] = useState('#b91c1c');
  const [pageMarginMm, setPageMarginMm] = useState(4);

  // Visible Voter Fields & Size
  const [fields, setFields] = useState({
    serial: true,
    voterNo: true,
    name: true,
    guardian: true,
    mother: true,
    occupation: false,
    dob: false,
    address: true,
    area: false,
    cutMarks: true,
  });
  const [voterFontSize, setVoterFontSize] = useState(100);

  const NO_ADDRESS_KEY = '__NO_ADDRESS__';

  function normalizeText(text: string): string {
    return text
      .normalize('NFC')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .trim();
  }

  function normalizeForMatch(text: string): string {
    return normalizeText(text)
      .replace(/[()[\]{}<>.,;:।|/\\–—\-_'"`~!?@#$%^&*+=ঃ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLocaleLowerCase();
  }

  function compactForMatch(text: string): string {
    return normalizeForMatch(text).replace(/\s+/g, '');
  }

  function matchesFilterText(haystackRaw: string, needleRaw: string): boolean {
    const nNorm = normalizeForMatch(needleRaw);
    if (!nNorm) return true;
    const hNorm = normalizeForMatch(haystackRaw);
    if (hNorm.includes(nNorm)) return true;
    // Also match when spaces/brackets/punctuation differ (e.g. "চওড়া পাড়া" vs "চওড়াপাড়া", "গোকুলপুর (পূর্ব)" vs "গোকুলপুর")
    const nCompact = nNorm.replace(/\s+/g, '');
    const hCompact = hNorm.replace(/\s+/g, '');
    return nCompact.length > 0 && hCompact.includes(nCompact);
  }

  function getAddressBeforeFirstComma(address?: string): string {
    const trimmed = normalizeText(address || '');
    if (!trimmed) return '';
    const commaIdx = trimmed.indexOf(',');
    const segment = commaIdx >= 0 ? trimmed.slice(0, commaIdx) : trimmed;
    return segment
      .replace(/^[:.;।|\-'"()[\]{}<>]+|[:.;।|\-'"()[\]{}<>]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const addressOptions = useMemo(() => {
    // Group display labels cleanly by normalized key (ignoring brackets/punctuation/extra spaces)
    const canonicalByKey = new Map<string, { label: string; exactCount: number }>();
    const allBeforeComma: string[] = [];
    let emptyCount = 0;

    for (const v of voters) {
      const part = getAddressBeforeFirstComma(v.address);
      if (!part) {
        emptyCount += 1;
        continue;
      }
      allBeforeComma.push(part);
      const key = compactForMatch(part);
      if (!key) continue;
      const existing = canonicalByKey.get(key);
      if (existing) {
        existing.exactCount += 1;
        // Prefer cleaner label without brackets when choosing display text
        if (/[()[\]{}]/.test(existing.label) && !/[()[\]{}]/.test(part)) {
          existing.label = part;
        }
      } else {
        canonicalByKey.set(key, { label: part, exactCount: 1 });
      }
    }

    const entries = Array.from(canonicalByKey.values()).map(({ label }) => {
      // Count every voter whose text before the first comma contains this phrase
      // regardless of brackets, punctuation, or extra spaces
      let count = 0;
      for (const seg of allBeforeComma) {
        if (matchesFilterText(seg, label)) count += 1;
      }
      return { value: label, label, count };
    });

    const majorAll = entries
      .filter((item) => item.count >= 2 && item.label.length >= 2)
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'bn'));

    // Separate standalone primary names (e.g. "গোকুলপুর") from compound sub-names
    // (e.g. "গোকুলপুর আলোয়া", "গোকুলপুর ধনীপাড়া") already covered by a larger primary name.
    const primary: typeof entries = [];
    const sub: typeof entries = [];
    for (const item of majorAll) {
      const hasSpace = /\s/.test(item.label);
      const coveredByLarger =
        hasSpace &&
        primary.some(
          (p) => p.label.length >= 2 && p.count >= item.count && matchesFilterText(item.label, p.label)
        );
      if (coveredByLarger) {
        sub.push(item);
      } else {
        primary.push(item);
      }
    }

    const minor = entries
      .filter((item) => item.count < 2 || item.label.length < 2)
      .sort((a, b) => a.label.localeCompare(b.label, 'bn'));
    if (emptyCount > 0) {
      minor.push({ value: NO_ADDRESS_KEY, label: 'ঠিকানা নেই', count: emptyCount });
    }
    return { primary, sub, minor };
  }, [voters]);

  const filteredVoters = useMemo(() => {
    const keywords = normalizeText(addressSearch)
      .split(/[,।|]+/)
      .map((k) => k.trim())
      .filter(Boolean);

    return voters.filter((v) => {
      const beforeComma = getAddressBeforeFirstComma(v.address);
      const fullAddr = normalizeText(v.address || '');

      if (addressFilter === NO_ADDRESS_KEY) {
        if (beforeComma !== '') return false;
      } else if (addressFilter && !matchesFilterText(beforeComma, addressFilter)) {
        return false;
      }

      if (keywords.length > 0) {
        const target = filterMatchMode === 'first' ? beforeComma : fullAddr;
        const matched = keywords.some((kw) => matchesFilterText(target, kw));
        if (!matched) return false;
      }
      return true;
    });
  }, [voters, addressFilter, addressSearch, filterMatchMode]);

  const hasAddressFilter = addressFilter !== '' || addressSearch.trim() !== '';

  const totalPages = Math.max(1, Math.ceil(filteredVoters.length / slipsPerPage));
  const safePage = Math.min(currentPage, totalPages - 1);
  const pageVoters = useMemo(
    () => filteredVoters.slice(safePage * slipsPerPage, (safePage + 1) * slipsPerPage),
    [filteredVoters, safePage, slipsPerPage]
  );

  async function handlePdfUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setPdfNotice('PDF বিশ্লেষণ করা হচ্ছে...');
    try {
      const { voters: parsed, voterArea } = await parseBangladeshEcPdfFiles(Array.from(files));
      if (voterArea && !voterAreaText) {
        setVoterAreaText(voterArea);
      }
      if (parsed.length > 0) {
        setVoters(parsed);
        setAddressFilter('');
        setAddressSearch('');
        setCurrentPage(0);
        setPdfNotice(
          `${files.length}টি PDF থেকে ${parsed.length} জন ভোটারের তথ্য সঠিকভাবে লোড হয়েছে${voterArea ? ` (${voterArea})` : ''}।`
        );
      } else {
        setPdfNotice(
          'এই PDF-টি স্ক্যান করা ছবি (Image-only) হওয়ায় টেক্সট পাওয়া যায়নি। "বাল্ক টেক্সট / CSV ইমপোর্ট" থেকে কপি-পেস্ট বা ম্যানুয়ালি ভোটার যোগ করুন।'
        );
      }
    } catch (err) {
      const detail = err instanceof Error ? ` (${err.message})` : '';
      setPdfNotice(`PDF পড়তে সমস্যা হয়েছে${detail}। ম্যানুয়াল বা বাল্ক এন্ট্রি ব্যবহার করুন।`);
    }
  }

  function addManualVoter() {
    setVoters((prev) => [
      ...prev,
      {
        id: `v-${Date.now()}`,
        serial: String(prev.length + 1).padStart(3, '0'),
        voterNo: '',
        name: 'নতুন ভোটার',
        guardian: '',
        mother: '',
        occupation: '',
        dob: '',
        address: '',
        area: voterAreaText,
      },
    ]);
  }

  function updateVoter(id: string, patch: Partial<VoterRecord>) {
    setVoters((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  }

  function removeVoter(id: string) {
    setVoters((prev) => prev.filter((v) => v.id !== id));
  }

  function handleBulkImport() {
    const imported = parseVoterTextBlock(bulkText, voterAreaText);
    if (imported.length > 0) {
      setVoters(imported);
      setAddressFilter('');
      setAddressSearch('');
      setCurrentPage(0);
      setShowBulkModal(false);
      setBulkText('');
    }
  }

  function buildSlipHtml(voter: VoterRecord): string {
    const pCol = template === 'minimal' ? '#111827' : primaryColor;
    const aCol = template === 'minimal' ? '#111827' : accentColor;
    const headerBg = template === 'minimal' ? '#ffffff' : pCol;
    const headerFg = template === 'minimal' ? '#111827' : '#ffffff';
    const vScale = voterFontSize / 100;
    const isDense = slipsPerPage >= 16;

    const topBanner =
      slipMode === 'poster' && posterUrl
        ? `<div style="width:100%;height:${isDense ? 44 : 66}px;overflow:hidden;border-bottom:1px solid ${pCol};flex-shrink:0;"><img src="${posterUrl}" style="width:100%;height:100%;object-fit:cover;" /></div>`
        : template === 'sidebar'
        ? `<div style="display:flex;align-items:center;gap:${isDense ? 4 : 6}px;padding:${isDense ? '2px 5px' : '3px 6px'};border-bottom:1.5px solid ${pCol};background:#f8fafc;flex-shrink:0;">
            ${candidatePhoto ? `<img src="${candidatePhoto}" style="width:${isDense ? 28 : 38}px;height:${isDense ? 32 : 42}px;object-fit:cover;border:1px solid #cbd5e1;" />` : ''}
            <div style="flex:1;text-align:center;line-height:1.15;">
              <div style="font-size:${(isDense ? 7.5 : 8.5) * (electionSize / 100)}px;font-weight:700;color:${pCol};">${escapeHtml(electionTitle)}</div>
              <div style="font-size:${(isDense ? 9.5 : 12) * (candidateNameSize / 100)}px;font-weight:700;color:#111827;">${escapeHtml(candidateName)}</div>
              <div style="font-size:${(isDense ? 7 : 9) * (positionSize / 100)}px;color:#334155;">${escapeHtml(positionTitle)}</div>
              <div style="font-size:${(isDense ? 7.5 : 9.5) * (symbolNameSize / 100)}px;font-weight:700;color:${aCol};">${symbolName ? `${escapeHtml(symbolName)} মার্কায় ভোট দিন` : '... মার্কায় ভোট দিন'}</div>
            </div>
            ${symbolPhoto ? `<img src="${symbolPhoto}" style="width:${isDense ? 28 : 38}px;height:${isDense ? 32 : 42}px;object-fit:contain;border:1px solid #cbd5e1;background:#fff;" />` : ''}
          </div>`
        : `
          <div style="background:${headerBg};color:${headerFg};text-align:center;padding:${isDense ? '1.5px 4px' : '2.5px 6px'};font-weight:700;font-size:${(isDense ? 8 : 10) * (electionSize / 100)}px;flex-shrink:0;${template === 'minimal' ? `border-bottom:1px solid ${pCol};` : ''}">
            ${escapeHtml(electionTitle)}
          </div>
          <div style="display:flex;align-items:center;gap:${isDense ? 4 : 6}px;padding:${isDense ? '2px 5px' : '3px 6px'};border-bottom:1px solid #cbd5e1;flex-shrink:0;">
            <div style="width:${isDense ? 28 : 38}px;height:${isDense ? 30 : 40}px;border:1px dashed #94a3b8;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;background:#fff;">
              ${candidatePhoto ? `<img src="${candidatePhoto}" style="width:100%;height:100%;object-fit:cover;" />` : `<span style="font-size:${isDense ? 6 : 7.5}px;color:#64748b;text-align:center;">প্রার্থীর ছবি</span>`}
            </div>
            <div style="flex:1;text-align:center;line-height:1.12;">
              <div style="font-size:${(isDense ? 9.5 : 12) * (candidateNameSize / 100)}px;font-weight:700;color:${pCol};">${escapeHtml(candidateName)}</div>
              <div style="font-size:${(isDense ? 7 : 9) * (positionSize / 100)}px;font-weight:600;color:#1e293b;">${escapeHtml(positionTitle)}</div>
              <div style="font-size:${(isDense ? 7.5 : 9.5) * (symbolNameSize / 100)}px;font-weight:700;color:${aCol};">${symbolName ? `${escapeHtml(symbolName)} মার্কায় ভোট দিন` : '... মার্কায় ভোট দিন'}</div>
              ${slogan && !isDense ? `<div style="font-size:${7.5 * (sloganSize / 100)}px;color:#475569;">${escapeHtml(slogan)}</div>` : ''}
              ${voteDate && !isDense ? `<div style="font-size:${7.5 * (voteDateSize / 100)}px;color:#334155;">${escapeHtml(voteDate)}</div>` : ''}
              ${pollingCenter && !isDense ? `<div style="font-size:${7.5 * (pollingCenterSize / 100)}px;color:#334155;">কেন্দ্র: ${escapeHtml(pollingCenter)}</div>` : ''}
            </div>
            <div style="width:${isDense ? 28 : 38}px;height:${isDense ? 30 : 40}px;border:1px dashed #94a3b8;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;background:#fff;">
              ${symbolPhoto ? `<img src="${symbolPhoto}" style="width:100%;height:100%;object-fit:contain;" />` : `<span style="font-size:${isDense ? 6 : 7.5}px;color:#64748b;text-align:center;">মার্কার ছবি</span>`}
            </div>
          </div>
        `;

    const voterLines: string[] = [];
    const topMeta: string[] = [];
    if (fields.serial) topMeta.push(`<b>ক্র. নং:</b> ${escapeHtml(voter.serial)}`);
    if (fields.voterNo) topMeta.push(`<b>ভোটার নং:</b> ${escapeHtml(voter.voterNo || '—')}`);
    if (topMeta.length > 0) voterLines.push(`<div>${topMeta.join(' &nbsp;|&nbsp; ')}</div>`);
    if (fields.name) voterLines.push(`<div><b>নাম:</b> ${escapeHtml(voter.name)}</div>`);
    if (fields.guardian) voterLines.push(`<div><b>পিতা/স্বামী:</b> ${escapeHtml(voter.guardian || '—')}</div>`);
    if (fields.mother) voterLines.push(`<div><b>মাতা:</b> ${escapeHtml(voter.mother || '—')}</div>`);
    if (fields.occupation && voter.occupation) voterLines.push(`<div><b>পেশা:</b> ${escapeHtml(voter.occupation)}</div>`);
    if (fields.dob && voter.dob) voterLines.push(`<div><b>জন্ম তারিখ:</b> ${escapeHtml(voter.dob)}</div>`);
    if (fields.address) voterLines.push(`<div><b>ঠিকানা:</b> ${escapeHtml(voter.address || '—')}</div>`);
    if (fields.area && (voter.area || voterAreaText)) {
      voterLines.push(`<div><b>এলাকা:</b> ${escapeHtml(voter.area || voterAreaText)}</div>`);
    }

    return `
      <div style="border:${template === 'symbol' ? `2px solid ${aCol}` : `1.5px solid ${pCol}`};background:#fff;display:flex;flex-direction:column;justify-content:space-between;height:100%;box-sizing:border-box;overflow:hidden;${template === 'sidebar' ? `border-left:6px solid ${pCol};` : ''}">
        ${topBanner}
        <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;padding:${isDense ? '2px 5px' : '4px 8px'};font-size:${((isDense ? 8.8 : 12.2) * vScale).toFixed(1)}px;line-height:${isDense ? 1.18 : 1.28};color:#111827;overflow:hidden;">
          ${voterLines.join('')}
        </div>
        <div style="border-top:1px solid ${pCol};padding:${isDense ? '1px 4px' : '2.5px 6px'};text-align:center;font-size:${(isDense ? 7 : 8.5) * (appealSize / 100)}px;font-weight:600;color:${pCol};display:flex;justify-content:space-between;align-items:center;flex-shrink:0;">
          <span style="flex:1;text-align:center;">${escapeHtml(appealText)}</span>
          ${printCredit ? `<span style="font-size:${(isDense ? 6.5 : 7.5) * (printCreditSize / 100)}px;color:#64748b;font-weight:400;">${escapeHtml(printCredit)}</span>` : ''}
        </div>
      </div>
    `;
  }

  function getTargetPageIndices(): number[] {
    if (pageScope === 'current') return [safePage];
    if (pageScope === 'range') {
      const start = Math.max(0, Math.min(totalPages - 1, rangeStart - 1));
      const end = Math.max(start, Math.min(totalPages - 1, rangeEnd - 1));
      const indices: number[] = [];
      for (let i = start; i <= end; i++) indices.push(i);
      return indices;
    }
    return Array.from({ length: totalPages }, (_, i) => i);
  }

  function buildSelectedPagesHtml(): string {
    const pages: string[] = [];
    const rowsPerPage = slipsPerPage / 2;
    const slipHeightMm = Math.floor((297 - pageMarginMm * 2 - 6) / rowsPerPage);

    for (const p of getTargetPageIndices()) {
      const slice = filteredVoters.slice(p * slipsPerPage, (p + 1) * slipsPerPage);
      const cells = slice
        .map(
          (v) => `
          <div style="height:${slipHeightMm}mm;padding:1.5mm;${fields.cutMarks ? 'border:0.5px dashed #94a3b8;' : ''}">
            ${buildSlipHtml(v)}
          </div>
        `
        )
        .join('');
      pages.push(
        `<div class="a4-page" style="display:grid;grid-template-columns:1fr 1fr;gap:0;padding:${pageMarginMm}mm;page-break-after:always;">${cells}</div>`
      );
    }
    return pages.join('');
  }

  function handlePrintAll() {
    if (filteredVoters.length === 0) return;
    const html = buildSelectedPagesHtml();
    const win = window.open('', '_blank', 'width=960,height=740');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <title>নির্বাচন ভোটার স্লিপ প্রিন্ট</title>
  <style>
    * { box-sizing: border-box; }
    @page { size: A4; margin: 0; }
    body { margin: 0; padding: 0; font-family: ${fontFamily}, 'Hind Siliguri', 'Noto Sans Bengali', system-ui, sans-serif; background: #fff; color: #111; }
    .a4-page { width: 210mm; min-height: 297mm; box-sizing: border-box; }
  </style>
</head>
<body>${html}</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 60);
  }

  async function handleDownloadPdf() {
    if (filteredVoters.length === 0) return;
    setExportingPdf(true);
    const targetPages = getTargetPageIndices();
    try {
      const [candImg, symImg, postImg] = await Promise.all([
        candidatePhoto ? loadImageElement(candidatePhoto).catch(() => null) : Promise.resolve(null),
        symbolPhoto ? loadImageElement(symbolPhoto).catch(() => null) : Promise.resolve(null),
        slipMode === 'poster' && posterUrl
          ? loadImageElement(posterUrl).catch(() => null)
          : Promise.resolve(null),
      ]);

      const pageImages: string[] = [];
      const rowsPerPage = slipsPerPage / 2;
      const pCol = template === 'minimal' ? '#111827' : primaryColor;
      const aCol = template === 'minimal' ? '#111827' : accentColor;

      const drawImageCover = (
        ctx: CanvasRenderingContext2D,
        img: HTMLImageElement,
        dx: number,
        dy: number,
        dw: number,
        dh: number
      ) => {
        const scale = Math.max(dw / img.width, dh / img.height);
        const sw = dw / scale;
        const sh = dh / scale;
        const sx = (img.width - sw) / 2;
        const sy = (img.height - sh) / 2;
        ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      };

      const drawImageContain = (
        ctx: CanvasRenderingContext2D,
        img: HTMLImageElement,
        dx: number,
        dy: number,
        dw: number,
        dh: number
      ) => {
        const scale = Math.min(dw / img.width, dh / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
      };

      for (let idxPage = 0; idxPage < targetPages.length; idxPage++) {
        const p = targetPages[idxPage];
        setPdfProgress(`${idxPage + 1}/${targetPages.length}`);
        if (idxPage > 0 && idxPage % 5 === 0) {
          await new Promise((r) => setTimeout(r, 0));
        }

        const slice = filteredVoters.slice(p * slipsPerPage, (p + 1) * slipsPerPage);
        const canvas = document.createElement('canvas');
        canvas.width = 1240;
        canvas.height = 1754;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const marginPx = Math.max(0, Math.round((pageMarginMm / 210) * 1240));
        const cellW = (1240 - marginPx * 2) / 2;
        const cellH = (1754 - marginPx * 2) / rowsPerPage;

        slice.forEach((v, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = marginPx + col * cellW;
          const y = marginPx + row * cellH;

          // Pack slips tightly edge-to-edge with zero wasted gap between rows/columns
          const pad = 2;
          const sx = x + pad;
          const sy = y + pad;
          const sw = cellW - pad * 2;
          const sh = cellH - pad * 2;

          ctx.strokeStyle = template === 'symbol' ? aCol : pCol;
          ctx.lineWidth = 2;
          ctx.strokeRect(sx, sy, sw, sh);

          if (fields.cutMarks) {
            ctx.save();
            ctx.setLineDash([5, 5]);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, cellW, cellH);
            ctx.restore();
          }

          const hasFooter = Boolean(appealText.trim());
          const isDense = slipsPerPage >= 16;
          const footerH = hasFooter ? Math.max(isDense ? 15 : 22, Math.round(sh * (isDense ? 0.08 : 0.085))) : 0;

          // Build voter lines first so vertical spacing fills the body cleanly with no dead gap
          const voterLines: string[] = [];
          if (fields.serial || fields.voterNo) {
            const topParts = [];
            if (fields.serial) topParts.push(`ক্র. নং: ${v.serial}`);
            if (fields.voterNo) topParts.push(`ভোটার নং: ${v.voterNo || '—'}`);
            voterLines.push(topParts.join('  |  '));
          }
          if (fields.name) voterLines.push(`নাম: ${v.name}`);
          if (fields.guardian) voterLines.push(`পিতা/স্বামী: ${v.guardian || '—'}`);
          if (fields.mother) voterLines.push(`মাতা: ${v.mother || '—'}`);
          if (fields.occupation && v.occupation) voterLines.push(`পেশা: ${v.occupation}`);
          if (fields.dob && v.dob) voterLines.push(`জন্ম তারিখ: ${v.dob}`);
          if (fields.address) voterLines.push(`ঠিকানা: ${v.address || '—'}`);
          if (fields.area && (v.area || voterAreaText)) voterLines.push(`এলাকা: ${v.area || voterAreaText}`);

          let bodyTopY = sy;

          if (slipMode === 'poster' && postImg) {
            const posterH = Math.round((sh - footerH) * 0.44);
            drawImageCover(ctx, postImg, sx + 1, sy + 1, sw - 2, posterH);
            ctx.strokeStyle = pCol;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(sx, sy + posterH);
            ctx.lineTo(sx + sw, sy + posterH);
            ctx.stroke();
            bodyTopY = sy + posterH;
          } else {
            // Scale header area proportionally to slip height so there is no gap above/below
            const hasHeaderContent = Boolean(
              electionTitle.trim() || candidateName.trim() || positionTitle.trim() || symbolName.trim() || slogan.trim() || candImg || symImg
            );
            const headerBarH = template === 'minimal' ? (isDense ? 16 : 24) : Math.max(isDense ? 17 : 26, Math.round(sh * 0.085));
            const candBlockH = hasHeaderContent ? Math.max(isDense ? 42 : 74, Math.round(sh * (isDense ? 0.24 : 0.28))) : 0;

            if (hasHeaderContent) {
              if (template !== 'minimal') {
                ctx.fillStyle = pCol;
                ctx.fillRect(sx, sy, sw, headerBarH);
                ctx.fillStyle = '#ffffff';
              } else {
                ctx.fillStyle = '#111827';
              }
              ctx.font = `bold ${Math.round(Math.min(isDense ? 13 : 20, headerBarH * 0.56) * (electionSize / 100))}px ${fontFamily}, sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(electionTitle, sx + sw / 2, sy + headerBarH / 2);

              const photoBoxH = Math.max(isDense ? 32 : 56, Math.round(candBlockH * 0.84));
              const photoBoxW = Math.round(photoBoxH * 0.86);
              const photoY = sy + headerBarH + Math.round((candBlockH - photoBoxH) / 2);
              const leftPhotoX = sx + 8;
              const rightPhotoX = sx + sw - 8 - photoBoxW;

              if (candImg) {
                drawImageCover(ctx, candImg, leftPhotoX, photoY, photoBoxW, photoBoxH);
                ctx.strokeStyle = '#cbd5e1';
                ctx.lineWidth = 1;
                ctx.strokeRect(leftPhotoX, photoY, photoBoxW, photoBoxH);
              }
              if (symImg) {
                drawImageContain(ctx, symImg, rightPhotoX, photoY, photoBoxW, photoBoxH);
                ctx.strokeStyle = '#cbd5e1';
                ctx.lineWidth = 1;
                ctx.strokeRect(rightPhotoX, photoY, photoBoxW, photoBoxH);
              }

              const textCenterY = sy + headerBarH + candBlockH / 2;
              const showSloganInCanvas = Boolean(slogan.trim()) && !isDense;
              const lineGap = Math.max(isDense ? 10 : 16, Math.round(candBlockH / (showSloganInCanvas ? 4.2 : 3.3)));
              let ty = textCenterY - lineGap * (showSloganInCanvas ? 1.35 : 0.95);

              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = pCol;
              ctx.font = `bold ${Math.round(Math.min(isDense ? 14 : 22, lineGap * 1.05) * (candidateNameSize / 100))}px ${fontFamily}, sans-serif`;
              ctx.fillText(candidateName, sx + sw / 2, ty);
              ty += lineGap;

              ctx.fillStyle = '#1e293b';
              ctx.font = `600 ${Math.round(Math.min(isDense ? 11 : 16, lineGap * 0.72) * (positionSize / 100))}px ${fontFamily}, sans-serif`;
              ctx.fillText(positionTitle, sx + sw / 2, ty);
              ty += lineGap;

              ctx.fillStyle = aCol;
              ctx.font = `bold ${Math.round(Math.min(isDense ? 11 : 17, lineGap * 0.78) * (symbolNameSize / 100))}px ${fontFamily}, sans-serif`;
              ctx.fillText(symbolName ? `${symbolName} মার্কায় ভোট দিন` : '... মার্কায় ভোট দিন', sx + sw / 2, ty);
              if (showSloganInCanvas) {
                ty += lineGap * 0.88;
                ctx.fillStyle = '#475569';
                ctx.font = `${Math.round(Math.min(12, lineGap * 0.58) * (sloganSize / 100))}px ${fontFamily}, sans-serif`;
                ctx.fillText(slogan, sx + sw / 2, ty);
              }

              const dividerY = sy + headerBarH + candBlockH;
              ctx.strokeStyle = '#cbd5e1';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(sx + 4, dividerY);
              ctx.lineTo(sx + sw - 4, dividerY);
              ctx.stroke();
              bodyTopY = dividerY;
            }
          }

          // Distribute voter lines evenly to fill the full body box with larger readable text
          const bodyBottomY = sy + sh - footerH;
          const availH = Math.max(36, bodyBottomY - bodyTopY);
          const lineCount = Math.max(1, voterLines.length);
          const step = Math.max(11, availH / (lineCount + 0.15));
          const vPx = Math.round(Math.min(step * 0.72, isDense ? 15 : 28) * (voterFontSize / 100));
          const totalTextH = (lineCount - 1) * step;
          let ly = bodyTopY + (availH - totalTextH) / 2;

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#111827';
          ctx.font = `600 ${vPx}px ${fontFamily}, sans-serif`;

          for (const line of voterLines) {
            ctx.fillText(line, sx + (isDense ? 8 : 12), ly, sw - (isDense ? 16 : 24));
            ly += step;
          }

          // Footer appeal pinned cleanly to bottom
          if (hasFooter) {
            ctx.strokeStyle = pCol;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(sx, bodyBottomY);
            ctx.lineTo(sx + sw, bodyBottomY);
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = pCol;
            ctx.font = `600 ${Math.round(Math.min(16, footerH * 0.5) * (appealSize / 100))}px ${fontFamily}, sans-serif`;
            ctx.fillText(appealText, sx + sw / 2, bodyBottomY + footerH / 2);
          }
        });

        pageImages.push(canvas.toDataURL('image/jpeg', 0.92));
      }

      if (pageImages.length > 0) {
        const bytes = await imagesToA4PdfBytes(pageImages, { marginPt: 0 });
        downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'voter-slips-a4.pdf');
      }
    } finally {
      setExportingPdf(false);
      setPdfProgress('');
    }
  }

  return (
    <div className="space-y-6">
      {/* Intro */}
      <div className="p-3 border border-[#DDD9D0] bg-[#FAF9F6] text-xs text-[#57534E] text-center">
        যেকোনো ভোটার PDF আপলোড করুন অথবা ম্যানুয়ালি ভোটার যোগ করুন, প্রার্থীর তথ্য/কাস্টম পোস্টার, ডিজাইন ও ফন্ট বেছে নিয়ে A4 পেজে প্রিন্ট বা PDF ডাউনলোড করুন।
      </div>

      {/* Step 1: PDF Upload & Voter List Management */}
      <div className="border border-[#DDD9D0] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#166534] text-white text-xs font-bold inline-flex items-center justify-center">
              ১
            </span>
            <h3 className="text-sm font-semibold text-[#1A1A19]">ভোটার তালিকা PDF আপলোড ও এন্ট্রি</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowBulkModal((v) => !v)}
              className="px-3 py-1.5 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F1EFEA] cursor-pointer"
            >
              বাল্ক টেক্সট / CSV ইমপোর্ট
            </button>
            <button
              type="button"
              onClick={addManualVoter}
              className="px-3 py-1.5 text-xs font-medium bg-[#166534] text-white hover:bg-[#14532d] cursor-pointer"
            >
              + নতুন ভোটার যোগ করুন
            </button>
          </div>
        </div>

        <label className="block border-2 border-dashed border-[#86efac] bg-[#f0fdf4] p-5 text-center cursor-pointer hover:bg-[#dcfce7]/50 transition-colors">
          <input
            type="file"
            accept=".pdf,application/pdf"
            multiple
            onChange={(e) => void handlePdfUpload(e.target.files)}
            className="hidden"
          />
          <p className="text-sm font-semibold text-[#1A1A19]">এখানে PDF ফাইল নির্বাচন বা ড্র্যাগ করুন</p>
          <p className="text-xs text-[#57534E] mt-1">
            বাংলাদেশ নির্বাচন কমিশনের যেকোনো ভোটার তালিকা PDF আপলোড করুন (এক বা একাধিক ফাইল)
          </p>
        </label>

        {pdfNotice && (
          <div className="p-2.5 text-xs bg-[#FAF9F6] border border-[#DDD9D0] text-[#1A1A19]">
            {pdfNotice}
          </div>
        )}

        {showBulkModal && (
          <div className="p-3 border border-[#C5BFB3] bg-[#FAF9F6] space-y-2">
            <p className="text-xs text-[#57534E]">
              প্রতি লাইনে ১ জন ভোটারের তথ্য লিখুন বা পেস্ট করুন (ফরম্যাট: <code>ক্রমিক | ভোটার নং | নাম | পিতা/স্বামী | মাতা | ঠিকানা</code> অথবা শুধু নাম):
            </p>
            <textarea
              rows={4}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder="001 | 19940000001 | মোঃ আব্দুল করিম | মৃত রহিম উদ্দিন | আমেনা বেগম | ১নং ওয়ার্ড, সদর"
              className="w-full p-2 text-xs border border-[#C5BFB3] bg-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="px-3 py-1.5 text-xs border border-[#C5BFB3] bg-white cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleBulkImport}
                className="px-3 py-1.5 text-xs bg-[#1B365D] text-white cursor-pointer"
              >
                তালিকায় যুক্ত করুন
              </button>
            </div>
          </div>
        )}

        {/* Quick editable table of loaded voters */}
        <details className="border border-[#DDD9D0] bg-[#FAF9F6] p-2.5">
          <summary className="text-xs font-medium text-[#1A1A19] cursor-pointer">
            লোডকৃত ভোটার তালিকা সম্পাদনা করুন ({voters.length} জন)
          </summary>
          <div className="mt-2 max-h-60 overflow-auto space-y-1.5">
            {voters.map((v) => (
              <div key={v.id} className="grid grid-cols-12 gap-1.5 items-center bg-white p-1.5 border border-[#DDD9D0] text-xs">
                <input
                  value={v.serial}
                  onChange={(e) => updateVoter(v.id, { serial: e.target.value })}
                  placeholder="ক্র.নং"
                  className="col-span-1 px-1.5 py-1 border border-[#C5BFB3]"
                />
                <input
                  value={v.voterNo}
                  onChange={(e) => updateVoter(v.id, { voterNo: e.target.value })}
                  placeholder="ভোটার নং"
                  className="col-span-2 px-1.5 py-1 border border-[#C5BFB3]"
                />
                <input
                  value={v.name}
                  onChange={(e) => updateVoter(v.id, { name: e.target.value })}
                  placeholder="নাম"
                  className="col-span-3 px-1.5 py-1 border border-[#C5BFB3]"
                />
                <input
                  value={v.guardian}
                  onChange={(e) => updateVoter(v.id, { guardian: e.target.value })}
                  placeholder="পিতা/স্বামী"
                  className="col-span-2 px-1.5 py-1 border border-[#C5BFB3]"
                />
                <input
                  value={v.address}
                  onChange={(e) => updateVoter(v.id, { address: e.target.value })}
                  placeholder="ঠিকানা"
                  className="col-span-3 px-1.5 py-1 border border-[#C5BFB3]"
                />
                <button
                  type="button"
                  onClick={() => removeVoter(v.id)}
                  className="col-span-1 text-red-600 hover:underline cursor-pointer text-center"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </details>
      </div>

      {/* Step 2: Candidate & Slip Details */}
      <div className="border border-[#DDD9D0] bg-white p-4 space-y-4">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#166534] text-white text-xs font-bold inline-flex items-center justify-center">
            ২
          </span>
          <h3 className="text-sm font-semibold text-[#1A1A19]">প্রার্থী ও স্লিপের তথ্য</h3>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSlipMode('poster')}
            className={`py-2.5 px-3 text-xs font-semibold border cursor-pointer ${
              slipMode === 'poster'
                ? 'bg-[#f59e0b] text-[#1A1A19] border-[#d97706]'
                : 'bg-[#FAF9F6] text-[#57534E] border-[#C5BFB3]'
            }`}
          >
            কাস্টম পোস্টার দিয়ে স্লিপ
          </button>
          <button
            type="button"
            onClick={() => setSlipMode('candidate')}
            className={`py-2.5 px-3 text-xs font-semibold border cursor-pointer ${
              slipMode === 'candidate'
                ? 'bg-[#166534] text-white border-[#14532d]'
                : 'bg-[#FAF9F6] text-[#57534E] border-[#C5BFB3]'
            }`}
          >
            প্রার্থীর তথ্য দিয়ে (পোস্টার ছাড়া)
          </button>
        </div>

        {slipMode === 'poster' ? (
          <div className="p-3 border border-dashed border-[#d97706] bg-[#fffbeb] space-y-2">
            <label className="block text-xs font-medium text-[#1A1A19]">
              স্লিপের উপরের কাস্টম পোস্টার/ব্যানার আপলোড করুন (JPG / PNG)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setPosterUrl(await compressImageToDataUrl(f, 900, 280, false));
              }}
              className="text-xs"
            />
            {posterUrl && (
              <img src={posterUrl} alt="Custom Poster" className="max-h-24 border border-[#DDD9D0]" />
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 border border-dashed border-[#86efac] bg-[#f0fdf4] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1A1A19]">প্রার্থীর ছবি</p>
                <p className="text-[11px] text-[#57534E]">স্পষ্ট মুখের ছবি (JPG / PNG)</p>
                <label className="mt-1.5 inline-block px-3 py-1.5 text-xs bg-[#166534] text-white cursor-pointer">
                  ছবি আপলোড
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setCandidatePhoto(await compressImageToDataUrl(f, 300, 340, false));
                    }}
                    className="hidden"
                  />
                </label>
              </div>
              {candidatePhoto && (
                <img src={candidatePhoto} alt="Candidate" className="w-12 h-14 object-cover border border-[#C5BFB3]" />
              )}
            </div>

            <div className="p-3 border border-dashed border-[#93c5fd] bg-[#eff6ff] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1A1A19]">মার্কার / প্রতীকের ছবি</p>
                <p className="text-[11px] text-[#57534E]">সাদা ব্যাকগ্রাউন্ড বা PNG মার্কা</p>
                <label className="mt-1.5 inline-block px-3 py-1.5 text-xs bg-[#1d4ed8] text-white cursor-pointer">
                  মার্কা আপলোড
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setSymbolPhoto(await compressImageToDataUrl(f, 300, 340, true));
                    }}
                    className="hidden"
                  />
                </label>
              </div>
              {symbolPhoto && (
                <img src={symbolPhoto} alt="Symbol" className="w-12 h-14 object-contain border border-[#C5BFB3] bg-white" />
              )}
            </div>
          </div>
        )}

        {/* Candidate text fields with individual font size controls */}
        <div className="p-3 border border-[#DDD9D0] bg-[#FAF9F6] space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">প্রার্থীর নাম</label>
              <div className="flex gap-1.5">
                <input
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={candidateNameSize} onChange={setCandidateNameSize} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">মার্কা/প্রতীকের নাম</label>
              <div className="flex gap-1.5">
                <input
                  value={symbolName}
                  onChange={(e) => setSymbolName(e.target.value)}
                  placeholder="যেমন: ধানের শীষ"
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={symbolNameSize} onChange={setSymbolNameSize} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">পদপ্রার্থীর ধরন</label>
              <div className="flex gap-1.5">
                <input
                  value={positionTitle}
                  onChange={(e) => setPositionTitle(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={positionSize} onChange={setPositionSize} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">নির্বাচনের শিরোনাম</label>
              <div className="flex gap-1.5">
                <input
                  value={electionTitle}
                  onChange={(e) => setElectionTitle(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={electionSize} onChange={setElectionSize} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">ভোটের তারিখ (ঐচ্ছিক)</label>
              <div className="flex gap-1.5">
                <input
                  value={voteDate}
                  onChange={(e) => setVoteDate(e.target.value)}
                  placeholder="যেমন: ১২ ফেব্রুয়ারি ২০২৬, সকাল ৮টা-বিকাল ৪টা"
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={voteDateSize} onChange={setVoteDateSize} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">ভোটকেন্দ্রের নাম (ঐচ্ছিক)</label>
              <div className="flex gap-1.5">
                <input
                  value={pollingCenter}
                  onChange={(e) => setPollingCenter(e.target.value)}
                  placeholder="যেমন: ১নং ওয়ার্ড সরকারি প্রাথমিক বিদ্যালয়"
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={pollingCenterSize} onChange={setPollingCenterSize} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">স্লোগান</label>
              <div className="flex gap-1.5">
                <input
                  value={slogan}
                  onChange={(e) => setSlogan(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={sloganSize} onChange={setSloganSize} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">সংক্ষিপ্ত আবেদন</label>
              <div className="flex gap-1.5">
                <input
                  value={appealText}
                  onChange={(e) => setAppealText(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={appealSize} onChange={setAppealSize} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">ভোটার এলাকার লেখা</label>
              <div className="flex gap-1.5">
                <input
                  value={voterAreaText}
                  onChange={(e) => setVoterAreaText(e.target.value)}
                  placeholder="PDF থেকে নেওয়া বা ম্যানুয়ালি লিখুন"
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={voterAreaSize} onChange={setVoterAreaSize} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A19] mb-1">মুদ্রণে / দোকানের নাম (ঐচ্ছিক)</label>
              <div className="flex gap-1.5">
                <input
                  value={printCredit}
                  onChange={(e) => setPrintCredit(e.target.value)}
                  placeholder="যেমন: মুদ্রণে: রেনেসা কম্পিউটার"
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white"
                />
                <SizeControl value={printCreditSize} onChange={setPrintCreditSize} />
              </div>
            </div>
          </div>
        </div>

        {/* Slip Design Templates */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#1A1A19]">স্লিপের ডিজাইন</p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['classic', '১. ক্লাসিক'],
                ['sidebar', '২. সাইডবার'],
                ['symbol', '৩. প্রতীক-ফোকাস'],
                ['minimal', '৪. মিনিমাল (কালি-সাশ্রয়ী)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTemplate(key)}
                className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                  template === key
                    ? 'bg-[#f0fdf4] text-[#166534] border-[#166534]'
                    : 'bg-white text-[#1A1A19] border-[#C5BFB3]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Page Setup & Colors */}
        <div className="p-3 border border-[#DDD9D0] bg-[#FAF9F6] grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#57534E] mb-1">প্রতি পাতায় স্লিপ</label>
            <select
              value={slipsPerPage}
              onChange={(e) => {
                setSlipsPerPage(Number(e.target.value) as 4 | 6 | 8 | 10 | 16 | 18);
                setCurrentPage(0);
              }}
              className="w-full px-2 py-1.5 text-xs border border-[#C5BFB3] bg-white"
            >
              <option value={8}>৮টি স্লিপ (স্ট্যান্ডার্ড)</option>
              <option value={6}>৬টি স্লিপ</option>
              <option value={4}>৪টি স্লিপ</option>
              <option value={10}>১০টি স্লিপ</option>
              <option value={16}>১৬টি স্লিপ</option>
              <option value={18}>১৮টি স্লিপ</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#57534E] mb-1">স্লিপের ফন্ট</label>
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border border-[#C5BFB3] bg-white"
            >
              <option value="Hind Siliguri">হিন্দ শিলিগুড়ি</option>
              <option value="SolaimanLipi, Noto Sans Bengali">সোলায়মান লিপি</option>
              <option value="Noto Sans Bengali">নোটো সান্স বাংলা</option>
              <option value="Kalpurush, Tiro Bangla, Noto Sans Bengali">কালপুরুষ</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#57534E] mb-1">মূল রং</label>
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="w-full h-8 border border-[#C5BFB3] bg-white p-0.5 cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#57534E] mb-1">মার্কা-লাইনের রং</label>
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="w-full h-8 border border-[#C5BFB3] bg-white p-0.5 cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#57534E] mb-1">পেজ মার্জিন (মিমি)</label>
            <input
              type="number"
              min={0}
              max={20}
              value={pageMarginMm}
              onChange={(e) => setPageMarginMm(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
              className="w-full px-2 py-1.5 text-xs border border-[#C5BFB3] bg-white"
            />
          </div>
        </div>

        {/* Field Toggles */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1A19]">স্লিপে ভোটারের যে তথ্য থাকবে</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#57534E]">ভোটারের লেখার সাইজ:</span>
              <SizeControl value={voterFontSize} onChange={setVoterFontSize} />
            </div>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#1A1A19]">
            {(
              [
                ['serial', 'ক্রমিক নং'],
                ['voterNo', 'ভোটার নং'],
                ['name', 'নাম'],
                ['guardian', 'পিতা/স্বামী'],
                ['mother', 'মাতা'],
                ['occupation', 'পেশা'],
                ['dob', 'জন্ম তারিখ'],
                ['address', 'ঠিকানা'],
                ['area', 'ভোটার এলাকা'],
                ['cutMarks', 'কাটার দাগ'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fields[key]}
                  onChange={(e) => setFields((prev) => ({ ...prev, [key]: e.target.checked }))}
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Step 3: Live A4 Preview, Print & PDF Download */}
      <div className="border border-[#DDD9D0] bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#166534] text-white text-xs font-bold inline-flex items-center justify-center">
              ৩
            </span>
            <h3 className="text-sm font-semibold text-[#1A1A19]">
              লাইভ প্রিভিউ, প্রিন্ট ও PDF ডাউনলোড (প্রতি পাতায় {slipsPerPage}টি স্লিপ)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  className="px-2.5 py-1.5 border border-[#C5BFB3] bg-white disabled:opacity-40 cursor-pointer"
                >
                  পূর্বের পাতা
                </button>
                <span className="px-2">
                  পাতা {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="px-2.5 py-1.5 border border-[#C5BFB3] bg-white disabled:opacity-40 cursor-pointer"
                >
                  পরের পাতা
                </button>
              </div>
            )}

            <select
              value={pageScope}
              onChange={(e) => setPageScope(e.target.value as 'all' | 'current' | 'range')}
              className="px-2.5 py-2 text-xs border border-[#C5BFB3] bg-white"
            >
              <option value="all">সব পাতা ({totalPages})</option>
              <option value="current">শুধু বর্তমান পাতা ({safePage + 1})</option>
              <option value="range">নির্দিষ্ট রেঞ্জ</option>
            </select>

            {pageScope === 'range' && (
              <div className="flex items-center gap-1 text-xs">
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={rangeStart}
                  onChange={(e) => setRangeStart(Math.max(1, Number(e.target.value) || 1))}
                  className="w-14 px-1.5 py-1.5 border border-[#C5BFB3] bg-white text-center"
                />
                <span>–</span>
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(Math.max(1, Number(e.target.value) || 1))}
                  className="w-14 px-1.5 py-1.5 border border-[#C5BFB3] bg-white text-center"
                />
              </div>
            )}

            <button
              type="button"
              disabled={filteredVoters.length === 0}
              onClick={handlePrintAll}
              className="px-4 py-2 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F1EFEA] disabled:opacity-40 cursor-pointer"
            >
              A4 প্রিন্ট করুন
            </button>
            <button
              type="button"
              disabled={exportingPdf || filteredVoters.length === 0}
              onClick={() => void handleDownloadPdf()}
              className="px-4 py-2 text-xs font-medium bg-[#166534] text-white hover:bg-[#14532d] disabled:opacity-50 cursor-pointer"
            >
              {exportingPdf ? `PDF তৈরি হচ্ছে (${pdfProgress})...` : 'PDF ডাউনলোড করুন'}
            </button>
          </div>
        </div>

        {/* Address Filter Bar */}
        <div className="space-y-2.5 p-3 border border-[#DDD9D0] bg-[#F8F7F4]">
          <div className="flex flex-col md:flex-row md:items-center gap-2.5">
            <label className="text-xs font-semibold text-[#1A1A19] shrink-0" htmlFor="voter-address-filter">
              ঠিকানা ফিল্টার:
            </label>

            <input
              type="search"
              value={addressSearch}
              onChange={(e) => {
                setAddressSearch(e.target.value);
                // Clear dropdown selection when typing so search always scans ALL voters
                if (addressFilter) setAddressFilter('');
                setCurrentPage(0);
              }}
              placeholder="ঠিকানা লিখে ফিল্টার করুন (একাধিক হলে কমা দিন, যেমন: গোকুলপুর, ধনীপাড়া)"
              aria-label="ঠিকানা লিখে ফিল্টার করুন"
              className="min-h-[38px] flex-1 px-3 py-1.5 text-xs border border-[#C5BFB3] bg-white focus:border-[#166534] focus:outline-none"
            />

            <select
              value={filterMatchMode}
              onChange={(e) => {
                setFilterMatchMode(e.target.value as 'first' | 'any');
                setCurrentPage(0);
              }}
              aria-label="ফিল্টার মিলানোর ধরন"
              className="min-h-[38px] px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white shrink-0"
            >
              <option value="first">প্রথম কমার আগের অংশ</option>
              <option value="any">সম্পূর্ণ ঠিকানা</option>
            </select>

            <select
              id="voter-address-filter"
              value={addressFilter}
              onChange={(e) => {
                setAddressFilter(e.target.value);
                // Clear typed search when selecting from dropdown so counts always match
                if (addressSearch) setAddressSearch('');
                setCurrentPage(0);
              }}
              className="min-h-[38px] px-2.5 py-1.5 text-xs border border-[#C5BFB3] bg-white md:max-w-[240px] w-full"
            >
              <option value="">সব ঠিকানা ({voters.length} জন)</option>
              {addressOptions.primary.length > 0 && (
                <optgroup label="প্রধান ঠিকানা (একক ও বেশি ভোটার)">
                  {addressOptions.primary.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.count} জন)
                    </option>
                  ))}
                </optgroup>
              )}
              {addressOptions.sub.length > 0 && (
                <optgroup label="সাব-ঠিকানা / যৌথ নাম">
                  {addressOptions.sub.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.count} জন)
                    </option>
                  ))}
                </optgroup>
              )}
              {addressOptions.minor.length > 0 && (
                <optgroup label="অন্যান্য / ১ জন">
                  {addressOptions.minor.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.count} জন)
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-[#57534E] whitespace-nowrap">
                দেখাচ্ছে: <strong className="text-[#1A1A19]">{filteredVoters.length}</strong> / {voters.length} জন
              </span>
              {hasAddressFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setAddressFilter('');
                    setAddressSearch('');
                    setCurrentPage(0);
                  }}
                  className="min-h-[32px] px-2.5 py-1 text-xs border border-[#881337]/40 text-[#881337] bg-white hover:bg-[#FDF2F4] cursor-pointer whitespace-nowrap"
                >
                  ফিল্টার মুছুন
                </button>
              )}
            </div>
          </div>

          {addressOptions.primary.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E5E0D8]">
              <span className="text-[11px] text-[#57534E] mr-1">দ্রুত নির্বাচন:</span>
              <button
                type="button"
                onClick={() => {
                  setAddressFilter('');
                  setAddressSearch('');
                  setCurrentPage(0);
                }}
                className={`px-2.5 py-1 text-[11px] border cursor-pointer ${
                  addressFilter === '' && addressSearch.trim() === ''
                    ? 'bg-[#166534] text-white border-[#166534]'
                    : 'bg-white text-[#1A1A19] border-[#C5BFB3] hover:border-[#166534]'
                }`}
              >
                সব ({voters.length})
              </button>
              {addressOptions.primary.slice(0, 8).map((opt) => {
                const active = addressFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setAddressFilter(active ? '' : opt.value);
                      if (addressSearch) setAddressSearch('');
                      setCurrentPage(0);
                    }}
                    className={`px-2.5 py-1 text-[11px] border cursor-pointer ${
                      active
                        ? 'bg-[#166534] text-white border-[#166534]'
                        : 'bg-white text-[#1A1A19] border-[#C5BFB3] hover:border-[#166534]'
                    }`}
                  >
                    {opt.label} ({opt.count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Live A4 Sheet Preview */}
        <div className="bg-[#334155] p-3 sm:p-5 overflow-auto">
          {filteredVoters.length === 0 ? (
            <div className="bg-white mx-auto max-w-[794px] p-12 text-center text-sm text-[#57534E] shadow-md">
              এই ঠিকানায় কোনো ভোটার পাওয়া যায়নি। অন্য ঠিকানা নির্বাচন করুন অথবা ফিল্টার মুছুন।
            </div>
          ) : (
            <div
              style={{
                fontFamily: `'${fontFamily}', 'Hind Siliguri', sans-serif`,
                padding: `${pageMarginMm}mm`,
              }}
              className="bg-white mx-auto max-w-[794px] shadow-md grid grid-cols-1 sm:grid-cols-2"
            >
              {pageVoters.map((v) => (
                <div
                  key={v.id}
                  style={{
                    minHeight:
                      slipsPerPage <= 4
                        ? '260px'
                        : slipsPerPage <= 6
                          ? '205px'
                          : slipsPerPage <= 10
                            ? '165px'
                            : slipsPerPage <= 16
                              ? '115px'
                              : '102px',
                  }}
                  className={`p-1.5 ${fields.cutMarks ? 'border border-dashed border-[#94a3b8]' : ''}`}
                  dangerouslySetInnerHTML={{ __html: buildSlipHtml(v) }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
