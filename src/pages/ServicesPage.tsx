/**
 * Page 1: Services & Practice Overview.
 * Classic institutional layout with zero icons, balanced two-column hero,
 * operational summary bar, numbered editorial service catalog, featured training
 * preview, and direct certificate verification lookup.
 */
import { useEffect, useState } from 'react';
import { CertificateVerifier } from '../components/CertificateVerifier.tsx';
import type { PageRoute } from '../components/Header.tsx';
import type { PublicOverviewResponse, ServiceItem, TrainingTopic } from '../shared/types.ts';

interface ServicesPageProps {
  overview: PublicOverviewResponse | null;
  services: ServiceItem[];
  topics: TrainingTopic[];
  loading: boolean;
  error: string | null;
  onNavigate: (route: PageRoute) => void;
  onQuickVerify: (code: string) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/classic_advisory_hall_1796272461351.jpg';

const LEVEL_LABELS: Record<string, string> = {
  Foundational: 'প্রাথমিক',
  Intermediate: 'মধ্যম',
  Advanced: 'উন্নত',
  Executive: 'নির্বাহী',
};

export function ServicesPage({
  overview,
  services,
  topics,
  loading,
  error,
  onNavigate,
  onQuickVerify,
}: ServicesPageProps) {
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const settings = overview?.settings;
  const heroImageSrc = settings?.servicesImageUrl?.trim() || HERO_IMAGE_PATH;
  const featuredTopics = topics.slice(0, 3);

  useEffect(() => {
    setHeroImageFailed(false);
  }, [heroImageSrc]);

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8">
      {/* Editorial Hero Split */}
      <section className="py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#57534E]">
                {settings?.tagline || 'সিস্টেম আর্কিটেকচার, সফটওয়্যার নিরাপত্তা ও কারিগরি কম্পিউটার প্রশিক্ষণ'}
              </p>
              <h1 className="mt-4 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#1A1A19] leading-[1.18]">
                {settings?.heroHeading ||
                  'নির্ভরযোগ্য কারিগরি পরামর্শ এবং মানসম্মত কম্পিউটার প্রশিক্ষণ।'}
              </h1>
              <p className="mt-6 text-base text-[#57534E] leading-relaxed max-w-xl">
                {settings?.heroSummary ||
                  'আমরা বাংলাদেশের প্রতিষ্ঠান ও শিক্ষার্থীদের জন্য আধুনিক সফটওয়্যার আর্কিটেকচার, ডেটাবেস সুরক্ষা এবং হাতে-কলমে প্রযুক্তি প্রশিক্ষণ দিয়ে থাকি—যার প্রতিটি কোর্স শেষে থাকে অনলাইনে যাচাইযোগ্য সার্টিফিকেট।'}
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-[#DDD9D0] flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('training')}
                className="min-h-[44px] px-6 py-2.5 text-sm font-medium bg-[#1B365D] text-white hover:bg-[#132744] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
              >
                প্রশিক্ষণ কোর্সগুলো দেখুন
              </button>
              <button
                type="button"
                onClick={() => onNavigate('verify')}
                className="min-h-[44px] px-6 py-2.5 text-sm font-medium border border-[#C5BFB3] bg-white text-[#1A1A19] hover:border-[#1A1A19] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
              >
                সার্টিফিকেট যাচাই করুন
              </button>
            </div>
          </div>

          <figure className="lg:col-span-6 flex flex-col">
            <div className="flex-1 min-h-[280px] sm:min-h-[340px] border border-[#DDD9D0] bg-[#ECE8DF] overflow-hidden">
              {!heroImageFailed ? (
                <img
                  src={heroImageSrc}
                  alt="রেনেশ কম্পিউটার প্রশিক্ষণ ও পরামর্শ কক্ষ"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-center">
                  <p className="font-serif italic text-[#57534E]">
                    রেনেশ কম্পিউটার — গবেষণা ও প্রশিক্ষণ কেন্দ্র
                  </p>
                </div>
              )}
            </div>
            <figcaption className="mt-2.5 text-xs font-serif italic text-[#57534E]">
              চিত্র ১ — কারিগরি পরামর্শ পর্যালোচনা ও আধুনিক সেমিনার স্টাডি কক্ষ।
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Full-Width Operational Summary Strip */}
      <section
        aria-label="কার্যক্রম সারসংক্ষেপ"
        className="border-y border-[#DDD9D0] py-5 grid grid-cols-2 lg:grid-cols-4 gap-6"
      >
        <div>
          <p className="text-xs text-[#57534E]">মোট সেবার ক্ষেত্র</p>
          <p className="mt-1 font-serif text-2xl font-medium text-[#1A1A19] tabular-nums">
            {overview ? String(overview.counts.services).padStart(2, '0') : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#57534E]">প্রশিক্ষণ প্রোগ্রাম</p>
          <p className="mt-1 font-serif text-2xl font-medium text-[#1A1A19] tabular-nums">
            {overview ? String(overview.counts.topics).padStart(2, '0') : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#57534E]">সক্রিয় বৈধ সার্টিফিকেট</p>
          <p className="mt-1 font-serif text-2xl font-medium text-[#1A1A19] tabular-nums">
            {overview ? String(overview.counts.validCertificates).padStart(2, '0') : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#57534E]">অফিসের অবস্থান</p>
          <p className="mt-1 text-sm font-medium text-[#1A1A19] pt-1">
            {settings?.officeLocation || 'ঢাকা, বাংলাদেশ ও অনলাইন'}
          </p>
        </div>
      </section>

      {/* Services Directory */}
      <section id="services" className="py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#DDD9D0]">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#57534E]">আমাদের সেবাসমূহ</p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#1A1A19]">
              প্রযুক্তি পরামর্শ ও প্রকৌশল সেবা
            </h2>
          </div>
          <p className="text-sm text-[#57534E] max-w-md">
            সিস্টেমের নির্ভরযোগ্যতা, নিরাপত্তা ও দীর্ঘস্থায়ী কার্যকারিতার জন্য সুশৃঙ্খল ও নির্দিষ্ট
            মেয়াদি কারিগরি সমাধান।
          </p>
        </div>

        {error && (
          <div role="alert" className="mt-8 border border-[#881337]/30 bg-[#FDF2F4] p-5 text-sm text-[#881337]">
            {error}
          </div>
        )}

        {loading && services.length === 0 ? (
          <div className="mt-10 divide-y divide-[#DDD9D0]">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
                <div className="lg:col-span-5 space-y-3">
                  <div className="h-3 w-40 bg-[#E6E2D9]" />
                  <div className="h-7 w-3/4 bg-[#E6E2D9]" />
                </div>
                <div className="lg:col-span-7 space-y-3">
                  <div className="h-4 w-full bg-[#E6E2D9]" />
                  <div className="h-4 w-5/6 bg-[#E6E2D9]" />
                </div>
              </div>
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="mt-10 bg-white border border-[#DDD9D0] p-8 text-sm text-[#57534E]">
            এখনো কোনো সেবা প্রকাশিত হয়নি। সেবা যোগ করতে অ্যাডমিন ড্যাশবোর্ডে সাইন ইন করুন।
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
            {services.map((service, index) => {
              const coverSrc = service.coverImageUrl || settings?.servicesImageUrl;
              return (
                <article
                  key={service.id}
                  className="bg-white border border-[#DDD9D0] flex flex-col overflow-hidden"
                >
                  <div className="aspect-[16/10] w-full bg-[#EAE6DD] border-b border-[#DDD9D0] relative overflow-hidden">
                    {coverSrc ? (
                      <img
                        src={coverSrc}
                        alt={service.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#57534E]">
                        রেনেশ কম্পিউটার
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="px-2.5 py-1 text-[11px] font-mono font-medium bg-[#1A1A19]/85 text-white tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="px-2.5 py-1 text-[11px] font-medium bg-[#F8F7F4]/95 text-[#1A1A19] border border-[#DDD9D0]">
                        {service.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-5">
                    <div>
                      <p className="text-xs text-[#57534E]">
                        <span>{service.engagementModel}</span>
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span className="tabular-nums">{service.typicalDuration}</span>
                      </p>
                      <h3 className="mt-2 font-serif text-xl sm:text-2xl font-medium text-[#1A1A19] leading-snug">
                        {service.title}
                      </h3>
                      <p className="mt-3 text-sm sm:text-base text-[#1A1A19]/90 leading-relaxed">
                        {service.summary}
                      </p>
                    </div>

                    {service.deliverables.length > 0 && (
                      <div className="pt-4 border-t border-[#EBE7DF]">
                        <p className="text-xs font-semibold text-[#57534E] mb-2.5">
                          প্রধান ডেলিভারেবলসমূহ
                        </p>
                        <ul className="space-y-1.5 text-sm text-[#57534E]">
                          {service.deliverables.map((item, idx) => (
                            <li key={idx} className="leading-relaxed flex items-baseline gap-2">
                              <span className="text-[#1A1A19] font-mono text-xs shrink-0 tabular-nums">
                                {index + 1}.{idx + 1}
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured Training Preview */}
      <section className="py-14 border-t border-[#DDD9D0]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium tracking-wider text-[#57534E]">
              দক্ষতা উন্নয়ন শিক্ষা
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-[#1A1A19]">
              নির্বাচিত প্রশিক্ষণ বিষয়সমূহ
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('training')}
            className="self-start sm:self-auto text-sm font-medium text-[#1B365D] hover:underline whitespace-nowrap cursor-pointer"
          >
            সম্পূর্ণ সিলেবাস দেখুন ({topics.length})
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredTopics.map((topic) => (
            <div
              key={topic.id}
              className="bg-white border border-[#DDD9D0] p-6 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs text-[#57534E]">
                  <span className="font-mono text-[#1B365D]">{topic.courseCode}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{LEVEL_LABELS[topic.level] || topic.level}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{topic.duration}</span>
                </p>
                <h3 className="mt-3 font-serif text-xl font-medium text-[#1A1A19] leading-snug">
                  {topic.title}
                </h3>
                <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
                  {topic.summary}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#EBE7DF] flex items-center justify-between text-xs text-[#57534E]">
                <span>{topic.format}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('training')}
                  className="font-medium text-[#1B365D] hover:underline cursor-pointer"
                >
                  সিলেবাস দেখুন
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Certificate Verification Section */}
      <section className="py-12">
        <CertificateVerifier
          compact
          sampleCodes={overview?.sampleCodes || []}
          onQuickSubmit={onQuickVerify}
        />
      </section>
    </main>
  );
}
