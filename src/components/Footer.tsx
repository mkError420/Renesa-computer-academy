/**
 * Quiet editorial footer containing practice details, navigation links,
 * and OpenAPI reference links with zero decorative clutter.
 */
import type { SiteSettings } from '../shared/types.ts';
import type { PageRoute } from './Header.tsx';

interface FooterProps {
  settings: SiteSettings | null;
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const practiceName = settings?.practiceName || 'রেনেশ কম্পিউটার';
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#DDD9D0] bg-white mt-20">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#EBE7DF]">
          <div className="md:col-span-5 space-y-3">
            <p className="font-serif text-lg font-semibold text-[#1A1A19]">{practiceName}</p>
            <p className="text-sm text-[#57534E] leading-relaxed max-w-md">
              {settings?.tagline ||
                'সিস্টেম আর্কিটেকচার, সফটওয়্যার নিরাপত্তা ও কারিগরি কম্পিউটার প্রশিক্ষণ'}
            </p>
            <div className="pt-1 text-xs text-[#57534E] space-y-1">
              <p>{settings?.officeLocation || 'ঢাকা, বাংলাদেশ ও অনলাইন'}</p>
              <p>{settings?.officeHours || 'শনিবার – বৃহস্পতিবার, সকাল ০৯:০০ – সন্ধ্যা ০৬:০০'}</p>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <p className="text-xs font-semibold tracking-wider text-[#57534E]">নেভিগেশন</p>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="text-[#1A1A19] hover:text-[#1B365D] hover:underline cursor-pointer"
                >
                  প্রযুক্তি ও পরামর্শ সেবা
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('training')}
                  className="text-[#1A1A19] hover:text-[#1B365D] hover:underline cursor-pointer"
                >
                  প্রশিক্ষণ কোর্সসমূহ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('verify')}
                  className="text-[#1A1A19] hover:text-[#1B365D] hover:underline cursor-pointer"
                >
                  সার্টিফিকেট যাচাই রেজিস্ট্রি
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('docs')}
                  className="text-[#1A1A19] hover:text-[#1B365D] hover:underline cursor-pointer"
                >
                  Swagger / OpenAPI ডকুমেন্টেশন
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold tracking-wider text-[#57534E]">যোগাযোগ ও তথ্য</p>
            <div className="space-y-2 text-sm text-[#1A1A19]">
              <p>
                <a
                  href={`mailto:${settings?.contactEmail || 'inquiries@renesacomputer.example'}`}
                  className="hover:text-[#1B365D] hover:underline break-all"
                >
                  {settings?.contactEmail || 'inquiries@renesacomputer.example'}
                </a>
              </p>
              <p className="text-[#57534E] text-xs">
                সনদ প্রদানকারী কর্তৃপক্ষ: {settings?.issuingAuthority || 'রেনেশ কম্পিউটার'}
              </p>
              <p className="pt-1">
                <a
                  href="/api/openapi.json"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#1B365D] hover:underline"
                >
                  OpenAPI 3.0 JSON স্পেসিফিকেশন
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#57534E]">
          <p>&copy; {year} {practiceName}। সর্বস্বত্ব সংরক্ষিত।</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-[#1A1A19] hover:underline cursor-pointer"
            >
              অ্যাডমিন প্যানেল
            </button>
            <span aria-hidden="true">·</span>
            <a href="/api/docs" target="_blank" rel="noreferrer" className="hover:text-[#1A1A19] hover:underline">
              API রেফারেন্স
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
