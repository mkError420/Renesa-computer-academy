import { useMemo, useState } from 'react';
import { Check, Copy, Printer, ShieldAlert, Trash2 } from 'lucide-react';
import { printHtmlContent } from '../toolHelpers.ts';

type GdLang = 'bn' | 'en';

type GdSubjectId =
  | 'mobile'
  | 'nid'
  | 'passport'
  | 'certificate'
  | 'driving-license'
  | 'birth-cert'
  | 'sim'
  | 'bank-check'
  | 'vehicle'
  | 'bag-money'
  | 'documents'
  | 'threat'
  | 'custom';

interface GdTemplate {
  id: GdSubjectId;
  bnLabel: string;
  enLabel: string;
  bnItemName: string;
  enItemName: string;
  bnPlaceholder: string;
  enPlaceholder: string;
  isSecurity?: boolean;
}

const GD_TEMPLATES: GdTemplate[] = [
  {
    id: 'mobile',
    bnLabel: 'মোবাইল ফোন হারানো',
    enLabel: 'Lost Mobile Phone',
    bnItemName: 'ব্যবহৃত মোবাইল ফোনটি',
    enItemName: 'mobile phone',
    bnPlaceholder: 'ব্র্যান্ড, মডেল, রঙ, IMEI নম্বর ও সিম নম্বর লিখুন',
    enPlaceholder: 'Brand, model, color, IMEI number, and SIM number',
  },
  {
    id: 'nid',
    bnLabel: 'জাতীয় পরিচয়পত্র (NID) হারানো',
    enLabel: 'Lost National ID (NID) Card',
    bnItemName: 'জাতীয় পরিচয়পত্র (NID) কার্ডটি',
    enItemName: 'National ID (NID) card',
    bnPlaceholder: 'এনআইডি নম্বর, নাম ও জন্ম তারিখ লিখুন',
    enPlaceholder: 'NID number, holder name, and date of birth',
  },
  {
    id: 'passport',
    bnLabel: 'পাসপোর্ট হারানো',
    enLabel: 'Lost Passport',
    bnItemName: 'বাংলাদেশি পাসপোর্টটি',
    enItemName: 'Bangladeshi passport',
    bnPlaceholder: 'পাসপোর্ট নম্বর, ইস্যু ও মেয়াদোত্তীর্ণের তারিখ লিখুন',
    enPlaceholder: 'Passport number, issue date, and expiry date',
  },
  {
    id: 'certificate',
    bnLabel: 'শিক্ষাগত সনদপত্র / সার্টিফিকেট হারানো',
    enLabel: 'Lost Academic Certificate',
    bnItemName: 'মূল শিক্ষাগত সনদপত্রটি',
    enItemName: 'original academic certificate',
    bnPlaceholder: 'পরীক্ষার নাম (SSC/HSC/অনার্স), বোর্ড, রোল, রেজিস্ট্রেশন ও পাসের সন',
    enPlaceholder: 'Exam name (SSC/HSC/Honours), board, roll, registration, and passing year',
  },
  {
    id: 'driving-license',
    bnLabel: 'ড্রাইভিং লাইসেন্স হারানো',
    enLabel: 'Lost Driving License',
    bnItemName: 'ড্রাইভিং লাইসেন্স কার্ডটি',
    enItemName: 'driving license card',
    bnPlaceholder: 'লাইসেন্স নম্বর, ইস্যুকারী বিআরটিএ অফিস ও ধরন লিখুন',
    enPlaceholder: 'License number, issuing BRTA office, and vehicle class',
  },
  {
    id: 'birth-cert',
    bnLabel: 'জন্ম নিবন্ধন সনদ হারানো',
    enLabel: 'Lost Birth Registration Certificate',
    bnItemName: 'জন্ম নিবন্ধন সনদটি',
    enItemName: 'birth registration certificate',
    bnPlaceholder: '১৭ ডিজিটের জন্ম নিবন্ধন নম্বর ও নিবন্ধন অফিসের নাম লিখুন',
    enPlaceholder: '17-digit birth registration number and issuing office',
  },
  {
    id: 'sim',
    bnLabel: 'সিম কার্ড (SIM) হারানো',
    enLabel: 'Lost SIM Card',
    bnItemName: 'ব্যবহৃত সিম কার্ডটি',
    enItemName: 'SIM card',
    bnPlaceholder: 'অপারেটর ও হারিয়ে যাওয়া মোবাইল নম্বর লিখুন',
    enPlaceholder: 'Operator name and lost mobile number',
  },
  {
    id: 'bank-check',
    bnLabel: 'ব্যাংক চেকবই / ATM কার্ড হারানো',
    enLabel: 'Lost Bank Checkbook / ATM Card',
    bnItemName: 'ব্যাংক চেকবই / এটিএম কার্ডটি',
    enItemName: 'bank checkbook / ATM card',
    bnPlaceholder: 'ব্যাংকের নাম, শাখা, হিসাব নম্বর ও চেক/কার্ড নম্বর লিখুন',
    enPlaceholder: 'Bank name, branch, account number, and check/card number',
  },
  {
    id: 'vehicle',
    bnLabel: 'মোটরসাইকেল / যানবাহন বা কাগজপত্র হারানো',
    enLabel: 'Lost Vehicle / Registration Papers',
    bnItemName: 'যানবাহনটির মূল কাগজপত্র/টোকেনটি',
    enItemName: 'vehicle registration documents/vehicle',
    bnPlaceholder: 'রেজিস্ট্রেশন নম্বর, চেসিস ও ইঞ্জিন নম্বর, ব্র্যান্ড ও রঙ লিখুন',
    enPlaceholder: 'Registration number, chassis & engine number, brand, and color',
  },
  {
    id: 'bag-money',
    bnLabel: 'মানিব্যাগ / ব্যাগ হারানো',
    enLabel: 'Lost Wallet / Bag',
    bnItemName: 'মানিব্যাগ/ব্যাগটি',
    enItemName: 'wallet/bag',
    bnPlaceholder: 'ব্যাগের রঙ, ভেতরে থাকা টাকা ও প্রয়োজনীয় কাগজপত্রের বিবরণ',
    enPlaceholder: 'Color of bag/wallet, cash amount, and contents inside',
  },
  {
    id: 'documents',
    bnLabel: 'গুরুত্বপূর্ণ কাগজপত্র / দলিল হারানো',
    enLabel: 'Lost Important Documents / Deed',
    bnItemName: 'গুরুত্বপূর্ণ কাগজপত্র/দলিলটি',
    enItemName: 'important documents/deed',
    bnPlaceholder: 'দলিল নম্বর, খতিয়ান/দাগ নম্বর বা কাগজপত্রের বিস্তারিত বিবরণ',
    enPlaceholder: 'Deed number, khatian/dag number, or document details',
  },
  {
    id: 'threat',
    bnLabel: 'নিরাপত্তাহীনতা / হুমকি সংক্রান্ত জিডি',
    enLabel: 'Security Concern / Threat GD',
    bnItemName: '',
    enItemName: '',
    bnPlaceholder: 'ঘটনার সংক্ষিপ্ত বিবরণ, জড়িত ব্যক্তির নাম/ঠিকানা (যদি জানা থাকে)',
    enPlaceholder: 'Brief incident details, involved person name/address (if known)',
    isSecurity: true,
  },
  {
    id: 'custom',
    bnLabel: 'কাস্টম অ্যাড (নিজে লিখুন)',
    enLabel: 'Custom Add (Write Your Own)',
    bnItemName: 'প্রয়োজনীয় জিনিসটি',
    enItemName: 'item',
    bnPlaceholder: 'হারানো জিনিস বা ঘটনার বিস্তারিত বিবরণ লিখুন',
    enPlaceholder: 'Write details of the lost item or incident',
  },
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBanglaDigits(str: string): string {
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] || d);
}

