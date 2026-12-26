import { useMemo, useState } from 'react';
import { Copy, Check, Printer, Ruler, Scale, Activity } from 'lucide-react';
import { printHtmlContent } from '../toolHelpers.ts';

type TabMode = 'height' | 'weight' | 'bmi';

type HeightUnit =
  | 'ft_in'
  | 'cm'
  | 'm'
  | 'mm'
  | 'in'
  | 'ft'
  | 'yd'
  | 'haat'
  | 'bighot'
  | 'angul';

type WeightUnit =
  | 'kg'
  | 'g'
  | 'mg'
  | 'ton'
  | 'lb'
  | 'oz'
  | 'st'
  | 'maund_40'
  | 'maund_old'
  | 'seer'
  | 'poa'
  | 'chhatak'
  | 'vori'
  | 'ana'
  | 'rotti'
  | 'point';

const HEIGHT_TO_CM: Record<Exclude<HeightUnit, 'ft_in'>, { label: string; group: 'int' | 'bd'; factor: number; symbol: string }> = {
  cm: { label: 'সেন্টিমিটার (Centimeter)', group: 'int', factor: 1, symbol: 'cm' },
  m: { label: 'মিটার (Meter)', group: 'int', factor: 100, symbol: 'm' },
  mm: { label: 'মিলিমিটার (Millimeter)', group: 'int', factor: 0.1, symbol: 'mm' },
  in: { label: 'ইঞ্চি (Inch)', group: 'int', factor: 2.54, symbol: 'in' },
  ft: { label: 'ফুট (Feet - Decimal)', group: 'int', factor: 30.48, symbol: 'ft' },
  yd: { label: 'গজ (Yard)', group: 'int', factor: 91.44, symbol: 'yd' },
  haat: { label: 'হাত (Cubit — ১৮ ইঞ্চি)', group: 'bd', factor: 45.72, symbol: 'হাত' },
  bighot: { label: 'বিঘত (Span — ৯ ইঞ্চি)', group: 'bd', factor: 22.86, symbol: 'বিঘত' },
  angul: { label: 'আঙ্গুল (Finger — ০.৭৫ ইঞ্চি)', group: 'bd', factor: 1.905, symbol: 'আঙ্গুল' },
};

const WEIGHT_TO_KG: Record<WeightUnit, { label: string; group: 'int' | 'bd' | 'gold'; factor: number; symbol: string }> = {
  kg: { label: 'কিলোগ্রাম (Kilogram)', group: 'int', factor: 1, symbol: 'kg' },
  g: { label: 'গ্রাম (Gram)', group: 'int', factor: 0.001, symbol: 'g' },
  mg: { label: 'মিলিগ্রাম (Milligram)', group: 'int', factor: 0.000001, symbol: 'mg' },
  ton: { label: 'মেট্রিক টন (Metric Ton)', group: 'int', factor: 1000, symbol: 'MT' },
  lb: { label: 'পাউন্ড (Pound)', group: 'int', factor: 0.45359237, symbol: 'lb' },
  oz: { label: 'আউন্স (Ounce)', group: 'int', factor: 0.028349523125, symbol: 'oz' },
  st: { label: 'স্টোন (Stone - UK)', group: 'int', factor: 6.35029318, symbol: 'st' },
  maund_40: { label: 'মণ — আধুনিক (৪০ কেজি)', group: 'bd', factor: 40, symbol: 'মণ' },
  maund_old: { label: 'মণ — সনাতন (৩৭.৩২৪ কেজি)', group: 'bd', factor: 37.32417216, symbol: 'মণ (পুরাতন)' },
  seer: { label: 'সের (Seer — ০.৯৩৩ কেজি)', group: 'bd', factor: 0.933104304, symbol: 'সের' },
  poa: { label: 'পোয়া — আধুনিক (২৫০ গ্রাম)', group: 'bd', factor: 0.25, symbol: 'পোয়া' },
  chhatak: { label: 'ছটাক (Chhatak — ৫৮.৩২ গ্রাম)', group: 'bd', factor: 0.058319019, symbol: 'ছটাক' },
  vori: { label: 'ভরি / তোলা (Vori — ১১.৬৬৪ গ্রাম)', group: 'gold', factor: 0.0116638038, symbol: 'ভরি' },
  ana: { label: 'আনা (Ana — ১/১৬ ভরি)', group: 'gold', factor: 0.0116638038 / 16, symbol: 'আনা' },
  rotti: { label: 'রতি (Rotti — ১/৬ আনা)', group: 'gold', factor: 0.0116638038 / 96, symbol: 'রতি' },
  point: { label: 'পয়েন্ট (Point — ১/১০ রতি)', group: 'gold', factor: 0.0116638038 / 960, symbol: 'পয়েন্ট' },
};

