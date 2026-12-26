import { useEffect, useMemo, useState } from 'react';
import { Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { printHtmlContent } from '../toolHelpers.ts';

type InvoiceTemplateId =
  | 'rental-memo'
  | 'hotel-english'
  | 'rest-house'
  | 'retail-store'
  | 'workshop-green';

interface LineItem {
  id: string;
  col1: string; // Serial / Qty / Room No
  desc: string;
  qty: string; // Qty / Amount
  rate: string;
  total: string;
}

interface InvoiceConfig {
  topLabel: string;
  badgeText: string;
  shopName: string;
  tagline: string;
  proprietor: string;
  address: string;
  mobile: string;
  noteText: string;
  leftSig: string;
  rightSig: string;
  // Colors
  headerBg: string;
  titleColor: string;
  taglineColor: string;
  addressColor: string;
  mobileColor: string;
  tableHeaderColor: string;
  borderColor: string;
}

interface TemplateMeta {
  id: InvoiceTemplateId;
  label: string;
  subtitle: string;
  defaults: InvoiceConfig;
}

const TEMPLATES: TemplateMeta[] = [
  {
    id: 'rental-memo',
    label: '1. Rental / Sound Memo',
    subtitle: 'মোট, অগ্রিম, অবশিষ্ট ও বিঃদ্রঃ',
    defaults: {
      topLabel: '',
      badgeText: '',
      shopName: 'হার্ট টাচ সাউন্ড এন্ড লাইট',
      tagline: '',
      proprietor: '',
      address: 'শরতের বাজার, মমিনপুর, রংপুর।',
      mobile: 'মোবাঃ ০১৭৩৯১১১৯৫৭, ০১৬০৮৯৫৯৩৮৬',
      noteText: 'বিঃদ্রঃ মালামালের কোন ক্ষয়-ক্ষতি হলে ভাড়া গ্রহীতা দায়ভার/জরিমানা বহন করিবে।',
      leftSig: 'গ্রহীতার স্বাক্ষর',
      rightSig: 'কর্তৃপক্ষের স্বাক্ষর',
      headerBg: '#FFFFFF',
      titleColor: '#DC2626',
      taglineColor: '#1E293B',
      addressColor: '#2563EB',
      mobileColor: '#0284C7',
      tableHeaderColor: '#166534',
      borderColor: '#111827',
    },
  },
  {
    id: 'hotel-english',
    label: '2. Hotel / Food Bill',
    subtitle: 'ব্লু হেডার ব্যানার ও ইংরেজি ছক',
    defaults: {
      topLabel: '',
      badgeText: '',
      shopName: 'BANERJEE HOTEL',
      tagline: 'BENGALI FOOD & SNACKS AVAILABLE HERE',
      proprietor: 'Prop: S. Banerjee',
      address: 'BABURAO STREET, VELLORE-632004, TAMILNADU',
      mobile: 'Contact: 08220147211, 09791544852',
      noteText: '',
      leftSig: '',
      rightSig: 'Signature',
      headerBg: '#CFE0F5',
      titleColor: '#111827',
      taglineColor: '#1E293B',
      addressColor: '#1E293B',
      mobileColor: '#1E293B',
      tableHeaderColor: '#111827',
      borderColor: '#111827',
    },
  },
  {
    id: 'rest-house',
    label: '3. Rest House Cash Memo',
    subtitle: 'বিবরণ, রুম নং, সংখ্যা, টাকা',
    defaults: {
      topLabel: 'ক্যাশ মেমো',
      badgeText: '',
      shopName: 'চৌধুরী রেস্ট হাউজ',
      tagline: '',
      proprietor: '',
      address: 'সৈয়দপুর বাস টার্মিনাল, সৈয়দপুর, নীলফামারী।',
      mobile: 'মোবাঃ ০১৬২৮৩৫৯০২৮',
      noteText: '',
      leftSig: '',
      rightSig: 'ম্যানেজার স্বাক্ষর',
      headerBg: '#FFFFFF',
      titleColor: '#7E22CE',
      taglineColor: '#1E293B',
      addressColor: '#15803D',
      mobileColor: '#DC2626',
      tableHeaderColor: '#111827',
      borderColor: '#111827',
    },
  },
  {
    id: 'retail-store',
    label: '4. Retail Store Cash Memo',
    subtitle: 'সংখ্যা, বিবরণ, পরিমান, দর, টাকা',
    defaults: {
      topLabel: 'বিসমিল্লাহির রাহমানির রাহিম',
      badgeText: '',
      shopName: 'সাইফুল স্টোর',
      tagline: 'এখানে সকল প্রকার পাইকারী ও খুচরা স্টেশনারী মালামাল বিক্রয় করা হয়।',
      proprietor: 'প্রোঃ মোঃ হেলাল মিয়া',
      address: 'পাগলাপীর বেতগাড়ী রোড, পাগলাপীর, রংপুর',
      mobile: 'মোবাঃ ০১৩২৬-০১৮২৪৬',
      noteText: '',
      leftSig: 'ক্রেতার স্বাক্ষর',
      rightSig: 'বিক্রেতার স্বাক্ষর',
      headerBg: '#FFFFFF',
      titleColor: '#1E3A8A',
      taglineColor: '#1D4ED8',
      addressColor: '#1E293B',
      mobileColor: '#111827',
      tableHeaderColor: '#111827',
      borderColor: '#111827',
    },
  },
  {
    id: 'workshop-green',
    label: '5. Workshop Green Banner',
    subtitle: 'সবুজ ব্যানার, ক্যাশ/ধার ব্যাজ',
    defaults: {
      topLabel: 'বিসমিল্লাহির রাহমানির রাহিম',
      badgeText: 'ক্যাশ/ধার',
      shopName: 'ফাহিম ইঞ্জিনিয়ারিং ওয়ার্কশপ',
      tagline: 'তামা, পিতল, লোহা, ঢালাই লোহা, এ্যালুমিনিয়াম ধাতব যাবতীয় প্যাটার্ন কর্ম প্রস্তুতকারক প্রতিষ্ঠান',
      proprietor: 'প্রোপ্রাইটর- মোঃ রফিকুল ইসলাম',
      address: 'পাগলাপীর, বাজার, রংপুর।',
      mobile: 'মোবাইল নং- ০১৯৯৮-১৫৩৮৮৮',
      noteText: '',
      leftSig: 'ক্রেতার স্বাক্ষর',
      rightSig: 'বিক্রেতার স্বাক্ষর',
      headerBg: '#DCE8CB',
      titleColor: '#B91C1C',
      taglineColor: '#6B21A8',
      addressColor: '#111827',
      mobileColor: '#111827',
      tableHeaderColor: '#111827',
      borderColor: '#111827',
    },
  },
];

const STORAGE_KEY = 'renesh_invoice_maker_v1';

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch
  ));
}