function formatDateDisplay(iso: string, lang: GdLang): string {
  if (!iso) return '.......';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const formatted = `${parts[2]}/${parts[1]}/${parts[0]}`;
  return lang === 'bn' ? toBanglaDigits(formatted) : formatted;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char
  ));
}

export function PoliceGdWritingEngine() {
  const [lang, setLang] = useState<GdLang>('bn');
  const [subjectId, setSubjectId] = useState<GdSubjectId>('mobile');

  // 1. Thana & Date
  const [thanaName, setThanaName] = useState('');
  const [appDate, setAppDate] = useState(() => new Date().toISOString().slice(0, 10));

  // 2. Applicant details
  const [fullName, setFullName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [address, setAddress] = useState('');

  // 3. Lost item / incident details
  const [lostPlace, setLostPlace] = useState('');
  const [lostDateTime, setLostDateTime] = useState('');
  const [itemDetails, setItemDetails] = useState('');

  // Custom GD field (when "কাস্টম অ্যাড" is selected)
  const [customItemName, setCustomItemName] = useState('');

  const [copied, setCopied] = useState(false);

  const template = useMemo(
    () => GD_TEMPLATES.find((t) => t.id === subjectId) || GD_TEMPLATES[0],
    [subjectId]
  );

  const displayDate = formatDateDisplay(appDate, lang);
  const fThana = thanaName.trim() || '.......';
  const fName = fullName.trim() || '.......';
  const fGuardian = guardianName.trim() || '.......';
  const fMobile = mobileNo.trim() || '.......';
  const fAddress = address.trim() || '.......';
  const fPlace = lostPlace.trim() || '.......';
  const fTime = lostDateTime.trim() || '.......';
  const fDetails = itemDetails.trim() || '.......';

  const bodyParagraph = useMemo(() => {
    if (subjectId === 'custom') {
      const itemLabel = customItemName.trim() || (lang === 'bn' ? '.......' : '.......');
      if (lang === 'bn') {
        return `আমি নিম্নস্বাক্ষরকারী এই মর্মে জানাচ্ছি যে, আজ/গত ইংরেজি ${fTime} ঘটিকার সময় ${fPlace} হইতে আমার ${itemLabel} অসাবধানতাবশত হারাইয়া গিয়াছে। হারানো জিনিসের বিবরণ: ${fDetails}। অনেক খোঁজাখুঁজি করিয়াও তা পাওয়া যায় নাই। এমতাবস্থায় ভবিষ্যতের প্রয়োজনে বিষয়টি আপনার থানায় সাধারণ ডায়েরিভুক্ত (GD) করার জন্য বিনীত অনুরোধ জানাচ্ছি।`;
      }
      return `I, the undersigned, would like to respectfully inform you that on ${fTime} at ${fPlace}, my ${itemLabel} was accidentally lost. Details of the lost item: ${fDetails}. Despite thorough searching, I have not been able to find it. I therefore kindly request you to record this matter as a General Diary (GD) in your police station for future reference.`;
    }
    if (lang === 'bn') {
      if (template.isSecurity) {
        return `আমি নিম্নস্বাক্ষরকারী এই মর্মে জানাচ্ছি যে, গত/আজ ${fTime} ঘটিকার সময় ${fPlace} এলাকায়/স্থানে আমার সাথে অনাকাঙ্ক্ষিত ঘটনা/হুমকির সৃষ্টি হয়। ঘটনার বিবরণ: ${fDetails}। এমতাবস্থায় আমি চরম নিরাপত্তাহীনতায় ভুগছি। ভবিষ্যতের নিরাপত্তার স্বার্থে বিষয়টি আপনার থানায় সাধারণ ডায়েরিভুক্ত করার জন্য বিনীত অনুরোধ জানাচ্ছি।`;
      }
      return `আমি নিম্নস্বাক্ষরকারী এই মর্মে জানাচ্ছি যে, আজ/গত ইংরেজি ${fTime} ঘটিকার সময় ${fPlace} হইতে আমার ${template.bnItemName} অসাবধানতাবশত হারাইয়া গিয়াছে। হারানো জিনিসের বিবরণ: ${fDetails}। অনেক খোঁজাখুঁজি করিয়াও তা পাওয়া যায় নাই। এমতাবস্থায় ভবিষ্যতের প্রয়োজনে বিষয়টি আপনার থানায় সাধারণ ডায়েরিভুক্ত (GD) করার জন্য বিনীত অনুরোধ জানাচ্ছি।`;
    }
    if (template.isSecurity) {
      return `I, the undersigned, would like to respectfully inform you that on ${fTime} at ${fPlace}, an untoward incident/threat took place concerning my personal safety. Details of the incident: ${fDetails}. I am currently feeling insecure and request you to kindly record this matter as a General Diary (GD) in your police station for future safety and legal reference.`;
    }
    return `I, the undersigned, would like to respectfully inform you that on ${fTime} at ${fPlace}, my ${template.enItemName} was accidentally lost. Details of the lost item: ${fDetails}. Despite thorough searching, I have not been able to find it. I therefore kindly request you to record this matter as a General Diary (GD) in your police station for future reference.`;
  }, [subjectId, customItemName, lang, template, fTime, fPlace, fDetails]);

  const subjectLine =
    lang === 'bn'
      ? `বিষয়: সাধারণ ডায়েরি (GD) করার জন্য আবেদন।`
      : `Subject: Application for recording a General Diary (GD).`;

  const plainTextForCopy = useMemo(() => {
    if (lang === 'bn') {
      return [
        `তারিখ: ${displayDate}`,
        'বরাবর,',
        'ভারপ্রাপ্ত কর্মকর্তা',
        `${fThana} থানা, বাংলাদেশ।`,
        '',
        subjectLine,
        '',
        'জনাব,',
        bodyParagraph,
        '',
        'আবেদনকারীর তথ্য:',
        `নাম: ${fName}`,
        `পিতা/স্বামী: ${fGuardian}`,
        `ঠিকানা: ${fAddress}`,
        '',
        'বিনীত নিবেদক,',
        '',
        `(${fName})`,
        `মোবাইল: ${fMobile}`,
      ].join('\n');
    }
    return [
      `Date: ${displayDate}`,
      'To,',
      'The Officer-in-Charge (OC)',
      `${fThana} Police Station, Bangladesh.`,
      '',
      subjectLine,
      '',
      'Sir,',
      bodyParagraph,
      '',
      'Applicant Information:',
      `Name: ${fName}`,
      `Father/Husband: ${fGuardian}`,
      `Address: ${fAddress}`,
      '',
      'Sincerely yours,',
      '',
      `(${fName})`,
      `Mobile: ${fMobile}`,
    ].join('\n');
  }, [lang, displayDate, fThana, subjectLine, bodyParagraph, fName, fGuardian, fAddress, fMobile]);

  function handleClearAll() {
    if (!window.confirm(lang === 'bn' ? 'সব তথ্য মুছে ফেলবেন?' : 'Clear all entered details?')) return;
    setThanaName('');
    setFullName('');
    setGuardianName('');
    setMobileNo('');
    setAddress('');
    setLostPlace('');
    setLostDateTime('');
    setItemDetails('');
    setCustomItemName('');
  }

  function handleCopy() {
    void navigator.clipboard?.writeText(plainTextForCopy).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  function handlePrint() {
    const html = `
      <div class="gd-sheet">
        <p style="margin-bottom:14px;">${lang === 'bn' ? 'তারিখ' : 'Date'}: ${escapeHtml(displayDate)}</p>
        <p style="margin:0;">${lang === 'bn' ? 'বরাবর,' : 'To,'}</p>
        <p style="margin:0;">${lang === 'bn' ? 'ভারপ্রাপ্ত কর্মকর্তা' : 'The Officer-in-Charge (OC)'}</p>
        <p style="margin:0 0 18px 0;">${escapeHtml(fThana)} ${lang === 'bn' ? 'থানা, বাংলাদেশ।' : 'Police Station, Bangladesh.'}</p>
        <p style="margin:0 0 14px 0;font-weight:700;">${escapeHtml(subjectLine)}</p>
        <p style="margin:0 0 10px 0;">${lang === 'bn' ? 'জনাব,' : 'Sir,'}</p>
        <p style="margin:0 0 22px 0;text-align:justify;line-height:1.85;">${escapeHtml(bodyParagraph)}</p>
        <p style="margin:0 0 6px 0;font-weight:600;">${lang === 'bn' ? 'আবেদনকারীর তথ্য:' : 'Applicant Information:'}</p>
        <p style="margin:0;">${lang === 'bn' ? 'নাম' : 'Name'}: ${escapeHtml(fName)}</p>
        <p style="margin:0;">${lang === 'bn' ? 'পিতা/স্বামী' : 'Father/Husband'}: ${escapeHtml(fGuardian)}</p>
        <p style="margin:0 0 56px 0;">${lang === 'bn' ? 'ঠিকানা' : 'Address'}: ${escapeHtml(fAddress)}</p>
        <p style="margin:0 0 44px 0;">${lang === 'bn' ? 'বিনীত নিবেদক,' : 'Sincerely yours,'}</p>
        <div style="width:220px;border-top:1px solid #111;padding-top:6px;">
          <p style="margin:0;">(${escapeHtml(fName)})</p>
          <p style="margin:2px 0 0 0;">${lang === 'bn' ? 'মোবাইল' : 'Mobile'}: ${escapeHtml(fMobile)}</p>
        </div>
      </div>
    `;
    printHtmlContent(
      lang === 'bn' ? 'পুলিশ জিডি আবেদন' : 'Police GD Application',
      html,
      `.gd-sheet { font-family: 'Noto Sans Bengali', 'Hind Siliguri', Arial, sans-serif; font-size: 13pt; line-height: 1.75; color: #111; padding: 12mm 16mm; } @page { size: A4; margin: 12mm; }`
    );
  }

  return (
    <div className="space-y-6">
      {/* Centered Header & Language Toggle */}
      <div className="flex flex-col items-center text-center gap-3 pb-4 border-b border-[#EBE7DF]">
        <div className="inline-flex items-center gap-2.5 text-[#1E3A8A]">
          <ShieldAlert className="w-7 h-7 shrink-0" />
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold">
            {lang === 'bn' ? 'পুলিশ জিডি আবেদন রাইটিং' : 'Police GD Application Writing'}
          </h3>
        </div>

        <div className="inline-flex items-center p-1 rounded-full bg-[#F1F5F9] border border-[#CBD5E1]">
          <button
            type="button"
            onClick={() => setLang('bn')}
            className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              lang === 'bn' ? 'bg-[#0F766E] text-white shadow-sm' : 'text-[#475569] hover:text-[#1E293B]'
            }`}
          >
            বাংলা
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              lang === 'en' ? 'bg-[#0F766E] text-white shadow-sm' : 'text-[#475569] hover:text-[#1E293B]'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form Inputs */}
        <div className="lg:col-span-5 space-y-4">
          {/* Subject dropdown */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-center text-[#1E3A8A]" htmlFor="gd-subject">
              {lang === 'bn' ? 'জিডির বিষয় নির্বাচন করুন' : 'Select GD Subject'}
            </label>
            <select
              id="gd-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value as GdSubjectId)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-[#CBD5E1] rounded-md bg-white text-sm font-medium text-[#1E293B] focus:border-[#1E3A8A] focus:outline-none"
            >
              {GD_TEMPLATES.map((item) => (
                <option key={item.id} value={item.id}>
                  {lang === 'bn' ? item.bnLabel : item.enLabel}
                </option>
              ))}
            </select>

            {subjectId === 'custom' && (
              <div className="p-3 border border-[#0F766E]/40 rounded-lg bg-[#F0FDFA]">
                <input
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'হারিয়ে যাওয়ার জিনিসের নাম লিখুন'
                      : 'Enter the name of the lost item'
                  }
                  aria-label={lang === 'bn' ? 'হারিয়ে যাওয়ার জিনিসের নাম' : 'Lost item name'}
                  className="w-full min-h-[40px] px-3 border border-[#99F6E4] rounded bg-white text-sm"
                />
              </div>
            )}
          </div>

          {/* Section 1: Thana & Date */}
          <div className="p-4 border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] space-y-3">
            <h4 className="text-sm font-semibold text-center text-[#1E3A8A]">
              {lang === 'bn' ? '১. থানা ও তারিখ' : '1. Police Station & Date'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={thanaName}
                onChange={(e) => setThanaName(e.target.value)}
                placeholder={lang === 'bn' ? 'থানার নাম' : 'Police Station Name'}
                className="min-h-[40px] px-3 border border-[#CBD5E1] rounded bg-white text-sm"
              />
              <input
                type="date"
                value={appDate}
                onChange={(e) => setAppDate(e.target.value)}
                aria-label={lang === 'bn' ? 'আবেদনের তারিখ' : 'Application Date'}
                className="min-h-[40px] px-3 border border-[#CBD5E1] rounded bg-white text-sm"
              />
            </div>
          </div>

          {/* Section 2: Applicant Info */}
          <div className="p-4 border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] space-y-3">
            <h4 className="text-sm font-semibold text-center text-[#1E3A8A]">
              {lang === 'bn' ? '২. আবেদনকারীর তথ্য' : '2. Applicant Information'}
            </h4>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={lang === 'bn' ? 'আপনার পূর্ণ নাম' : 'Your Full Name'}
              className="w-full min-h-[40px] px-3 border border-[#CBD5E1] rounded bg-white text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder={lang === 'bn' ? 'পিতা/স্বামীর নাম' : 'Father / Husband Name'}
                className="min-h-[40px] px-3 border border-[#CBD5E1] rounded bg-white text-sm"
              />
              <input
                value={mobileNo}
                onChange={(e) => setMobileNo(e.target.value)}
                placeholder={lang === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'}
                className="min-h-[40px] px-3 border border-[#CBD5E1] rounded bg-white text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'পূর্ণ ঠিকানা (গ্রাম, ডাকঘর, উপজেলা, জেলা)'
                  : 'Full Address (Village, Post Office, Upazila, District)'
              }
              className="w-full px-3 py-2 border border-[#CBD5E1] rounded bg-white text-sm"
            />
          </div>

          {/* Section 3: Lost item / Incident details */}
          <div className="p-4 border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] space-y-3">
            <h4 className="text-sm font-semibold text-center text-[#1E3A8A]">
              {template.isSecurity
                ? lang === 'bn'
                  ? '৩. ঘটনার বিবরণ'
                  : '3. Incident Details'
                : lang === 'bn'
                  ? '৩. হারানো জিনিসের বিবরণ'
                  : '3. Lost Item Details'}
            </h4>
            <input
              value={lostPlace}
              onChange={(e) => setLostPlace(e.target.value)}
              placeholder={
                template.isSecurity
                  ? lang === 'bn'
                    ? 'কোথায় ঘটনাটি ঘটেছে?'
                    : 'Where did it happen?'
                  : lang === 'bn'
                    ? 'কোথা থেকে হারিয়েছে?'
                    : 'Where was it lost?'
              }
              className="w-full min-h-[40px] px-3 border border-[#CBD5E1] rounded bg-white text-sm"
            />
            <input
              value={lostDateTime}
              onChange={(e) => setLostDateTime(e.target.value)}
              placeholder={
                template.isSecurity
                  ? lang === 'bn'
                    ? 'কখন ঘটেছে? (সময় ও তারিখ)'
                    : 'When did it happen? (Time & Date)'
                  : lang === 'bn'
                    ? 'কখন হারিয়েছে? (সময় ও তারিখ)'
                    : 'When was it lost? (Time & Date)'
              }
              className="w-full min-h-[40px] px-3 border border-[#CBD5E1] rounded bg-white text-sm"
            />
            <textarea
              rows={3}
              value={itemDetails}
              onChange={(e) => setItemDetails(e.target.value)}
              placeholder={lang === 'bn' ? template.bnPlaceholder : template.enPlaceholder}
              className="w-full px-3 py-2 border border-[#CBD5E1] rounded bg-white text-sm"
            />
          </div>
        </div>

        {/* Right: Dark Frame A4 Sheet Preview + Actions */}
        <div className="lg:col-span-7 bg-[#2B303A] rounded-xl p-4 sm:p-6 space-y-5 shadow-md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wider text-[#F59E0B] uppercase mx-auto">
              A4 Sheet Preview (Print Ready)
            </p>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded bg-white/10 text-white hover:bg-white/20 cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}
            </button>
          </div>

          {/* White A4 Paper Sheet */}
          <div className="bg-white text-[#111827] shadow-lg mx-auto w-full max-w-[640px] min-h-[680px] p-7 sm:p-11 text-[14px] sm:text-[15px] leading-[1.85] font-sans">
            <p className="mb-4">
              {lang === 'bn' ? 'তারিখ' : 'Date'}: {displayDate}
            </p>
            <p>{lang === 'bn' ? 'বরাবর,' : 'To,'}</p>
            <p>{lang === 'bn' ? 'ভারপ্রাপ্ত কর্মকর্তা' : 'The Officer-in-Charge (OC)'}</p>
            <p className="mb-5">
              {fThana} {lang === 'bn' ? 'থানা, বাংলাদেশ।' : 'Police Station, Bangladesh.'}
            </p>

            <p className="font-bold mb-4">{subjectLine}</p>

            <p className="mb-2">{lang === 'bn' ? 'জনাব,' : 'Sir,'}</p>
            <p className="mb-6 text-justify">{bodyParagraph}</p>

            <p className="font-semibold mb-1">
              {lang === 'bn' ? 'আবেদনকারীর তথ্য:' : 'Applicant Information:'}
            </p>
            <p>
              {lang === 'bn' ? 'নাম' : 'Name'}: {fName}
            </p>
            <p>
              {lang === 'bn' ? 'পিতা/স্বামী' : 'Father/Husband'}: {fGuardian}
            </p>
            <p className="mb-12">
              {lang === 'bn' ? 'ঠিকানা' : 'Address'}: {fAddress}
            </p>

            <p className="mb-12">{lang === 'bn' ? 'বিনীত নিবেদক,' : 'Sincerely yours,'}</p>

            <div className="w-56 border-t border-[#111827] pt-1.5">
              <p>({fName})</p>
              <p>
                {lang === 'bn' ? 'মোবাইল' : 'Mobile'}: {fMobile}
              </p>
            </div>
          </div>

          {/* Bottom Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {lang === 'bn' ? 'প্রিন্ট করুন (A4)' : 'Print (A4)'}
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-semibold cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              {lang === 'bn' ? 'সব মুছুন' : 'Clear All'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
