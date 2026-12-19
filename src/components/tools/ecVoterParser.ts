import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

let workerInitialized = false;

async function ensurePdfWorker(): Promise<void> {
  if (workerInitialized) return;
  try {
    // Wrap worker in a Blob with explicit text/javascript MIME so shared hosts
    // (like InfinityFree/cPanel) that serve .mjs as text/plain do not block it.
    const res = await fetch(pdfWorkerUrl);
    if (res.ok) {
      const code = await res.text();
      const blobUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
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
  let text = raw
    .replace(/\u200c|\u200d/g, '')
    .replace(/\r/g, '');

  // Fix common SutonnyMJ / Windows-1252 mojibake glyphs seen in EC PDFs
  const directReplacements: [RegExp, string][] = [
    [/Ïভাটার/g, 'ভোটার'],
    [/Ïমাঃ/g, 'মোঃ'],
    [/Ïমাছাঃ/g, 'মোছাঃ'],
    [/Ïবগম/g, 'বেগম'],
    [/Ïপশা/g, 'পেশা'],
    [/িপতা/g, 'পিতা'],
    [/িঠকানা/g, 'ঠিকানা'],
    [/তািরখ/g, 'তারিখ'],
    [/জĥ/g, 'জন্ম'],
    [/Řিমক/g, 'শ্রমিক'],
    [/চাƣরী/g, 'চাকুরী'],
    [/Ïবসরকারী/g, 'বেসরকারী'],
    [/আĺুল/g, 'আব্দুল'],
    [/আĺুর/g, 'আব্দুর'],
    [/আĺুস/g, 'আব্দুস'],
    [/আĺুŌাহ/g, 'আব্দুল্লাহ'],
    [/ƀ/g, 'সু'],
    [/ƃ/g, 'দু'],
    [/Ɓ/g, 'রু'],
    [/ƣ/g, 'কু'],
    [/ſ/g, 'নু'],
    [/ħ/g, 'ন্দ্র'],
    [/ė/g, 'দ্দ'],
    [/õ/g, 'জ্জ'],
    [/ļ/g, 'ব্ব'],
    [/Ĩ/g, 'ন্ন'],
    [/Ģ/g, 'ন্ত'],
    [/Œ/g, 'ঞ্জ'],
    [/û/g, 'ঞ্চ'],
    [/š/g, 'ষ্ট'],
    [/Ş/g, 'স্ট'],
    [/ş/g, 'ষ্ঠ'],
    [/Ĕ/g, 'ত্র'],
    [/Č/g, 'ত্ত'],
    [/ē/g, 'ত্ত'],
    [/Ō/g, 'ল্ল'],
    [/Ň/g, 'ম্ম'],
    [/ý/g, 'ঞ্জ'],
    [/×/g, 'ক্ত'],
    [/Ù/g, 'ক্ষ'],
    [/Ľ/g, 'ব্র'],
    [/Ĵ/g, 'প্র'],
    [/Ř/g, 'শ্রী'],
    [/Ů/g, 'স্ব'],
    [/Ű/g, 'স্র'],
    [/ű/g, 'স্ত্র'],
    [/å/g, 'গ্র'],
    [/ı/g, 'প্ল'],
    [/ą/g, 'ন্ট'],
    [/ŋ/g, 'ন্ট'],
    [/ś/g, 'শ্ব'],
    [/Ë/g, '্য'],
    [/Ï/g, 'ে'],
  ];

  // Apply legacy glyph cleanup only when legacy markers are present
  if (/[ÏĥėĺƀƃƁƣſŘħŒûšŞşĔČēŌŇý×ÙĽĴŮŰűåıąŋśË]/.test(text)) {
    for (const [pattern, replacement] of directReplacements) {
      text = text.replace(pattern, replacement);
    }
  }

  // Only reorder pre-base Bengali vowel signs (ি, ে, ৈ) when they appear at the START of a word
  // (never inside an already-valid Unicode word like পিতা, ঠিকানা, ফিরোজ, বেগম).
  text = text
    .replace(
      /(^|[\s:：.,(])([\u09BF\u09C7\u09C8])\s*([\u0995-\u09B9\u09DC-\u09DF](?:\u09CD[\u0995-\u09B9\u09DC-\u09DF])*)/g,
      '$1$3$2'
    )
    .replace(/\u09C7\u09BE/g, '\u09CB');

  // Normalize common label variants
  text = text
    .replace(/িপতা\s*[:：]/g, 'পিতা:')
    .replace(/িঠকানা\s*[:：]/g, 'ঠিকানা:')
    .replace(/Ïপশা\s*[:：]/g, 'পেশা:')
    .replace(/তািরখ\s*[:：]/g, 'তারিখ:');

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

      // Split page into 3 vertical column bands using detected anchor X coordinates
      const [col1End, col2End] = detectColumnBounds(items, viewport.width);

      const col1 = itemsToLines(items.filter((i) => i.x < col1End));
      const col2 = itemsToLines(items.filter((i) => i.x >= col1End && i.x < col2End));
      const col3 = itemsToLines(items.filter((i) => i.x >= col2End));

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
    if (/^(?:[০-৯0-9]{1,4}|চূড়ান্ত ভোটার তালিকা|জেলা:|উপজেলা:|রেজিস্ট্রেশন অফিসার)/.test(line)) {
      continue;
    }

    // Continuation line (e.g. wrapped address)
    if (lastField === 'address' && current.address) {
      current.address = `${current.address} ${line}`.trim();
    }
  }

  flushCurrent();

  return records.sort((a, b) => banglaSerialToNumber(a.serial) - banglaSerialToNumber(b.serial));
}
