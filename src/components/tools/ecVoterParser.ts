import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ES_COMPAT_SHIM } from './esCompatShim.ts';

let workerInitialized = false;

async function ensurePdfWorker(): Promise<void> {
  if (workerInitialized) return;
  try {
    // Wrap worker in a Blob with explicit text/javascript MIME and ES compat shim
    // so shared hosts and older browsers (e.g. Chrome 109 / Windows 7) work cleanly.
    const res = await fetch(pdfWorkerUrl);
    if (res.ok) {
      const code = await res.text();
      const wrapped = code.includes('Promise.try') && code.includes('__renesa_es_compat__')
        ? code
        : `/* __renesa_es_compat__ */\n${ES_COMPAT_SHIM}\n${code}`;
      const blobUrl = URL.createObjectURL(new Blob([wrapped], { type: 'text/javascript' }));
      pdfjsLib.GlobalWorkerOptions.workerSrc = blobUrl;
      workerInitialized = true;
      return;
    }
  } catch {
    // Fallback to direct URL or in-memory worker below
  }
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  workerInitialized = true;
}

export interface ParsedVoterRecord {
  id: string;
  serial: string;
  voterNo: string;
  name: string;
  guardian: string;
  mother: string;
  occupation: string;
  dob: string;
  address: string;
  area: string;
}

export interface EcPdfParseResult {
  voters: ParsedVoterRecord[];
  voterArea: string;
}

const BN_DIGITS: Record<string, number> = {
  '০': 0,
  '১': 1,
  '২': 2,
  '৩': 3,
  '৪': 4,
  '৫': 5,
  '৬': 6,
  '৭': 7,
  '৮': 8,
  '৯': 9,
};

function banglaSerialToNumber(serial: string): number {
  let num = 0;
  for (const ch of serial) {
    if (ch in BN_DIGITS) {
      num = num * 10 + BN_DIGITS[ch];
    } else if (ch >= '0' && ch <= '9') {
      num = num * 10 + Number(ch);
    }
  }
  return num;
}

/**
 * Normalizes common SutonnyMJ / Bijoy-artifact characters and pre-base vowel ordering
 * when a PDF's ToUnicode CMap produces legacy-encoded Bengali text.
 */
