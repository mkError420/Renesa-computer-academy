import { useState } from 'react';

interface CalculatorsEngineProps {
  slug: string;
}

const RATES: Record<string, number> = {
  USD: 120.5,
  EUR: 130.2,
  GBP: 152.0,
  SAR: 32.1,
  AED: 32.8,
  MYR: 27.1,
  INR: 1.43,
};

export function CalculatorsEngine({ slug }: CalculatorsEngineProps) {
  // Age Calculator
  const [dob, setDob] = useState('2000-01-01');
  const [targetDate, setTargetDate] = useState(new Date().toISOString().slice(0, 10));

  // Currency
  const [amount, setAmount] = useState(100);
  const [currency, setCurrency] = useState('USD');
  const [rate, setRate] = useState(RATES.USD);

  // Unit Converter
  const [feet, setFeet] = useState(5);
  const [inches, setInches] = useState(6);
  const [kg, setKg] = useState(65);

  // Land Calculator
  const [landVal, setLandVal] = useState(10);
  const [landUnit, setLandUnit] = useState<'decimal' | 'katha' | 'bigha' | 'acre' | 'sqft'>('decimal');

  // Property / Faraid
  const [totalAsset, setTotalAsset] = useState(1000000);
  const [hasSpouse, setHasSpouse] = useState<'none' | 'wife' | 'husband'>('wife');
  const [sons, setSons] = useState(1);
  const [daughters, setDaughters] = useState(1);

  // Photocopy Cost
  const [pages, setPages] = useState(100);
  const [paperCost, setPaperCost] = useState(1.1);
  const [tonerPerPage, setTonerPerPage] = useState(0.45);
  const [sellPrice, setSellPrice] = useState(3.0);

  // Digital Tasbih
  const [tasbihCount, setTasbihCount] = useState(0);
  const [tasbihTarget, setTasbihTarget] = useState(33);
  const [tasbihPhrase, setTasbihPhrase] = useState('সুবহানাল্লাহ');

  if (slug === 'age-calculator') {
    const d1 = new Date(dob);
    const d2 = new Date(targetDate);
    let years = d2.getFullYear() - d1.getFullYear();
    let months = d2.getMonth() - d1.getMonth();
    let days = d2.getDate() - d1.getDate();
    if (days < 0) {
      months -= 1;
      days += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const totalDays = Math.max(0, Math.floor((d2.getTime() - d1.getTime()) / 86400000));
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">জন্ম তারিখ (Date of Birth)</label>
            <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#C5BFB3]" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">কোন তারিখ পর্যন্ত (Target Date)</label>
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#C5BFB3]" />
          </div>
        </div>
        <div className="p-5 border border-[#DDD9D0] bg-[#FAF9F6] grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-[#57534E]">বছর (Years)</p>
            <p className="text-2xl font-serif font-semibold text-[#1B365D]">{Math.max(0, years)}</p>
          </div>
          <div>
            <p className="text-xs text-[#57534E]">মাস (Months)</p>
            <p className="text-2xl font-serif font-semibold text-[#1B365D]">{Math.max(0, months)}</p>
          </div>
          <div>
            <p className="text-xs text-[#57534E]">দিন (Days)</p>
            <p className="text-2xl font-serif font-semibold text-[#1B365D]">{Math.max(0, days)}</p>
          </div>
        </div>
        <p className="text-xs text-[#57534E]">মোট দিন: {totalDays.toLocaleString()} দিন</p>
      </div>
    );
  }

  if (slug === 'currency-converter') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">মুদ্রা (Currency)</label>
            <select
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value);
                setRate(RATES[e.target.value] || 120);
              }}
              className="w-full px-3 py-2 text-sm border border-[#C5BFB3] bg-white"
            >
              {Object.keys(RATES).map((c) => (
                <option key={c} value={c}>{c} → BDT</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">পরিমাণ ({currency})</label>
            <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} className="w-full px-3 py-2 text-sm border border-[#C5BFB3]" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">রেট (১ {currency} = ৳)</label>
            <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className="w-full px-3 py-2 text-sm border border-[#C5BFB3]" />
          </div>
        </div>
        <div className="p-5 border border-[#DDD9D0] bg-[#FAF9F6] text-center">
          <p className="text-xs text-[#57534E]">বাংলাদেশি টাকায় (BDT)</p>
          <p className="text-3xl font-serif font-semibold text-[#1B365D] mt-1">
            ৳ {(amount * rate).toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </p>
        </div>
      </div>
    );
  }

  if (slug === 'date-to-words' || slug === 'date-converter' || slug === 'bengali-calendar') {
    const d = new Date(targetDate);
    const enFormatted = d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const bnFormatted = d.toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const hijriFormatted = new Intl.DateTimeFormat('en-TN-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
    return (
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1">তারিখ নির্বাচন করুন</label>
          <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="px-3 py-2 text-sm border border-[#C5BFB3]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6]">
            <p className="text-xs text-[#57534E]">English Date</p>
            <p className="mt-1 text-sm font-semibold text-[#1A1A19]">{enFormatted}</p>
          </div>
          <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6]">
            <p className="text-xs text-[#57534E]">বাংলা তারিখ</p>
            <p className="mt-1 text-sm font-semibold text-[#1A1A19]">{bnFormatted}</p>
          </div>
          <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6]">
            <p className="text-xs text-[#57534E]">হিজরি (Hijri)</p>
            <p className="mt-1 text-sm font-semibold text-[#1A1A19]">{hijriFormatted}</p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'unit-converter') {
    const totalInches = feet * 12 + inches;
    const cm = totalInches * 2.54;
    const lbs = kg * 2.20462;
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <h4 className="text-sm font-semibold">উচ্চতা (Height)</h4>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs">Feet</label>
              <input type="number" value={feet} onChange={(e) => setFeet(Number(e.target.value) || 0)} className="w-full px-2 py-1.5 border border-[#C5BFB3] bg-white" />
            </div>
            <div>
              <label className="text-xs">Inches</label>
              <input type="number" value={inches} onChange={(e) => setInches(Number(e.target.value) || 0)} className="w-full px-2 py-1.5 border border-[#C5BFB3] bg-white" />
            </div>
          </div>
          <p className="text-sm font-medium text-[#1B365D]">
            {cm.toFixed(1)} cm • {(cm / 100).toFixed(2)} m
          </p>
        </div>
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-3">
          <h4 className="text-sm font-semibold">ওজন (Weight)</h4>
          <div>
            <label className="text-xs">Kilograms (KG)</label>
            <input type="number" value={kg} onChange={(e) => setKg(Number(e.target.value) || 0)} className="w-full px-2 py-1.5 border border-[#C5BFB3] bg-white" />
          </div>
          <p className="text-sm font-medium text-[#1B365D]">
            {lbs.toFixed(2)} lbs • {(kg * 1000).toLocaleString()} grams
          </p>
        </div>
      </div>
    );
  }

  if (slug === 'land-calculator') {
    const toSqft: Record<typeof landUnit, number> = {
      decimal: 435.6,
      katha: 720,
      bigha: 14400,
      acre: 43560,
      sqft: 1,
    };
    const sqft = landVal * toSqft[landUnit];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="number" value={landVal} onChange={(e) => setLandVal(Number(e.target.value) || 0)} className="px-3 py-2 text-sm border border-[#C5BFB3]" />
          <select value={landUnit} onChange={(e) => setLandUnit(e.target.value as typeof landUnit)} className="px-3 py-2 text-sm border border-[#C5BFB3] bg-white">
            <option value="decimal">শতাংশ (Decimal)</option>
            <option value="katha">কাঠা (Katha)</option>
            <option value="bigha">বিঘা (Bigha)</option>
            <option value="acre">একর (Acre)</option>
            <option value="sqft">বর্গফুট (Sq Ft)</option>
          </select>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 border border-[#DDD9D0] bg-[#FAF9F6]">
            <p className="text-xs text-[#57534E]">শতাংশ</p>
            <p className="font-semibold">{(sqft / 435.6).toFixed(3)}</p>
          </div>
          <div className="p-3 border border-[#DDD9D0] bg-[#FAF9F6]">
            <p className="text-xs text-[#57534E]">কাঠা</p>
            <p className="font-semibold">{(sqft / 720).toFixed(3)}</p>
          </div>
          <div className="p-3 border border-[#DDD9D0] bg-[#FAF9F6]">
            <p className="text-xs text-[#57534E]">বিঘা</p>
            <p className="font-semibold">{(sqft / 14400).toFixed(4)}</p>
          </div>
          <div className="p-3 border border-[#DDD9D0] bg-[#FAF9F6]">
            <p className="text-xs text-[#57534E]">বর্গফুট</p>
            <p className="font-semibold">{sqft.toLocaleString(undefined, { maximumFractionDigits: 1 })}</p>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'property-calc') {
    const spouseShare =
      hasSpouse === 'wife'
        ? sons + daughters > 0
          ? totalAsset / 8
          : totalAsset / 4
        : hasSpouse === 'husband'
        ? sons + daughters > 0
          ? totalAsset / 4
          : totalAsset / 2
        : 0;
    const rem = totalAsset - spouseShare;
    const units = sons * 2 + daughters;
    const perUnit = units > 0 ? rem / units : 0;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="text-xs block mb-1">মোট সম্পত্তি / টাকা</label>
            <input type="number" value={totalAsset} onChange={(e) => setTotalAsset(Number(e.target.value) || 0)} className="w-full px-2.5 py-2 text-xs border border-[#C5BFB3]" />
          </div>
          <div>
            <label className="text-xs block mb-1">স্বামী / স্ত্রী</label>
            <select value={hasSpouse} onChange={(e) => setHasSpouse(e.target.value as typeof hasSpouse)} className="w-full px-2.5 py-2 text-xs border border-[#C5BFB3] bg-white">
              <option value="wife">স্ত্রী (Wife)</option>
              <option value="husband">স্বামী (Husband)</option>
              <option value="none">কেউ নেই</option>
            </select>
          </div>
          <div>
            <label className="text-xs block mb-1">পুত্র সংখ্যা</label>
            <input type="number" min={0} value={sons} onChange={(e) => setSons(Math.max(0, Number(e.target.value) || 0))} className="w-full px-2.5 py-2 text-xs border border-[#C5BFB3]" />
          </div>
          <div>
            <label className="text-xs block mb-1">কন্যা সংখ্যা</label>
            <input type="number" min={0} value={daughters} onChange={(e) => setDaughters(Math.max(0, Number(e.target.value) || 0))} className="w-full px-2.5 py-2 text-xs border border-[#C5BFB3]" />
          </div>
        </div>
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] space-y-2 text-sm">
          {hasSpouse !== 'none' && <p>স্বামী/স্ত্রী পাবেন: <strong>{spouseShare.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></p>}
          {sons > 0 && <p>প্রতি পুত্র পাবেন: <strong>{(perUnit * 2).toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></p>}
          {daughters > 0 && <p>প্রতি কন্যা পাবেন: <strong>{perUnit.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></p>}
        </div>
      </div>
    );
  }

  if (slug === 'photocopy-cost') {
    const costPerPage = paperCost + tonerPerPage;
    const totalCost = costPerPage * pages;
    const totalRev = sellPrice * pages;
    const profit = totalRev - totalCost;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="text-xs block mb-1">মোট পৃষ্ঠা</label>
            <input type="number" value={pages} onChange={(e) => setPages(Number(e.target.value) || 0)} className="w-full px-2.5 py-2 text-xs border border-[#C5BFB3]" />
          </div>
          <div>
            <label className="text-xs block mb-1">কাগজ (প্রতি পাতা ৳)</label>
            <input type="number" step="0.1" value={paperCost} onChange={(e) => setPaperCost(Number(e.target.value) || 0)} className="w-full px-2.5 py-2 text-xs border border-[#C5BFB3]" />
          </div>
          <div>
            <label className="text-xs block mb-1">টোনার/বিদ্যুৎ (৳)</label>
            <input type="number" step="0.05" value={tonerPerPage} onChange={(e) => setTonerPerPage(Number(e.target.value) || 0)} className="w-full px-2.5 py-2 text-xs border border-[#C5BFB3]" />
          </div>
          <div>
            <label className="text-xs block mb-1">বিক্রয় মূল্য (৳)</label>
            <input type="number" step="0.5" value={sellPrice} onChange={(e) => setSellPrice(Number(e.target.value) || 0)} className="w-full px-2.5 py-2 text-xs border border-[#C5BFB3]" />
          </div>
        </div>
        <div className="p-4 border border-[#DDD9D0] bg-[#FAF9F6] grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-[#57534E]">মোট খরচ</p>
            <p className="font-semibold">৳ {totalCost.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-[#57534E]">মোট বিক্রয়</p>
            <p className="font-semibold">৳ {totalRev.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-[#57534E]">নিট লাভ</p>
            <p className="font-semibold text-[#2D5A3D]">৳ {profit.toFixed(2)}</p>
          </div>
        </div>
      </div>
    );
  }

  // digital-tasbih
  return (
    <div className="max-w-md mx-auto text-center space-y-5 py-4">
      <div className="flex justify-center gap-2 flex-wrap">
        {['সুবহানাল্লাহ', 'আলহামদুলিল্লাহ', 'আল্লাহু আকবার', 'লা ইলাহা ইল্লাল্লাহ'].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setTasbihPhrase(p)}
            className={`px-3 py-1 text-xs border cursor-pointer ${
              tasbihPhrase === p ? 'bg-[#1B365D] text-white border-[#1B365D]' : 'bg-white border-[#C5BFB3]'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="p-6 border border-[#DDD9D0] bg-[#FAF9F6]">
        <p className="text-sm font-medium text-[#57534E]">{tasbihPhrase}</p>
        <p className="text-6xl font-serif font-semibold text-[#1B365D] my-4 tabular-nums">{tasbihCount}</p>
        <p className="text-xs text-[#57534E]">টার্গেট: {tasbihTarget}</p>
      </div>
      <div className="flex gap-3 justify-center">
        <button
          type="button"
          onClick={() => setTasbihCount((c) => c + 1)}
          className="px-8 py-4 text-sm font-semibold bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer"
        >
          গণনা করুন (+১)
        </button>
        <button
          type="button"
          onClick={() => setTasbihCount(0)}
          className="px-4 py-4 text-xs border border-[#C5BFB3] bg-white cursor-pointer"
        >
          Reset
        </button>
        <select
          value={tasbihTarget}
          onChange={(e) => setTasbihTarget(Number(e.target.value))}
          className="px-3 py-2 text-xs border border-[#C5BFB3] bg-white"
        >
          <option value={33}>33</option>
          <option value={99}>99</option>
          <option value={100}>100</option>
        </select>
      </div>
    </div>
  );
}
