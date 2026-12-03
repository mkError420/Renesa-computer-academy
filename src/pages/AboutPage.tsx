import type { PublicOverviewResponse } from '../shared/types.ts';

interface AboutPageProps {
  overview: PublicOverviewResponse | null;
  loading: boolean;
  error: string | null;
}

export function AboutPage({ overview, loading, error }: AboutPageProps) {
  const settings = overview?.settings;
  const paragraphs = settings?.aboutContent.split(/\n\s*\n/).filter((paragraph) => paragraph.trim()) ?? [];

  return (
    <main className="max-w-4xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
      <section className="bg-white border border-[#DDD9D0] p-7 sm:p-12">
        <p className="text-xs font-medium tracking-wider text-[#57534E]">
          {settings?.practiceName || 'রেনেশ কম্পিউটার'}
        </p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#1A1A19]">
          {settings?.aboutHeading || 'আমাদের কথা'}
        </h1>
        <div className="mt-8 border-t border-[#DDD9D0] pt-7">
          {loading && !settings ? (
            <p className="text-sm text-[#57534E]">তথ্য লোড হচ্ছে...</p>
          ) : error && !settings ? (
            <p role="alert" className="text-sm text-[#881337]">{error}</p>
          ) : paragraphs.length > 0 ? (
            <div className="space-y-5 text-base text-[#57534E] leading-8">
              {paragraphs.map((paragraph, index) => (
                <p key={`${index}-${paragraph.slice(0, 24)}`} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#57534E]">এই পেজের তথ্য এখনো যোগ করা হয়নি।</p>
          )}
        </div>
        {settings && (
          <div className="mt-10 pt-6 border-t border-[#EBE7DF] text-sm text-[#57534E]">
            <p>{settings.officeLocation}</p>
            <p className="mt-1">{settings.officeHours}</p>
          </div>
        )}
      </section>
    </main>
  );
}
