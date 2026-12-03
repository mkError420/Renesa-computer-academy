/**
 * Classic, zero-icon top navigation bar adhering strictly to the 3-zone contract:
 * Brand wordmark — 4 concise single-line navigation links — 1 primary action.
 */
import { useState } from 'react';

export type PageRoute = 'services' | 'about' | 'training' | 'verify' | 'docs' | 'admin';

interface HeaderProps {
  practiceName: string;
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
}

const NAV_ITEMS: Array<{ route: PageRoute; label: string }> = [
  { route: 'services', label: 'সেবাসমূহ' },
  { route: 'about', label: 'আমাদের কথা' },
  { route: 'training', label: 'প্রশিক্ষণ' },
  { route: 'verify', label: 'সার্টিফিকেট যাচাই' },
];

export function Header({ practiceName, currentRoute, onNavigate }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSelect(route: PageRoute) {
    setMobileMenuOpen(false);
    onNavigate(route);
  }

  return (
    <header className="sticky top-0 z-30 bg-[#F8F7F4]/95 backdrop-blur-sm border-b border-[#DDD9D0]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line serif wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('services')}
          className="font-serif text-xl font-semibold tracking-tight text-[#1A1A19] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B365D]"
        >
          {practiceName}
        </button>

        {/* Zone 2: Clean single-line typography nav links */}
        <nav aria-label="প্রধান নেভিগেশন" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleSelect(item.route)}
                className={`text-sm py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B365D] ${
                  isActive
                    ? 'text-[#1B365D] font-semibold border-[#1B365D]'
                    : 'text-[#57534E] font-medium border-transparent hover:text-[#1A1A19] hover:border-[#C5BFB3]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (desktop) + text mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect(currentRoute === 'admin' ? 'services' : 'admin')}
            className={`hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] ${
              currentRoute === 'admin'
                ? 'border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F1EFEA]'
                : 'bg-[#1B365D] text-white hover:bg-[#132744]'
            }`}
          >
            {currentRoute === 'admin' ? 'মূল সাইটে ফিরুন' : 'অ্যাডমিন ড্যাশবোর্ড'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            className="md:hidden min-h-[44px] px-3 text-sm font-medium text-[#1A1A19] border border-[#DDD9D0] bg-white rounded-sm whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
          >
            {mobileMenuOpen ? 'বন্ধ করুন' : 'মেনু'}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer — pure typography, zero icons */}
      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="মোবাইল নেভিগেশন"
          className="md:hidden bg-white border-b border-[#DDD9D0] px-5 py-4"
        >
          <div className="flex flex-col divide-y divide-[#EBE7DF]">
            {NAV_ITEMS.map((item) => {
              const isActive = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleSelect(item.route)}
                  className={`text-left py-3 min-h-[44px] text-sm cursor-pointer ${
                    isActive ? 'text-[#1B365D] font-semibold' : 'text-[#1A1A19] font-medium'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="pt-3">
              <button
                type="button"
                onClick={() => handleSelect(currentRoute === 'admin' ? 'services' : 'admin')}
                className="w-full min-h-[44px] px-4 py-2 text-sm font-medium bg-[#1B365D] text-white rounded-sm cursor-pointer"
              >
                {currentRoute === 'admin' ? 'মূল সাইটে ফিরুন' : 'অ্যাডমিন ড্যাশবোর্ড'}
              </button>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