function normalizeEcText(raw: string): string {
  let text = raw.replace(/\u200c|\u200d/g, '').replace(/\r/g, '');

  const hasLegacy =
    /[ÏÐĐ¡£¦©«êïîûýĥĤĦĨĩįİıĲĳĴĵĶķĸĹĺĻļĽľĿŀŁłŃńŅņŇňŉŊŋŌōŎŏŐőŒœŔŕŖŗŘřŚśŜŝŞşŠšŢţŤťŦŧŨũŪūŬŭŮůŲųŴŵŶŷŸŹźŻżŽžſƀƁƂƃƄąĆĉĒēĔĕĖėĘęĚěĜĝĞğĠġĢģåË\u008C\u008EƏ]/.test(
      text
    );
  const hasVisualOrder =
    hasLegacy ||
    /(?:^|[\s:：.,(])[\u09BF\u09C7\u09C8][\u0995-\u09B9]|আিম|রিশ|রিফ|মিজ|িপতা|িঠকানা|তািরখ/.test(text);

  // Step 1: Convert SutonnyMJ / Windows-1252 mojibake glyphs to visual-order Bengali
  // (Keep Ï as \u09C7 and Ð as \u09C8 so Step 2 reorders them uniformly in one single pass!)
  if (hasLegacy) {
    const glyphReplacements: [RegExp, string][] = [
      [/গŽফার/g, 'গফ্ফার'],
      [/Ž|\u008E/g, 'গু'],
      [/Ə/g, 'ন্দু'],
      [/Ĥ|ģ/g, 'ন্দ'],
      [/ĥ/g, 'ন্ম'],
      [/Ħ|Ę/g, 'ন্ধ'],
      [/ė|Ė|Ď/g, 'দ্দ'],
      [/ĺ/g, 'ব্দ'],
      [/ƀ/g, 'সু'],
      [/ƃ/g, 'দু'],
      [/Ɓ/g, 'রু'],
      [/Ƃ/g, 'শু'],
      [/Ƅ/g, 'হু'],
      [/ƣ/g, 'কু'],
      [/ſ/g, 'নু'],
      [/Ř|Ŏ/g, 'শ্র'],
      [/ħ|ę/g, 'ন্দ্র'],
      [/Œ|\u008C|ž|Ź/g, 'ঞ্জ'],
      [/û|Ċ|ŷ/g, 'ঞ্চ'],
      [/š|Š/g, 'ষ্ট'],
      [/Ş/g, 'স্ট'],
      [/ş/g, 'ষ্ঠ'],
      [/Ĕ|ĕ|Ũ/g, 'ত্র'],
      [/Č|ē|Ē|Ŧ/g, 'ত্ত'],
      [/Đ/g, 'ত্ন'],
      [/Ō|Ĺ|Ŋ/g, 'ল্ল'],
      [/Ň|ł/g, 'ম্ম'],
      [/õ|ź/g, 'জ্জ'],
      [/ļ/g, 'ব্ব'],
      [/Ĩ|ŉ/g, 'ন্ন'],
      [/Ģ|Ĝ|ĝ/g, 'ন্ত'],
      [/ý/g, 'ঞ্জ'],
      [/×/g, 'ক্ত'],
      [/Ù|ŵ/g, 'ক্ষ'],
      [/Ľ/g, 'ব্র'],
      [/Ĵ/g, 'প্র'],
      [/Ů/g, 'স্ব'],
      [/Ű/g, 'স্র'],
      [/ű/g, 'স্ত্র'],
      [/å|ğ/g, 'গ্র'],
      [/ı/g, 'প্ল'],
      [/Ĳ/g, 'প্প'],
      [/ĳ/g, 'প্ন'],
      [/ą|ŋ/g, 'ন্ট'],
      [/ś|Ś/g, 'শ্ব'],
      [/ř/g, 'শ্য'],
      [/ŝ/g, 'ষ্ণ'],
      [/ů/g, 'স্ম'],
      [/ũ|Ū/g, 'স্ত'],
      [/ū/g, 'ৎস্ন'],
      [/ń/g, 'ম্ব'],
      [/į/g, 'ন্য'],
      [/Ő/g, 'ল্প'],
      [/ê|ĉ/g, 'ঙ্গ'],
      [/ï|î/g, 'চ্চ'],
      [/¡|¦/g, 'ৎ'],
      [/Ë/g, '্য'],
      [/Ð/g, '\u09C8'],
      [/Ï|«/g, '\u09C7'],
    ];
    for (const [pattern, replacement] of glyphReplacements) {
      text = text.replace(pattern, replacement);
    }
  }

  // Step 2: Reorder visual-order pre-base vowels (ি, ে, ৈ) ONCE, then collapse ে+া -> ো
  if (hasVisualOrder) {
    text = text
      .replace(
        /([\u09BF\u09C7\u09C8])\s*([\u0995-\u09B9\u09DC-\u09DF](?:\u09CD[\u0995-\u09B9\u09DC-\u09DF])*)/g,
        '$2$1'
      )
      .replace(/\u09C7\u09BE/g, '\u09CB')
      .replace(/\u09C7\u09D7/g, '\u09CC');
  }

  return text;
}

interface TextItemBox {
  str: string;
  x: number;
  y: number;
  w: number;
}

function itemsToLines(items: TextItemBox[]): string[] {
  if (items.length === 0) return [];
  // Sort top-to-bottom (y desc), then left-to-right (x asc)
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(b.y - a.y) > 4) return b.y - a.y;
    return a.x - b.x;
  });

  const lines: { y: number; parts: TextItemBox[] }[] = [];
  for (const item of sorted) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - item.y) <= 4) {
      last.parts.push(item);
    } else {
      lines.push({ y: item.y, parts: [item] });
    }
  }

  return lines.map((line) => {
    const ordered = [...line.parts].sort((a, b) => a.x - b.x);
    let out = '';
    for (let i = 0; i < ordered.length; i++) {
      const curr = ordered[i];
      if (i > 0) {
        const prev = ordered[i - 1];
        const gap = curr.x - (prev.x + prev.w);
        if (gap > 2.2) {
          out += ' ';
        }
      }
      out += curr.str;
    }
    return out.replace(/\s+/g, ' ').trim();
  });
}