function fmt(val: number, maxDecimals = 4): string {
  if (!Number.isFinite(val)) return '0';
  if (Math.abs(val) >= 100000) return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (Math.abs(val) >= 1) return val.toLocaleString('en-US', { maximumFractionDigits: Math.min(maxDecimals, 4) });
  return val.toLocaleString('en-US', { maximumFractionDigits: 6 });
}

function cmToFtInText(cm: number): string {
  if (!Number.isFinite(cm) || cm < 0) return '0 ft 0 in';
  const totalInches = cm / 2.54;
  let ft = Math.floor(totalInches / 12);
  let inches = totalInches - ft * 12;
  if (inches >= 11.995) {
    ft += 1;
    inches = 0;
  }
  return `${ft} ফুট ${inches.toFixed(2).replace(/\.00$/, '')} ইঞ্চি (${ft}' ${inches.toFixed(1).replace(/\.0$/, '')}")`;
}

function kgToGoldBreakdown(kg: number): string {
  const totalPoints = Math.round(kg / WEIGHT_TO_KG.point.factor);
  if (totalPoints <= 0) return '০ ভরি';
  const vori = Math.floor(totalPoints / 960);
  const remAfterVori = totalPoints % 960;
  const ana = Math.floor(remAfterVori / 60);
  const remAfterAna = remAfterVori % 60;
  const rotti = Math.floor(remAfterAna / 10);
  const point = remAfterAna % 10;
  const parts: string[] = [];
  if (vori) parts.push(`${vori} ভরি`);
  if (ana) parts.push(`${ana} আনা`);
  if (rotti) parts.push(`${rotti} রতি`);
  if (point) parts.push(`${point} পয়েন্ট`);
  return parts.join(', ') || '০ ভরি';
}

function kgToStoneLbText(kg: number): string {
  const totalLb = kg / WEIGHT_TO_KG.lb.factor;
  const st = Math.floor(totalLb / 14);
  const lb = totalLb - st * 14;
  return `${st} স্টোন ${lb.toFixed(1)} পাউন্ড`;
}