function numVal(v: string): number {
  const n = parseFloat(v.replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function formatSerial(num: number, minDigits: number, lang: 'bn' | 'en'): string {
  const padded = String(Math.max(1, num)).padStart(minDigits, '0');
  if (lang === 'bn') {
    return padded.replace(/\d/g, (d) => BN_DIGITS[Number(d)] || d);
  }
  return padded;
}

export function InvoiceMakerEngine() {
  const [templateId, setTemplateId] = useState<InvoiceTemplateId>('rental-memo');
  const [config, setConfig] = useState<InvoiceConfig>(TEMPLATES[0].defaults);
  const [copiesMode, setCopiesMode] = useState<'dual' | 'single'>('dual');
  const [padMode, setPadMode] = useState<'blank' | 'filled'>('blank');
  const [showCutLine, setShowCutLine] = useState(true);
  const [fontScale, setFontScale] = useState(100);
  const [bodyHeightMm, setBodyHeightMm] = useState(76);

  // Auto multi-page serial numbering
  const [autoSerial, setAutoSerial] = useState(true);
  const [serialStart, setSerialStart] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [serialLang, setSerialLang] = useState<'bn' | 'en'>('bn');

  // Invoice Customer & Items
  const [serialNo, setSerialNo] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [advance, setAdvance] = useState('');
  const [inWords, setInWords] = useState('');
  const [items, setItems] = useState<LineItem[]>([
    { id: 'item-1', col1: '1', desc: 'সাউন্ড সিস্টেম ভাড়া', qty: '1', rate: '5000', total: '5000' },
  ]);

  const [tab, setTab] = useState<'shop' | 'items' | 'style'>('shop');

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { templateId?: InvoiceTemplateId; config?: InvoiceConfig };
        if (parsed.templateId) setTemplateId(parsed.templateId);
        if (parsed.config) setConfig((prev) => ({ ...prev, ...parsed.config }));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ templateId, config }));
    } catch {
      // Ignore quota errors
    }
  }, [templateId, config]);

  function selectTemplate(id: InvoiceTemplateId) {
    setTemplateId(id);
    const found = TEMPLATES.find((t) => t.id === id);
    if (found) {
      setConfig(found.defaults);
    }
    if (id === 'hotel-english') {
      setSerialLang('en');
    }
  }

  function updateConfig<K extends keyof InvoiceConfig>(key: K, value: InvoiceConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }

  const grandTotal = useMemo(() => {
    if (padMode === 'blank') return 0;
    return items.reduce((sum, item) => {
      const explicit = numVal(item.total);
      if (explicit > 0) return sum + explicit;
      return sum + numVal(item.qty) * numVal(item.rate);
    }, 0);
  }, [items, padMode]);

  const dueAmount = Math.max(0, grandTotal - numVal(advance));

  function updateItem(id: string, patch: Partial<LineItem>) {
    setItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const next = { ...row, ...patch };
        if (patch.qty !== undefined || patch.rate !== undefined) {
          const q = numVal(next.qty);
          const r = numVal(next.rate);
          if (q > 0 && r > 0) {
            next.total = String(q * r);
          }
        }
        return next;
      })
    );
  }

  const safePageCount = Math.max(1, Math.min(200, Math.floor(pageCount) || 1));
  const safeSerialStart = Math.max(1, Math.floor(serialStart) || 1);
  const totalMemos = copiesMode === 'dual' ? safePageCount * 2 : safePageCount;
  const lastSerialNum = safeSerialStart + totalMemos - 1;
  const serialPadDigits = Math.max(2, String(lastSerialNum).length);

  function renderSingleMemoHtml(overrideSerial?: string): string {
    const fs = (px: number) => `${(px * (fontScale / 100)).toFixed(1)}px`;
    const bc = config.borderColor;
    const isFilled = padMode === 'filled';
    const effectiveSerial = overrideSerial !== undefined ? overrideSerial : isFilled ? serialNo : '';

    const headerHtml = `
      <div style="background:${config.headerBg};padding:${config.headerBg !== '#FFFFFF' && config.headerBg !== '#ffffff' ? '8px 10px' : '2px 4px 4px'};text-align:center;position:relative;">
        ${config.topLabel ? `<div style="font-size:${fs(10)};font-weight:600;color:${config.addressColor};margin-bottom:2px;">${escapeHtml(config.topLabel)}</div>` : ''}
        ${config.badgeText ? `<div style="position:absolute;right:10px;top:8px;border:1.8px solid ${bc};border-radius:999px;padding:2px 10px;font-size:${fs(9.5)};font-weight:700;background:#fff;">${escapeHtml(config.badgeText)}</div>` : ''}
        <div style="font-size:${fs(22)};font-weight:800;color:${config.titleColor};line-height:1.15;">${escapeHtml(config.shopName)}</div>
        ${config.tagline ? `<div style="font-size:${fs(10.5)};font-weight:600;color:${config.taglineColor};margin-top:2px;">${escapeHtml(config.tagline)}</div>` : ''}
        ${config.proprietor ? `<div style="font-size:${fs(10.5)};font-weight:600;color:${config.addressColor};margin-top:1px;">${escapeHtml(config.proprietor)}</div>` : ''}
        ${config.address ? `<div style="font-size:${fs(11)};color:${config.addressColor};margin-top:1px;">${escapeHtml(config.address)}</div>` : ''}
        ${config.mobile ? `<div style="font-size:${fs(11.5)};font-weight:700;color:${config.mobileColor};margin-top:1px;">${escapeHtml(config.mobile)}</div>` : ''}
      </div>
      ${templateId === 'hotel-english'
        ? `<div style="border-top:1.5px solid ${bc};border-bottom:1.5px solid ${bc};height:3px;margin:2px 0 6px;"></div>`
        : `<div style="border-top:2.2px solid ${bc};margin:2px 0 6px;"></div>`}
    `;

    const dottedLine = (label: string, val: string) =>
      `<div style="display:flex;align-items:baseline;gap:4px;font-size:${fs(11)};margin-bottom:4px;"><span style="white-space:nowrap;font-weight:600;">${label}</span><span style="flex:1;border-bottom:1px dotted ${bc};min-height:14px;padding:0 4px;">${isFilled ? escapeHtml(val) : ''}</span></div>`;

    const metaHtml =
      templateId === 'hotel-english'
        ? `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-size:${fs(11)};margin:4px 0 8px;">
            <div style="flex:1;display:flex;gap:4px;"><span>Serial No.-</span><span style="flex:1;border-bottom:1px dotted ${bc};font-weight:${effectiveSerial ? '700' : '400'};padding:0 4px;">${escapeHtml(effectiveSerial)}</span></div>
            <div style="width:140px;display:flex;gap:4px;"><span>Date:</span><span style="flex:1;border-bottom:1px dotted ${bc};padding-left:4px;">${isFilled ? escapeHtml(invoiceDate) : ''}</span></div>
          </div>`
        : `<div style="margin-bottom:6px;">
            <div style="display:flex;justify-content:space-between;gap:16px;font-size:${fs(11)};margin-bottom:4px;">
              <div style="flex:1;display:flex;gap:4px;"><span>${templateId === 'workshop-green' ? 'সূত্রঃ-' : 'ক্রমিক নং-'}</span><span style="flex:1;border-bottom:1px dotted ${bc};font-weight:${effectiveSerial ? '700' : '400'};padding:0 4px;">${escapeHtml(effectiveSerial)}</span></div>
              <div style="width:140px;display:flex;gap:4px;"><span>তারিখঃ</span><span style="flex:1;border-bottom:1px dotted ${bc};">${isFilled ? escapeHtml(invoiceDate) : ''}</span></div>
            </div>
            ${dottedLine('নামঃ', customerName)}
            ${templateId !== 'rest-house' ? dottedLine('ঠিকানাঃ', customerAddress) : ''}
            ${templateId === 'rental-memo' ? dottedLine('মোবাইলঃ', customerMobile) : ''}
          </div>`;

    const rowsHtml = isFilled
      ? items
          .map((row) => {
            if (templateId === 'rental-memo') {
              return `<tr style="height:26px;">
                <td style="border-right:1px solid ${bc};padding:3px 4px;text-align:center;">${escapeHtml(row.col1)}</td>
                <td style="border-right:1px solid ${bc};padding:3px 6px;">${escapeHtml(row.desc)}</td>
                <td style="padding:3px 6px;text-align:right;">${escapeHtml(row.total)}</td>
              </tr>`;
            }
            if (templateId === 'hotel-english') {
              return `<tr style="height:26px;">
                <td style="border-right:1px solid ${bc};padding:3px 4px;text-align:center;">${escapeHtml(row.col1)}</td>
                <td style="border-right:1px solid ${bc};padding:3px 6px;">${escapeHtml(row.desc)}</td>
                <td style="border-right:1px solid ${bc};padding:3px 6px;text-align:right;">${escapeHtml(row.rate)}</td>
                <td style="padding:3px 6px;text-align:right;">${escapeHtml(row.total)}</td>
              </tr>`;
            }
            if (templateId === 'rest-house') {
              return `<tr style="height:26px;">
                <td style="border-right:1px solid ${bc};padding:3px 6px;">${escapeHtml(row.desc)}</td>
                <td style="border-right:1px solid ${bc};padding:3px 4px;text-align:center;">${escapeHtml(row.col1)}</td>
                <td style="border-right:1px solid ${bc};padding:3px 4px;text-align:center;">${escapeHtml(row.qty)}</td>
                <td style="padding:3px 6px;text-align:right;">${escapeHtml(row.total)}</td>
              </tr>`;
            }
            return `<tr style="height:26px;">
              <td style="border-right:1px solid ${bc};padding:3px 4px;text-align:center;">${escapeHtml(row.col1)}</td>
              <td style="border-right:1px solid ${bc};padding:3px 6px;">${escapeHtml(row.desc)}</td>
              <td style="border-right:1px solid ${bc};padding:3px 4px;text-align:center;">${escapeHtml(row.qty)}</td>
              <td style="border-right:1px solid ${bc};padding:3px 6px;text-align:right;">${escapeHtml(row.rate)}</td>
              <td style="padding:3px 6px;text-align:right;">${escapeHtml(row.total)}</td>
            </tr>`;
          })
          .join('')
      : '';

    let tableHtml = '';
    if (templateId === 'rental-memo') {
      tableHtml = `
        <table style="width:100%;border-collapse:collapse;border:1.4px solid ${bc};font-size:${fs(11)};">
          <thead>
            <tr style="border-bottom:1.4px solid ${bc};color:${config.tableHeaderColor};">
              <th style="width:44px;border-right:1px solid ${bc};padding:4px;">ক্রঃ নং</th>
              <th style="border-right:1px solid ${bc};padding:4px;">বিবরণ</th>
              <th style="width:92px;padding:4px;">টাকা</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="height:${bodyHeightMm - (isFilled ? items.length * 7 : 0)}mm;vertical-align:top;">
              <td style="border-right:1px solid ${bc};"></td>
              <td style="border-right:1px solid ${bc};"></td>
              <td></td>
            </tr>
            <tr style="border-top:1.2px solid ${bc};"><td style="border-right:1px solid ${bc};"></td><td style="border-right:1px solid ${bc};text-align:right;padding:3px 6px;font-weight:700;">মোট=</td><td style="padding:3px 6px;text-align:right;font-weight:700;">${isFilled ? grandTotal : ''}</td></tr>
            <tr style="border-top:1px solid ${bc};"><td style="border-right:1px solid ${bc};"></td><td style="border-right:1px solid ${bc};text-align:right;padding:3px 6px;font-weight:700;">অগ্রিম=</td><td style="padding:3px 6px;text-align:right;">${isFilled && advance ? escapeHtml(advance) : ''}</td></tr>
            <tr style="border-top:1px solid ${bc};"><td style="border-right:1px solid ${bc};"></td><td style="border-right:1px solid ${bc};text-align:right;padding:3px 6px;font-weight:700;">অবশিষ্ট=</td><td style="padding:3px 6px;text-align:right;font-weight:700;">${isFilled ? dueAmount : ''}</td></tr>
          </tbody>
        </table>`;
    } else if (templateId === 'hotel-english') {
      tableHtml = `
        <table style="width:100%;border-collapse:collapse;border:1.4px solid ${bc};font-size:${fs(11)};">
          <thead>
            <tr style="border-bottom:1.4px solid ${bc};color:${config.tableHeaderColor};">
              <th style="width:44px;border-right:1px solid ${bc};padding:4px;">SL NO</th>
              <th style="border-right:1px solid ${bc};padding:4px;">FOOD NAME</th>
              <th style="width:76px;border-right:1px solid ${bc};padding:4px;">RATE</th>
              <th style="width:92px;padding:4px;">AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="height:${bodyHeightMm - (isFilled ? items.length * 7 : 0)}mm;">
              <td style="border-right:1px solid ${bc};"></td>
              <td style="border-right:1px solid ${bc};"></td>
              <td style="border-right:1px solid ${bc};"></td>
              <td></td>
            </tr>
            <tr style="border-top:1.3px solid ${bc};"><td colspan="3" style="border-right:1px solid ${bc};text-align:right;padding:4px 8px;font-weight:700;">TOTAL AMOUNT</td><td style="padding:4px 6px;text-align:right;font-weight:700;">${isFilled ? grandTotal : ''}</td></tr>
          </tbody>
        </table>`;
    } else if (templateId === 'rest-house') {
      tableHtml = `
        <table style="width:100%;border-collapse:collapse;border:1.4px solid ${bc};font-size:${fs(11)};">
          <thead>
            <tr style="border-bottom:1.4px solid ${bc};color:${config.tableHeaderColor};">
              <th style="border-right:1px solid ${bc};padding:4px;">বিবরণ</th>
              <th style="width:62px;border-right:1px solid ${bc};padding:4px;">রুম নং</th>
              <th style="width:58px;border-right:1px solid ${bc};padding:4px;">সংখ্যা</th>
              <th style="width:88px;padding:4px;">টাকা</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="height:${bodyHeightMm - (isFilled ? items.length * 7 : 0)}mm;">
              <td style="border-right:1px solid ${bc};"></td>
              <td style="border-right:1px solid ${bc};"></td>
              <td style="border-right:1px solid ${bc};"></td>
              <td></td>
            </tr>
            <tr style="border-top:1.3px solid ${bc};"><td colspan="3" style="border-right:1px solid ${bc};text-align:right;padding:4px 8px;font-weight:700;">সর্বমোট=</td><td style="padding:4px 6px;text-align:right;font-weight:700;">${isFilled ? grandTotal : ''}</td></tr>
          </tbody>
        </table>`;
    } else {
      tableHtml = `
        <table style="width:100%;border-collapse:collapse;border:1.4px solid ${bc};font-size:${fs(11)};">
          <thead>
            <tr style="border-bottom:1.4px solid ${bc};color:${config.tableHeaderColor};">
              <th style="width:44px;border-right:1px solid ${bc};padding:4px;">সংখ্যা</th>
              <th style="border-right:1px solid ${bc};padding:4px;">বিবরণ</th>
              <th style="width:56px;border-right:1px solid ${bc};padding:4px;">পরিমান</th>
              <th style="width:58px;border-right:1px solid ${bc};padding:4px;">দর</th>
              <th style="width:84px;padding:4px;">টাকা</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr style="height:${bodyHeightMm - (isFilled ? items.length * 7 : 0)}mm;">
              <td style="border-right:1px solid ${bc};"></td>
              <td style="border-right:1px solid ${bc};"></td>
              <td style="border-right:1px solid ${bc};"></td>
              <td style="border-right:1px solid ${bc};"></td>
              <td></td>
            </tr>
            <tr style="border-top:1.3px solid ${bc};"><td colspan="4" style="border-right:1px solid ${bc};text-align:right;padding:4px 8px;font-weight:700;">মোট=</td><td style="padding:4px 6px;text-align:right;font-weight:700;">${isFilled ? grandTotal : ''}</td></tr>
          </tbody>
        </table>`;
    }

    const footerHtml = `
      <div style="margin-top:6px;flex-shrink:0;">
        ${templateId !== 'hotel-english' ? dottedLine('কথায়ঃ', inWords) : ''}
        ${config.noteText ? `<div style="font-size:${fs(10)};font-weight:600;margin-top:2px;color:#1E293B;">${escapeHtml(config.noteText)}</div>` : ''}
        <div style="display:flex;justify-content:space-between;margin-top:20px;font-size:${fs(11)};font-weight:600;">
          <div>${config.leftSig ? escapeHtml(config.leftSig) : ''}</div>
          <div>${config.rightSig ? escapeHtml(config.rightSig) : ''}</div>
        </div>
      </div>
    `;

    return `<div style="padding:8px 12px;background:#fff;color:#111;font-family:'Hind Siliguri','Noto Sans Bengali',Arial,sans-serif;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">
      <div>${headerHtml}${metaHtml}${tableHtml}</div>
      ${footerHtml}
    </div>`;
  }

  function buildSheetHtmlForPage(pageIndex: number, isLastPage: boolean): string {
    const breakRule = isLastPage
      ? 'page-break-after:auto;break-after:auto;'
      : 'page-break-after:always;break-after:page;';

    const effectiveLang: 'bn' | 'en' = templateId === 'hotel-english' ? 'en' : serialLang;

    if (copiesMode === 'dual') {
      const leftSerial = autoSerial
        ? formatSerial(safeSerialStart + pageIndex * 2, serialPadDigits, effectiveLang)
        : undefined;
      const rightSerial = autoSerial
        ? formatSerial(safeSerialStart + pageIndex * 2 + 1, serialPadDigits, effectiveLang)
        : undefined;
      return `<div class="inv-sheet" style="display:grid;grid-template-columns:1fr 1fr;width:297mm;height:209mm;max-height:209mm;padding:5mm 6mm;background:#fff;box-sizing:border-box;overflow:hidden;${breakRule}">
          <div style="${showCutLine ? 'border-right:1px dashed #94a3b8;' : ''}padding-right:4mm;height:100%;box-sizing:border-box;overflow:hidden;">${renderSingleMemoHtml(leftSerial)}</div>
          <div style="padding-left:4mm;height:100%;box-sizing:border-box;overflow:hidden;">${renderSingleMemoHtml(rightSerial)}</div>
        </div>`;
    }

    const singleSerial = autoSerial
      ? formatSerial(safeSerialStart + pageIndex, serialPadDigits, effectiveLang)
      : undefined;
    return `<div class="inv-sheet" style="width:297mm;height:209mm;max-height:209mm;padding:5mm 6mm;background:#fff;box-sizing:border-box;overflow:hidden;${breakRule}">${renderSingleMemoHtml(singleSerial)}</div>`;
  }

  const previewSheetHtml = buildSheetHtmlForPage(0, true);

  function handlePrintLandscape() {
    const pagesHtml = Array.from({ length: safePageCount }, (_, idx) =>
      buildSheetHtmlForPage(idx, idx === safePageCount - 1)
    ).join('');
    printHtmlContent(
      '',
      pagesHtml,
      `@page { size: A4 landscape; margin: 0mm !important; } html, body { margin: 0 !important; padding: 0 !important; width: 297mm; background: #fff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } .inv-sheet { width: 297mm !important; height: 209mm !important; max-height: 209mm !important; padding: 5mm 6mm !important; box-sizing: border-box !important; overflow: hidden !important; page-break-inside: avoid !important; break-inside: avoid !important; }`
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Landscape Print Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DDD9D0]">
        <div>
          <h3 className="font-serif text-xl font-medium text-[#1A1A19]">
            Invoice / Cash Memo Maker (৫টি ফরম্যাট — A4 Landscape)
          </h3>
          <p className="text-xs text-[#57534E]">
            ফাঁকা ক্যাশ মেমো প্যাড অথবা পূরণকৃত বিল তৈরি করুন এবং এক পাতায় ২ কপি ল্যান্ডস্কেপ প্রিন্ট করুন।
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const t = TEMPLATES.find((x) => x.id === templateId);
              if (t) setConfig(t.defaults);
            }}
            className="inline-flex items-center gap-1 min-h-[38px] px-3 text-xs border border-[#C5BFB3] bg-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            রিসেট
          </button>
          <button
            type="button"
            onClick={handlePrintLandscape}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 text-xs font-semibold bg-[#059669] text-white hover:bg-[#047857] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Landscape প্রিন্ট / PDF
          </button>
        </div>
      </div>

      {/* 5 Format Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => selectTemplate(tpl.id)}
            className={`p-2.5 text-left border cursor-pointer transition-all ${
              tpl.id === templateId
                ? 'border-[#1B365D] bg-[#EFF6FF] ring-1 ring-[#1B365D]'
                : 'border-[#DDD9D0] bg-white hover:border-[#1B365D]/60'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-sm border border-black/15 shrink-0" style={{ backgroundColor: tpl.defaults.headerBg === '#FFFFFF' ? tpl.defaults.titleColor : tpl.defaults.headerBg }} />
              <span className="text-[11px] font-semibold truncate">{tpl.label}</span>
            </div>
            <p className="mt-1 text-[10px] text-[#57534E] line-clamp-1">{tpl.subtitle}</p>
          </button>
        ))}
      </div>

      {/* Mode Switchers */}
      <div className="flex flex-wrap items-center gap-3 p-3 border border-[#DDD9D0] bg-[#FAF9F6] text-xs">
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setPadMode('blank')} className={`px-3 py-1.5 border cursor-pointer ${padMode === 'blank' ? 'bg-[#1B365D] text-white border-[#1B365D]' : 'bg-white border-[#C5BFB3]'}`}>ফাঁকা প্যাড (Blank)</button>
          <button type="button" onClick={() => setPadMode('filled')} className={`px-3 py-1.5 border cursor-pointer ${padMode === 'filled' ? 'bg-[#1B365D] text-white border-[#1B365D]' : 'bg-white border-[#C5BFB3]'}`}>পূরণকৃত বিল (Filled)</button>
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setCopiesMode('dual')} className={`px-3 py-1.5 border cursor-pointer ${copiesMode === 'dual' ? 'bg-[#0F766E] text-white border-[#0F766E]' : 'bg-white border-[#C5BFB3]'}`}>২ কপি (পাশাপাশি)</button>
          <button type="button" onClick={() => setCopiesMode('single')} className={`px-3 py-1.5 border cursor-pointer ${copiesMode === 'single' ? 'bg-[#0F766E] text-white border-[#0F766E]' : 'bg-white border-[#C5BFB3]'}`}>১ কপি (সম্পূর্ণ)</button>
        </div>
        {copiesMode === 'dual' && (
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={showCutLine} onChange={(e) => setShowCutLine(e.target.checked)} />
            মাঝখানে কাটার দাগ
          </label>
        )}

        <div className="w-full pt-2.5 mt-1 border-t border-[#E5E0D8] flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 font-semibold text-[#1B365D] cursor-pointer">
            <input
              type="checkbox"
              checked={autoSerial}
              onChange={(e) => setAutoSerial(e.target.checked)}
            />
            অটো ক্রমিক নং (Serial)
          </label>
          {autoSerial && (
            <>
              <label className="inline-flex items-center gap-1.5">
                শুরু:
                <input
                  type="number"
                  min={1}
                  max={99999}
                  value={serialStart}
                  onChange={(e) => setSerialStart(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 px-2 py-1 border border-[#C5BFB3] bg-white text-xs text-center"
                />
              </label>
              <label className="inline-flex items-center gap-1.5">
                পাতা সংখ্যা:
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={pageCount}
                  onChange={(e) => setPageCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                  className="w-16 px-2 py-1 border border-[#C5BFB3] bg-white text-xs text-center"
                />
              </label>
              <select
                value={serialLang}
                onChange={(e) => setSerialLang(e.target.value as 'bn' | 'en')}
                aria-label="ক্রমিক সংখ্যার ভাষা"
                className="px-2 py-1 border border-[#C5BFB3] bg-white text-xs"
              >
                <option value="bn">বাংলা (০১, ০২...)</option>
                <option value="en">English (01, 02...)</option>
              </select>
              <span className="px-2.5 py-1 bg-[#F0FDFA] border border-[#0F766E]/30 text-[#0F766E] font-semibold">
                প্রিন্ট হবে: {formatSerial(safeSerialStart, serialPadDigits, serialLang)} → {formatSerial(lastSerialNum, serialPadDigits, serialLang)} ({safePageCount} পাতা / {totalMemos}টি মেমো)
              </span>
            </>
          )}
        </div>
      </div>

      {/* Editor + Live Landscape Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-4 space-y-3">
          <div className="grid grid-cols-3 border border-[#DDD9D0] bg-white divide-x divide-[#EBE7DF]">
            {([
              ['shop', 'দোকানের তথ্য'],
              ['items', 'বিল / আইটেম'],
              ['style', 'রঙ ও সাইজ'],
            ] as const).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={`py-2 text-xs font-semibold cursor-pointer ${tab === k ? 'bg-[#1B365D] text-white' : 'text-[#57534E]'}`}>
                {label}
              </button>
            ))}
          </div>

          <div className="border border-[#DDD9D0] bg-white p-4 space-y-2.5">
            {tab === 'shop' && (
              <>
                <input value={config.topLabel} onChange={(e) => updateConfig('topLabel', e.target.value)} placeholder="উপরের লেখা (বিসমিল্লাহ / ক্যাশ মেমো)" className="w-full px-3 py-1.5 border border-[#C5BFB3] text-xs" />
                <input value={config.badgeText} onChange={(e) => updateConfig('badgeText', e.target.value)} placeholder="ডান পাশের ব্যাজ (যেমন: ক্যাশ/ধার)" className="w-full px-3 py-1.5 border border-[#C5BFB3] text-xs" />
                <input value={config.shopName} onChange={(e) => updateConfig('shopName', e.target.value)} placeholder="দোকান / প্রতিষ্ঠানের নাম" className="w-full px-3 py-1.5 border border-[#C5BFB3] text-sm font-medium" />
                <input value={config.tagline} onChange={(e) => updateConfig('tagline', e.target.value)} placeholder="স্লোগান / কাজের বিবরণ" className="w-full px-3 py-1.5 border border-[#C5BFB3] text-xs" />
                <input value={config.proprietor} onChange={(e) => updateConfig('proprietor', e.target.value)} placeholder="প্রোপ্রাইটর নাম" className="w-full px-3 py-1.5 border border-[#C5BFB3] text-xs" />
                <input value={config.address} onChange={(e) => updateConfig('address', e.target.value)} placeholder="ঠিকানা" className="w-full px-3 py-1.5 border border-[#C5BFB3] text-xs" />
                <input value={config.mobile} onChange={(e) => updateConfig('mobile', e.target.value)} placeholder="মোবাইল নম্বর" className="w-full px-3 py-1.5 border border-[#C5BFB3] text-xs" />
                <textarea rows={2} value={config.noteText} onChange={(e) => updateConfig('noteText', e.target.value)} placeholder="শর্তাবলী / বিঃদ্রঃ (ঐচ্ছিক)" className="w-full px-3 py-1.5 border border-[#C5BFB3] text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input value={config.leftSig} onChange={(e) => updateConfig('leftSig', e.target.value)} placeholder="বাম স্বাক্ষর" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={config.rightSig} onChange={(e) => updateConfig('rightSig', e.target.value)} placeholder="ডান স্বাক্ষর" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                </div>
              </>
            )}

            {tab === 'items' && (
              <>
                {padMode === 'blank' && (
                  <p className="text-[11px] p-2 bg-[#FFFBEB] border border-[#F59E0B]/30 text-[#92400E]">
                    বিলের তথ্য প্রিভিউতে দেখতে উপরে <strong>&quot;পূরণকৃত বিল (Filled)&quot;</strong> সিলেক্ট করুন।
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <input value={serialNo} onChange={(e) => setSerialNo(e.target.value)} placeholder="ক্রমিক / সূত্র নং" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} placeholder="তারিখ" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                </div>
                <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="ক্রেতা / গ্রাহকের নাম" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                <input value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} placeholder="ক্রেতার ঠিকানা" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                <input value={customerMobile} onChange={(e) => setCustomerMobile(e.target.value)} placeholder="ক্রেতার মোবাইল" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />

                <div className="space-y-2 pt-2 border-t border-[#EBE7DF]">
                  {items.map((row, idx) => (
                    <div key={row.id} className="p-2 border border-[#DDD9D0] bg-[#FAF9F7] space-y-1.5">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span>আইটেম #{idx + 1}</span>
                        <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== row.id))} className="text-[#881337] cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                      </div>
                      <input value={row.desc} onChange={(e) => updateItem(row.id, { desc: e.target.value })} placeholder="বিবরণ" className="w-full px-2 py-1 border border-[#C5BFB3] bg-white text-xs" />
                      <div className="grid grid-cols-4 gap-1">
                        <input value={row.col1} onChange={(e) => updateItem(row.id, { col1: e.target.value })} placeholder="ক্রঃ/রুম" className="px-1.5 py-1 border border-[#C5BFB3] bg-white text-[11px]" />
                        <input value={row.qty} onChange={(e) => updateItem(row.id, { qty: e.target.value })} placeholder="পরিমান" className="px-1.5 py-1 border border-[#C5BFB3] bg-white text-[11px]" />
                        <input value={row.rate} onChange={(e) => updateItem(row.id, { rate: e.target.value })} placeholder="দর" className="px-1.5 py-1 border border-[#C5BFB3] bg-white text-[11px]" />
                        <input value={row.total} onChange={(e) => updateItem(row.id, { total: e.target.value })} placeholder="টাকা" className="px-1.5 py-1 border border-[#C5BFB3] bg-white text-[11px]" />
                      </div>
                    </div>
                  ))}
                  <button type="button" onClick={() => setItems((p) => [...p, { id: `item-${Date.now()}`, col1: String(p.length + 1), desc: '', qty: '1', rate: '', total: '' }])} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-[#1B365D] text-white cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> আইটেম যোগ করুন
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EBE7DF]">
                  <input value={advance} onChange={(e) => setAdvance(e.target.value)} placeholder="অগ্রিম (Advance)" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={inWords} onChange={(e) => setInWords(e.target.value)} placeholder="কথায় (In words)" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                </div>
              </>
            )}

            {tab === 'style' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                  <label>হেডার ব্যাকগ্রাউন্ড<input type="color" value={config.headerBg} onChange={(e) => updateConfig('headerBg', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" /></label>
                  <label>শিরোনাম রঙ<input type="color" value={config.titleColor} onChange={(e) => updateConfig('titleColor', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" /></label>
                  <label>স্লোগান রঙ<input type="color" value={config.taglineColor} onChange={(e) => updateConfig('taglineColor', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" /></label>
                  <label>ঠিকানা রঙ<input type="color" value={config.addressColor} onChange={(e) => updateConfig('addressColor', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" /></label>
                  <label>মোবাইল রঙ<input type="color" value={config.mobileColor} onChange={(e) => updateConfig('mobileColor', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" /></label>
                  <label>বর্ডার রঙ<input type="color" value={config.borderColor} onChange={(e) => updateConfig('borderColor', e.target.value)} className="mt-1 block h-8 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" /></label>
                </div>
                <label className="block text-xs font-medium">
                  লেখার সাইজ ({fontScale}%)
                  <input type="range" min={82} max={118} value={fontScale} onChange={(e) => setFontScale(Number(e.target.value))} className="mt-1 w-full" />
                </label>
                <label className="block text-xs font-medium">
                  টেবিল ঘরের উচ্চতা ({bodyHeightMm}mm)
                  <input type="range" min={50} max={108} value={bodyHeightMm} onChange={(e) => setBodyHeightMm(Number(e.target.value))} className="mt-1 w-full" />
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Live Landscape Sheet Preview */}
        <div className="xl:col-span-8 border border-[#DDD9D0] bg-[#475569] p-3 sm:p-4 overflow-auto">
          <div className="mx-auto shadow-xl" style={{ width: 'fit-content' }}>
            <div dangerouslySetInnerHTML={{ __html: previewSheetHtml }} />
          </div>
        </div>
      </div>
    </div>
  );
}