function detectColumnBounds(items: TextItemBox[], pageWidth: number): [number, number] {
  const anchorXs = items
    .filter((i) => /^[০-৯0-9]{1,5}\./.test(i.str.trim()))
    .map((i) => i.x)
    .sort((a, b) => a - b);

  const clusters: number[] = [];
  for (const x of anchorXs) {
    if (clusters.length === 0 || x - clusters[clusters.length - 1] > pageWidth * 0.14) {
      clusters.push(x);
    }
  }

  if (clusters.length >= 3) {
    return [clusters[1] - 4, clusters[2] - 4];
  }
  if (clusters.length === 2) {
    const step = clusters[1] - clusters[0];
    return [clusters[1] - 4, clusters[1] + step - 4];
  }
  return [pageWidth * 0.34, pageWidth * 0.65];
}

/**
 * Extracts text from a Bangladesh EC Voter List PDF, separating the 3-column grid
 * on each page so voter blocks never interleave across columns.
 */
export async function parseBangladeshEcPdfFiles(files: File[]): Promise<EcPdfParseResult> {
  await ensurePdfWorker();
  const allColumnBlocks: string[] = [];
  let detectedArea = '';

  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();

      const items: TextItemBox[] = [];
      for (const rawItem of content.items) {
        if (!('str' in rawItem) || !rawItem.str.trim()) continue;
        const transform = rawItem.transform;
        items.push({
          str: rawItem.str,
          x: transform[4],
          y: transform[5],
          w: 'width' in rawItem ? rawItem.width : 0,
        });
      }

      if (items.length === 0) continue;

      // Check header text for voter area
      const fullPageLines = itemsToLines(items).map(normalizeEcText);
      if (!detectedArea) {
        for (const line of fullPageLines.slice(0, 10)) {
          const areaMatch = line.match(/ভোটার এলাকার নাম\s*[:：]\s*(.+?)(?:\s+ভোটার এলাকার|$)/);
          if (areaMatch && areaMatch[1].trim()) {
            detectedArea = areaMatch[1].trim();
            break;
          }
        }
      }

      // Exclude page header items above the first voter serial anchor so headers never leak into voter boxes
      const anchorItems = items.filter((i) => /^[০-৯0-9]{1,5}\./.test(i.str.trim()));
      const maxAnchorY = anchorItems.length > 0 ? Math.max(...anchorItems.map((i) => i.y)) + 8 : viewport.height;
      const bodyItems = items.filter((i) => i.y <= maxAnchorY);

      // Split page body into 3 vertical column bands using detected anchor X coordinates
      const [col1End, col2End] = detectColumnBounds(bodyItems, viewport.width);

      const col1 = itemsToLines(bodyItems.filter((i) => i.x < col1End));
      const col2 = itemsToLines(bodyItems.filter((i) => i.x >= col1End && i.x < col2End));
      const col3 = itemsToLines(bodyItems.filter((i) => i.x >= col2End));

      allColumnBlocks.push(
        normalizeEcText(col1.join('\n')),
        normalizeEcText(col2.join('\n')),
        normalizeEcText(col3.join('\n'))
      );
    }
  }

  const voters = parseEcVoterBlocks(allColumnBlocks.join('\n'), detectedArea);
  return { voters, voterArea: detectedArea };
}