export function HeightWeightEngine() {
  const [tab, setTab] = useState<TabMode>('height');
  const [copied, setCopied] = useState(false);

  // Height state
  const [heightUnit, setHeightUnit] = useState<HeightUnit>('ft_in');
  const [heightVal, setHeightVal] = useState('170');
  const [feetInput, setFeetInput] = useState('5');
  const [inchInput, setInchInput] = useState('7');

  // Weight state
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [weightVal, setWeightVal] = useState('68');

  // BMI state
  const [bmiHeightUnit, setBmiHeightUnit] = useState<'ft_in' | 'cm'>('ft_in');
  const [bmiFeet, setBmiFeet] = useState('5');
  const [bmiInch, setBmiInch] = useState('6');
  const [bmiCm, setBmiCm] = useState('167.6');
  const [bmiWeightUnit, setBmiWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [bmiWeight, setBmiWeight] = useState('65');
  const [bmiGender, setBmiGender] = useState<'male' | 'female'>('male');
  const [bmiAge, setBmiAge] = useState('25');

  const heightCm = useMemo(() => {
    if (heightUnit === 'ft_in') {
      const f = parseFloat(feetInput) || 0;
      const i = parseFloat(inchInput) || 0;
      return Math.max(0, (f * 12 + i) * 2.54);
    }
    const v = parseFloat(heightVal) || 0;
    return Math.max(0, v * HEIGHT_TO_CM[heightUnit].factor);
  }, [heightUnit, heightVal, feetInput, inchInput]);

  const weightKg = useMemo(() => {
    const v = parseFloat(weightVal) || 0;
    return Math.max(0, v * WEIGHT_TO_KG[weightUnit].factor);
  }, [weightUnit, weightVal]);

  const bmiCalc = useMemo(() => {
    const hCm =
      bmiHeightUnit === 'cm'
        ? Math.max(0, parseFloat(bmiCm) || 0)
        : Math.max(0, ((parseFloat(bmiFeet) || 0) * 12 + (parseFloat(bmiInch) || 0)) * 2.54);
    const rawW = Math.max(0, parseFloat(bmiWeight) || 0);
    const wKg = bmiWeightUnit === 'lb' ? rawW * WEIGHT_TO_KG.lb.factor : rawW;
    const hM = hCm / 100;

    if (hM <= 0 || wKg <= 0) return null;

    const bmi = wKg / (hM * hM);
    const minNormalKg = 18.5 * hM * hM;
    const maxNormalKg = 24.9 * hM * hM;
    const minAsianKg = 18.5 * hM * hM;
    const maxAsianKg = 22.9 * hM * hM;

    // Devine ideal weight formula
    const inchesOver5Ft = Math.max(0, hCm / 2.54 - 60);
    const devineIdealKg =
      bmiGender === 'male' ? 50 + 2.3 * inchesOver5Ft : 45.5 + 2.3 * inchesOver5Ft;

    let status = 'স্বাভাবিক ওজন (Normal)';
    let color = '#166534';
    let bg = '#F2F9F4';
    let advice = 'আপনার ওজন আদর্শ সীমার মধ্যে আছে। নিয়মিত সুষম খাদ্য ও হালকা ব্যায়াম বজায় রাখুন।';

    if (bmi < 18.5) {
      status = 'কম ওজন (Underweight)';
      color = '#1D4ED8';
      bg = '#EFF6FF';
      advice = `স্বাভাবিক সীমায় পৌঁছাতে আরও প্রায় ${(minNormalKg - wKg).toFixed(1)} কেজি ওজন বাড়ানো প্রয়োজন।`;
    } else if (bmi >= 25 && bmi < 30) {
      status = 'অতিরিক্ত ওজন (Overweight)';
      color = '#B45309';
      bg = '#FFFBEB';
      advice = `স্বাভাবিক সীমায় ফিরতে প্রায় ${(wKg - maxNormalKg).toFixed(1)} কেজি ওজন কমানো ভালো।`;
    } else if (bmi >= 30) {
      status = 'স্থূলতা (Obese)';
      color = '#991B1B';
      bg = '#FEF2F2';
      advice = `স্বাস্থ্য ঝুঁকি কমাতে প্রায় ${(wKg - maxNormalKg).toFixed(1)} কেজি ওজন কমানোর জন্য চিকিৎসকের পরামর্শ নিন।`;
    }

    const gaugePct = Math.max(0, Math.min(100, ((bmi - 12) / (40 - 12)) * 100));

    return {
      bmi,
      hCm,
      wKg,
      status,
      color,
      bg,
      advice,
      minNormalKg,
      maxNormalKg,
      minAsianKg,
      maxAsianKg,
      devineIdealKg,
      gaugePct,
    };
  }, [bmiHeightUnit, bmiCm, bmiFeet, bmiInch, bmiWeightUnit, bmiWeight, bmiGender]);

  function copySummary(text: string) {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  function handlePrint() {
    if (tab === 'height') {
      const rows = Object.entries(HEIGHT_TO_CM)
        .map(([k, meta]) => `<tr><td style="padding:6px;border:1px solid #ccc;">${meta.label}</td><td style="padding:6px;border:1px solid #ccc;font-weight:bold;">${fmt(heightCm / meta.factor)} ${meta.symbol}</td></tr>`)
        .join('');
      printHtmlContent(
        'Height Conversion Report',
        `<h2>উচ্চতা রূপান্তর রিপোর্ট (Height Measurement)</h2><p><strong>মূল উচ্চতা:</strong> ${cmToFtInText(heightCm)} (${fmt(heightCm, 2)} cm)</p><table style="width:100%;border-collapse:collapse;">${rows}</table>`
      );
    } else if (tab === 'weight') {
      const rows = Object.entries(WEIGHT_TO_KG)
        .map(([, meta]) => `<tr><td style="padding:6px;border:1px solid #ccc;">${meta.label}</td><td style="padding:6px;border:1px solid #ccc;font-weight:bold;">${fmt(weightKg / meta.factor)} ${meta.symbol}</td></tr>`)
        .join('');
      printHtmlContent(
        'Weight Conversion Report',
        `<h2>ওজন রূপান্তর রিপোর্ট (Weight Measurement)</h2><p><strong>মূল ওজন:</strong> ${fmt(weightKg, 4)} কেজি · <strong>স্বর্ণ হিসাব:</strong> ${kgToGoldBreakdown(weightKg)}</p><table style="width:100%;border-collapse:collapse;">${rows}</table>`
      );
    } else if (bmiCalc) {
      printHtmlContent(
        'BMI & Ideal Weight Report',
        `<h2>BMI ও আদর্শ ওজন রিপোর্ট</h2><p>বয়স: ${bmiAge} | লিঙ্গ: ${bmiGender === 'male' ? 'পুরুষ' : 'মহিলা'}</p><p>উচ্চতা: ${cmToFtInText(bmiCalc.hCm)} (${bmiCalc.hCm.toFixed(1)} cm)</p><p>ওজন: ${bmiCalc.wKg.toFixed(1)} kg (${(bmiCalc.wKg / WEIGHT_TO_KG.lb.factor).toFixed(1)} lb)</p><h3>BMI: ${bmiCalc.bmi.toFixed(1)} — ${bmiCalc.status}</h3><p>${bmiCalc.advice}</p><p><strong>আদর্শ ওজন (WHO):</strong> ${bmiCalc.minNormalKg.toFixed(1)} – ${bmiCalc.maxNormalKg.toFixed(1)} কেজি</p><p><strong>এশীয়/বাংলাদেশি আদর্শ সীমা:</strong> ${bmiCalc.minAsianKg.toFixed(1)} – ${bmiCalc.maxAsianKg.toFixed(1)} কেজি</p>`
      );
    }
  }

  return (
    <div className="space-y-6">
      {/* Mode Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DDD9D0]">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('height')}
            className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold border cursor-pointer ${
              tab === 'height'
                ? 'bg-[#0F766E] border-[#0F766E] text-white'
                : 'bg-white border-[#C5BFB3] text-[#1A1A19] hover:border-[#0F766E]'
            }`}
          >
            <Ruler className="w-4 h-4" />
            উচ্চতা রূপান্তর (Height)
          </button>
          <button
            type="button"
            onClick={() => setTab('weight')}
            className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold border cursor-pointer ${
              tab === 'weight'
                ? 'bg-[#0F766E] border-[#0F766E] text-white'
                : 'bg-white border-[#C5BFB3] text-[#1A1A19] hover:border-[#0F766E]'
            }`}
          >
            <Scale className="w-4 h-4" />
            ওজন রূপান্তর (Weight)
          </button>
          <button
            type="button"
            onClick={() => setTab('bmi')}
            className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold border cursor-pointer ${
              tab === 'bmi'
                ? 'bg-[#1B365D] border-[#1B365D] text-white'
                : 'bg-white border-[#C5BFB3] text-[#1A1A19] hover:border-[#1B365D]'
            }`}
          >
            <Activity className="w-4 h-4" />
            BMI ও আদর্শ ওজন
          </button>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-medium border border-[#C5BFB3] bg-white hover:border-[#1A1A19] cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          রিপোর্ট প্রিন্ট
        </button>
      </div>

      {/* TAB 1: HEIGHT CONVERTER */}
      {tab === 'height' && (
        <div className="space-y-5">
          <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <label className="md:col-span-5 text-xs font-semibold">
              ইনপুট একক নির্বাচন করুন
              <select
                value={heightUnit}
                onChange={(e) => setHeightUnit(e.target.value as HeightUnit)}
                className="mt-1.5 block w-full min-h-[42px] px-3 border border-[#C5BFB3] bg-white text-sm font-normal"
              >
                <option value="ft_in">ফুট ও ইঞ্চি (Feet &amp; Inches)</option>
                <optgroup label="আন্তর্জাতিক একক (International)">
                  {Object.entries(HEIGHT_TO_CM)
                    .filter(([, m]) => m.group === 'int')
                    .map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.label}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="বাংলাদেশি ঐতিহ্যবাহী একক (Bangladesh)">
                  {Object.entries(HEIGHT_TO_CM)
                    .filter(([, m]) => m.group === 'bd')
                    .map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.label}
                      </option>
                    ))}
                </optgroup>
              </select>
            </label>

            {heightUnit === 'ft_in' ? (
              <div className="md:col-span-5 grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold">
                  ফুট (Feet)
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={feetInput}
                    onChange={(e) => setFeetInput(e.target.value)}
                    className="mt-1.5 block w-full min-h-[42px] px-3 border border-[#C5BFB3] bg-white text-sm font-normal"
                  />
                </label>
                <label className="text-xs font-semibold">
                  ইঞ্চি (Inches)
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={inchInput}
                    onChange={(e) => setInchInput(e.target.value)}
                    className="mt-1.5 block w-full min-h-[42px] px-3 border border-[#C5BFB3] bg-white text-sm font-normal"
                  />
                </label>
              </div>
            ) : (
              <label className="md:col-span-5 text-xs font-semibold">
                উচ্চতার মান লিখুন ({HEIGHT_TO_CM[heightUnit].symbol})
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={heightVal}
                  onChange={(e) => setHeightVal(e.target.value)}
                  className="mt-1.5 block w-full min-h-[42px] px-3 border border-[#C5BFB3] bg-white text-sm font-normal"
                />
              </label>
            )}

            <button
              type="button"
              onClick={() =>
                copySummary(
                  `উচ্চতা: ${cmToFtInText(heightCm)} | ${fmt(heightCm, 2)} cm | ${fmt(heightCm / 100, 4)} m`
                )
              }
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'কপি হয়েছে' : 'কপি'}
            </button>
          </div>

          <div className="p-4 border border-[#0F766E]/30 bg-[#F0FDFA] flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#115E59]">ফুট ও ইঞ্চি হিসাব:</span>
            <span className="text-base font-bold text-[#0F766E]">{cmToFtInText(heightCm)}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[#DDD9D0] bg-white">
              <div className="px-4 py-2.5 bg-[#F8F7F4] border-b border-[#DDD9D0] text-xs font-semibold text-[#1B365D]">
                আন্তর্জাতিক একক (International Units)
              </div>
              <div className="divide-y divide-[#EBE7DF]">
                {Object.entries(HEIGHT_TO_CM)
                  .filter(([, m]) => m.group === 'int')
                  .map(([k, m]) => (
                    <div key={k} className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                      <span className="text-[#57534E]">{m.label}</span>
                      <span className="font-mono font-semibold text-[#1A1A19]">
                        {fmt(heightCm / m.factor)} {m.symbol}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="border border-[#DDD9D0] bg-white">
              <div className="px-4 py-2.5 bg-[#F0FDFA] border-b border-[#DDD9D0] text-xs font-semibold text-[#0F766E]">
                বাংলাদেশি ঐতিহ্যবাহী একক (Bangladesh Units)
              </div>
              <div className="divide-y divide-[#EBE7DF]">
                {Object.entries(HEIGHT_TO_CM)
                  .filter(([, m]) => m.group === 'bd')
                  .map(([k, m]) => (
                    <div key={k} className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                      <span className="text-[#57534E]">{m.label}</span>
                      <span className="font-mono font-semibold text-[#1A1A19]">
                        {fmt(heightCm / m.factor)} {m.symbol}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WEIGHT CONVERTER */}
      {tab === 'weight' && (
        <div className="space-y-5">
          <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <label className="md:col-span-5 text-xs font-semibold">
              ইনপুট ওজনের একক নির্বাচন করুন
              <select
                value={weightUnit}
                onChange={(e) => setWeightUnit(e.target.value as WeightUnit)}
                className="mt-1.5 block w-full min-h-[42px] px-3 border border-[#C5BFB3] bg-white text-sm font-normal"
              >
                <optgroup label="আন্তর্জাতিক একক (International)">
                  {Object.entries(WEIGHT_TO_KG)
                    .filter(([, m]) => m.group === 'int')
                    .map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.label}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="বাংলাদেশি বাজার একক (মণ / সের / পোয়া)">
                  {Object.entries(WEIGHT_TO_KG)
                    .filter(([, m]) => m.group === 'bd')
                    .map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.label}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="স্বর্ণ / অলংকার একক (ভরি / আনা / রতি)">
                  {Object.entries(WEIGHT_TO_KG)
                    .filter(([, m]) => m.group === 'gold')
                    .map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.label}
                      </option>
                    ))}
                </optgroup>
              </select>
            </label>

            <label className="md:col-span-5 text-xs font-semibold">
              ওজনের মান লিখুন ({WEIGHT_TO_KG[weightUnit].symbol})
              <input
                type="number"
                min={0}
                step="any"
                value={weightVal}
                onChange={(e) => setWeightVal(e.target.value)}
                className="mt-1.5 block w-full min-h-[42px] px-3 border border-[#C5BFB3] bg-white text-sm font-normal"
              />
            </label>

            <button
              type="button"
              onClick={() =>
                copySummary(
                  `ওজন: ${fmt(weightKg, 4)} kg | ${fmt(weightKg / WEIGHT_TO_KG.lb.factor, 3)} lb | ${fmt(weightKg / 40, 4)} মণ | স্বর্ণ: ${kgToGoldBreakdown(weightKg)}`
                )
              }
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'কপি হয়েছে' : 'কপি'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 border border-[#0F766E]/30 bg-[#F0FDFA] flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#115E59]">UK স্টোন-পাউন্ড:</span>
              <span className="font-bold text-[#0F766E]">{kgToStoneLbText(weightKg)}</span>
            </div>
            <div className="p-3.5 border border-[#B45309]/30 bg-[#FFFBEB] flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#92400E]">স্বর্ণ হিসাব (ভরি-আনা-রতি):</span>
              <span className="font-bold text-[#B45309]">{kgToGoldBreakdown(weightKg)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="border border-[#DDD9D0] bg-white">
              <div className="px-4 py-2.5 bg-[#F8F7F4] border-b border-[#DDD9D0] text-xs font-semibold text-[#1B365D]">
                আন্তর্জাতিক একক
              </div>
              <div className="divide-y divide-[#EBE7DF]">
                {Object.entries(WEIGHT_TO_KG)
                  .filter(([, m]) => m.group === 'int')
                  .map(([k, m]) => (
                    <div key={k} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#57534E]">{m.label}</span>
                      <span className="font-mono font-semibold text-[#1A1A19] whitespace-nowrap">
                        {fmt(weightKg / m.factor)} {m.symbol}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="border border-[#DDD9D0] bg-white">
              <div className="px-4 py-2.5 bg-[#F0FDFA] border-b border-[#DDD9D0] text-xs font-semibold text-[#0F766E]">
                বাংলাদেশি বাজার একক
              </div>
              <div className="divide-y divide-[#EBE7DF]">
                {Object.entries(WEIGHT_TO_KG)
                  .filter(([, m]) => m.group === 'bd')
                  .map(([k, m]) => (
                    <div key={k} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#57534E]">{m.label}</span>
                      <span className="font-mono font-semibold text-[#1A1A19] whitespace-nowrap">
                        {fmt(weightKg / m.factor)} {m.symbol}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="border border-[#DDD9D0] bg-white">
              <div className="px-4 py-2.5 bg-[#FFFBEB] border-b border-[#DDD9D0] text-xs font-semibold text-[#92400E]">
                স্বর্ণ ও অলংকার একক
              </div>
              <div className="divide-y divide-[#EBE7DF]">
                {Object.entries(WEIGHT_TO_KG)
                  .filter(([, m]) => m.group === 'gold')
                  .map(([k, m]) => (
                    <div key={k} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#57534E]">{m.label}</span>
                      <span className="font-mono font-semibold text-[#1A1A19] whitespace-nowrap">
                        {fmt(weightKg / m.factor)} {m.symbol}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BMI & IDEAL WEIGHT */}
      {tab === 'bmi' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold">
                লিঙ্গ (Gender)
                <select
                  value={bmiGender}
                  onChange={(e) => setBmiGender(e.target.value as 'male' | 'female')}
                  className="mt-1 block w-full min-h-[40px] px-3 border border-[#C5BFB3] bg-white text-xs font-normal"
                >
                  <option value="male">পুরুষ (Male)</option>
                  <option value="female">মহিলা (Female)</option>
                </select>
              </label>
              <label className="text-xs font-semibold">
                বয়স (বছর)
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={bmiAge}
                  onChange={(e) => setBmiAge(e.target.value)}
                  className="mt-1 block w-full min-h-[40px] px-3 border border-[#C5BFB3] bg-white text-sm font-normal"
                />
              </label>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>উচ্চতা (Height)</span>
                <select
                  value={bmiHeightUnit}
                  onChange={(e) => setBmiHeightUnit(e.target.value as 'ft_in' | 'cm')}
                  className="px-2 py-1 border border-[#C5BFB3] bg-white text-xs font-normal"
                >
                  <option value="ft_in">ফুট ও ইঞ্চি</option>
                  <option value="cm">সেন্টিমিটার (cm)</option>
                </select>
              </div>
              {bmiHeightUnit === 'ft_in' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="number"
                    min={0}
                    placeholder="ফুট"
                    value={bmiFeet}
                    onChange={(e) => setBmiFeet(e.target.value)}
                    className="min-h-[40px] px-3 border border-[#C5BFB3] bg-white text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    placeholder="ইঞ্চি"
                    value={bmiInch}
                    onChange={(e) => setBmiInch(e.target.value)}
                    className="min-h-[40px] px-3 border border-[#C5BFB3] bg-white text-sm"
                  />
                </div>
              ) : (
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  placeholder="সেন্টিমিটার"
                  value={bmiCm}
                  onChange={(e) => setBmiCm(e.target.value)}
                  className="block w-full min-h-[40px] px-3 border border-[#C5BFB3] bg-white text-sm"
                />
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>ওজন (Weight)</span>
                <select
                  value={bmiWeightUnit}
                  onChange={(e) => setBmiWeightUnit(e.target.value as 'kg' | 'lb')}
                  className="px-2 py-1 border border-[#C5BFB3] bg-white text-xs font-normal"
                >
                  <option value="kg">কিলোগ্রাম (kg)</option>
                  <option value="lb">পাউন্ড (lb)</option>
                </select>
              </div>
              <input
                type="number"
                min={0}
                step="0.1"
                value={bmiWeight}
                onChange={(e) => setBmiWeight(e.target.value)}
                className="block w-full min-h-[40px] px-3 border border-[#C5BFB3] bg-white text-sm"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {bmiCalc ? (
              <>
                <div
                  className="p-5 border"
                  style={{ borderColor: `${bmiCalc.color}44`, backgroundColor: bmiCalc.bg }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                      আপনার BMI ফলাফল
                    </span>
                    <span
                      className="px-2.5 py-1 text-xs font-semibold text-white"
                      style={{ backgroundColor: bmiCalc.color }}
                    >
                      {bmiCalc.status}
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-5xl font-bold" style={{ color: bmiCalc.color }}>
                    {bmiCalc.bmi.toFixed(1)}
                  </p>
                  <p className="mt-2 text-sm text-[#1A1A19]">{bmiCalc.advice}</p>

                  {/* Color-coded BMI gauge bar */}
                  <div className="mt-4">
                    <div className="relative h-3 rounded-full overflow-hidden flex">
                      <div className="bg-[#3B82F6] w-[23%]" />
                      <div className="bg-[#16A34A] w-[23%]" />
                      <div className="bg-[#F59E0B] w-[18%]" />
                      <div className="bg-[#DC2626] flex-1" />
                      <div
                        className="absolute top-0 bottom-0 w-1 bg-[#111827]"
                        style={{ left: `${bmiCalc.gaugePct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] text-[#57534E]">
                      <span>কম (&lt;18.5)</span>
                      <span>স্বাভাবিক (18.5–24.9)</span>
                      <span>বেশি (25–29.9)</span>
                      <span>স্থূলতা (30+)</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 border border-[#DDD9D0] bg-white">
                    <p className="text-[11px] text-[#57534E]">আদর্শ ওজন (WHO)</p>
                    <p className="mt-1 text-base font-bold text-[#166534]">
                      {bmiCalc.minNormalKg.toFixed(1)} – {bmiCalc.maxNormalKg.toFixed(1)} kg
                    </p>
                  </div>
                  <div className="p-3.5 border border-[#DDD9D0] bg-white">
                    <p className="text-[11px] text-[#57534E]">এশীয় / বাংলাদেশি সীমা</p>
                    <p className="mt-1 text-base font-bold text-[#0F766E]">
                      {bmiCalc.minAsianKg.toFixed(1)} – {bmiCalc.maxAsianKg.toFixed(1)} kg
                    </p>
                  </div>
                  <div className="p-3.5 border border-[#DDD9D0] bg-white">
                    <p className="text-[11px] text-[#57534E]">টার্গেট ওজন (Devine)</p>
                    <p className="mt-1 text-base font-bold text-[#1B365D]">
                      {bmiCalc.devineIdealKg.toFixed(1)} kg ({(bmiCalc.devineIdealKg / WEIGHT_TO_KG.lb.factor).toFixed(1)} lb)
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-8 border border-[#DDD9D0] bg-white text-center text-sm text-[#57534E]">
                সঠিক উচ্চতা ও ওজন দিলে এখানে BMI ও আদর্শ ওজনের হিসাব দেখা যাবে।
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