export function parseEcVoterBlocks(text: string, defaultArea = ''): ParsedVoterRecord[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const records: ParsedVoterRecord[] = [];
  let current: ParsedVoterRecord | null = null;
  let lastField: 'name' | 'voterNo' | 'guardian' | 'mother' | 'occupation' | 'address' | null = null;

  const flushCurrent = () => {
    if (!current) return;
    const isDeletedOrMigrated =
      !current.voterNo &&
      (!current.name || /মাইগ্রেট|কর্তন/.test(current.name));
    if (!isDeletedOrMigrated && current.name) {
      records.push(current);
    }
    current = null;
    lastField = null;
  };

  for (const line of lines) {
    // Match start of a voter block: "০০১. নাম: মোঃ সাইদুল ইসলাম" or "০০১."
    const startMatch = line.match(/^([০-৯0-9]{1,5})\.\s*(?:নাম\s*[:：]\s*(.*))?$/);
    if (startMatch) {
      flushCurrent();
      current = {
        id: `ec-${startMatch[1]}-${records.length}`,
        serial: startMatch[1],
        voterNo: '',
        name: (startMatch[2] || '').trim(),
        guardian: '',
        mother: '',
        occupation: '',
        dob: '',
        address: '',
        area: defaultArea,
      };
      lastField = startMatch[2] ? 'name' : null;
      continue;
    }

    if (!current) continue;

    if (/মাইগ্রেট হয়েছে|কর্তন করা হয়েছে/.test(line)) {
      current = null;
      lastField = null;
      continue;
    }

    const nameMatch = line.match(/^নাম\s*[:：]\s*(.+)$/);
    if (nameMatch) {
      current.name = nameMatch[1].trim();
      lastField = 'name';
      continue;
    }

    const voterNoMatch = line.match(/^ভোটার নং\s*[:：]\s*(.+)$/);
    if (voterNoMatch) {
      current.voterNo = voterNoMatch[1].trim();
      lastField = 'voterNo';
      continue;
    }

    const guardianMatch = line.match(/^(?:পিতা|স্বামী)\s*[:：]\s*(.+)$/);
    if (guardianMatch) {
      current.guardian = guardianMatch[1].trim();
      lastField = 'guardian';
      continue;
    }

    const motherMatch = line.match(/^মাতা\s*[:：]\s*(.+)$/);
    if (motherMatch) {
      current.mother = motherMatch[1].trim();
      lastField = 'mother';
      continue;
    }

    const occDobMatch = line.match(/^পেশা\s*[:：]\s*(.*?)(?:[,،]\s*জন্ম\s*তারিখ\s*[:：]\s*(.*))?$/);
    if (occDobMatch) {
      current.occupation = (occDobMatch[1] || '').trim();
      if (occDobMatch[2]) current.dob = occDobMatch[2].trim();
      lastField = 'occupation';
      continue;
    }

    const dobOnlyMatch = line.match(/^জন্ম\s*তারিখ\s*[:：]\s*(.+)$/);
    if (dobOnlyMatch) {
      current.dob = dobOnlyMatch[1].trim();
      lastField = null;
      continue;
    }

    const addrMatch = line.match(/^ঠিকানা\s*[:：]\s*(.+)$/);
    if (addrMatch) {
      current.address = addrMatch[1].replace(/^[,،\s-]+/, '').trim();
      lastField = 'address';
      continue;
    }

    // Skip page footer numbers or header lines
    if (
      /^(?:[০-৯0-9]{1,4}|চূড়ান্ত ভোটার তালিকা|ফরম-১|ছবি ছাড়া|প্রকাশের তারিখ|অঞ্চল:|জেলা:|উপজেলা|সিটি কর্পোরেশন|ইউনিয়ন|ওয়ার্ড নম্বর|ডাকঘর|পোস্টকোড|ভোটার এলাকার|রেজিস্ট্রেশন অফিসার|পুরুষ|মহিলা)/.test(
        line
      )
    ) {
      lastField = null;
      continue;
    }

    // Continuation line (e.g. wrapped address without colons)
    if (lastField === 'address' && current.address && !/[:：]/.test(line)) {
      current.address = `${current.address} ${line}`.trim();
    }
  }

  flushCurrent();

  return records.sort((a, b) => banglaSerialToNumber(a.serial) - banglaSerialToNumber(b.serial));
}
