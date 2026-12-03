/**
 * Page 2: Training Curriculum & Public Certificate Verification Registry.
 * Features live category/level filtering, search, expandable syllabi, and
 * full credential verification lookup — completely icon-free and responsive.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { CertificateVerifier } from '../components/CertificateVerifier.tsx';
import type { PublicOverviewResponse, TopicLevel, TrainingTopic } from '../shared/types.ts';

interface TrainingAndVerifyPageProps {
  topics: TrainingTopic[];
  overview: PublicOverviewResponse | null;
  loading: boolean;
  error: string | null;
  focusSection: 'training' | 'verify';
  initialVerifyCode?: string;
}

const SEMINAR_IMAGE_PATH = '/src/assets/images/classic_seminar_room_1796272463110.jpg';
const LEVEL_OPTIONS: Array<'All' | TopicLevel> = [
  'All',
  'Foundational',
  'Intermediate',
  'Advanced',
  'Executive',
];

const LEVEL_LABELS: Record<TopicLevel, string> = {
  Foundational: 'প্রাথমিক',
  Intermediate: 'মধ্যম',
  Advanced: 'উন্নত',
  Executive: 'নির্বাহী',
};

export function TrainingAndVerifyPage({
  topics,
  overview,
  loading,
  error,
  focusSection,
  initialVerifyCode = '',
}: TrainingAndVerifyPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | TopicLevel>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [bannerImageFailed, setBannerImageFailed] = useState(false);

  const verifySectionRef = useRef<HTMLElement | null>(null);
  const bannerImageSrc = overview?.settings?.trainingImageUrl?.trim() || SEMINAR_IMAGE_PATH;

  useEffect(() => {
    setBannerImageFailed(false);
  }, [bannerImageSrc]);

  useEffect(() => {
    if (focusSection === 'verify' && verifySectionRef.current) {
      verifySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusSection, initialVerifyCode]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(topics.map((t) => t.category))).sort();
    return ['All', ...unique];
  }, [topics]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topics.filter((topic) => {
      if (selectedCategory !== 'All' && topic.category !== selectedCategory) return false;
      if (selectedLevel !== 'All' && topic.level !== selectedLevel) return false;
      if (q) {
        const hay = `${topic.courseCode} ${topic.title} ${topic.category} ${topic.summary} ${topic.audience}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [topics, selectedCategory, selectedLevel, searchQuery]);

  function toggleSyllabus(id: number) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8">
      {/* Verification-first layout when visitor clicked "Verify Certificate" */}
      {focusSection === 'verify' && (
        <section ref={verifySectionRef} id="verify" className="pt-12 pb-10">
          <CertificateVerifier
            initialCode={initialVerifyCode}
            sampleCodes={overview?.sampleCodes || []}
          />
        </section>
      )}

      {/* Training Header & Architectural Banner */}
      <section className="py-12 border-b border-[#DDD9D0]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-wider text-[#57534E]">
              পাঠ্যক্রম ও কারিগরি সেমিনার
            </p>
            <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-[#1A1A19] leading-tight">
              প্রশিক্ষণ কোর্স ও সিলেবাস
            </h1>
            <p className="mt-4 text-base text-[#57534E] leading-relaxed max-w-2xl">
              বাস্তবভিত্তিক সিস্টেম আর্কিটেকচার, ডেটাবেস নির্ভরযোগ্যতা, সফটওয়্যার নিরাপত্তা এবং
              অটোমেশন নিয়ে অভিজ্ঞ প্রশিক্ষকদের সরাসরি ক্লাস। প্রতিটি কোর্স সফলভাবে শেষ করলে
              দেওয়া হয় অনলাইনে যাচাইযোগ্য অফিসিয়াল সার্টিফিকেট।
            </p>
          </div>
          <div className="lg:col-span-5 text-sm text-[#57534E] lg:text-right">
            <p className="font-mono text-xs tabular-nums">
              {topics.length}টি প্রকাশিত কোর্স · সরাসরি ব্যাচ ও প্রাইভেট প্রশিক্ষণ
            </p>
          </div>
        </div>

        <figure className="mt-8">
          <div className="aspect-[16/7] w-full border border-[#DDD9D0] bg-[#ECE8DF] overflow-hidden">
            {!bannerImageFailed ? (
              <img
                src={bannerImageSrc}
                alt="রেনেশ কম্পিউটার সেমিনার ও প্রশিক্ষণ কক্ষ"
                referrerPolicy="no-referrer"
                onError={() => setBannerImageFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-8 text-center">
                <p className="font-serif italic text-[#57534E]">
                  রেনেশ কম্পিউটার — কারিগরি প্রশিক্ষণ কক্ষ
                </p>
              </div>
            )}
          </div>
          <figcaption className="mt-2.5 text-xs font-serif italic text-[#57534E]">
            চিত্র ২ — অফলাইন ও অনলাইন মাধ্যমে পরিচালিত সুশৃঙ্খল প্রশিক্ষণ ব্যাচ।
          </figcaption>
        </figure>
      </section>

      {/* Filter Toolbar */}
      <section aria-label="প্রশিক্ষণ কোর্স ফিল্টার" className="py-8 border-b border-[#DDD9D0] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Interactive Category Filter Controls */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="ক্যাটাগরি অনুযায়ী দেখুন">
            {categories.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium border transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#1B365D] text-white border-[#1B365D]'
                      : 'bg-white text-[#1A1A19] border-[#DDD9D0] hover:border-[#1A1A19]'
                  }`}
                >
                  {category === 'All' ? 'সবগুলো' : category}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <div className="sm:w-44">
              <label htmlFor="topic-level-filter" className="sr-only">
                স্তর অনুযায়ী ফিল্টার করুন
              </label>
              <select
                id="topic-level-filter"
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value as 'All' | TopicLevel)}
                className="w-full min-h-[40px] px-3 py-1.5 text-xs font-medium bg-white border border-[#C5BFB3] text-[#1A1A19] focus:border-[#1B365D] focus:outline-none"
              >
                {LEVEL_OPTIONS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl === 'All' ? 'সকল স্তর' : LEVEL_LABELS[lvl]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:w-64">
              <label htmlFor="topic-search" className="sr-only">
                প্রশিক্ষণ কোর্স খুঁজুন
              </label>
              <input
                id="topic-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="কোর্সের নাম, কোড বা বিষয় খুঁজুন"
                className="w-full min-h-[40px] px-3.5 py-1.5 text-sm bg-white border border-[#C5BFB3] text-[#1A1A19] placeholder:text-[#78716C] focus:border-[#1B365D] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Curriculum Catalog */}
      <section className="py-10">
        {error && (
          <div role="alert" className="mb-6 border border-[#881337]/30 bg-[#FDF2F4] p-5 text-sm text-[#881337]">
            {error}
          </div>
        )}

        {loading && topics.length === 0 ? (
          <div className="divide-y divide-[#DDD9D0]">
            {[1, 2, 3].map((i) => (
              <div key={i} className="py-8 animate-pulse space-y-3">
                <div className="h-3 w-48 bg-[#E6E2D9]" />
                <div className="h-6 w-2/3 bg-[#E6E2D9]" />
                <div className="h-4 w-full bg-[#E6E2D9]" />
              </div>
            ))}
          </div>
        ) : filteredTopics.length === 0 ? (
          <div className="bg-white border border-[#DDD9D0] p-8 text-center">
            <p className="text-sm text-[#57534E]">
              আপনার খোঁজা তথ্য অনুযায়ী কোনো প্রশিক্ষণ কোর্স পাওয়া যায়নি।
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSelectedLevel('All');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-medium border border-[#1B365D] text-[#1B365D] hover:bg-[#F1EFEA] cursor-pointer"
            >
              ফিল্টার রিসেট করুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {filteredTopics.map((topic) => {
              const isExpanded = Boolean(expandedIds[topic.id]);
              const coverSrc = topic.coverImageUrl || overview?.settings.trainingImageUrl;
              return (
                <article
                  key={topic.id}
                  className="bg-white border border-[#DDD9D0] flex flex-col overflow-hidden"
                >
                  <div className="aspect-[16/10] w-full bg-[#EAE6DD] border-b border-[#DDD9D0] relative overflow-hidden">
                    {coverSrc ? (
                      <img
                        src={coverSrc}
                        alt={topic.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#57534E]">
                        রেনেশ কম্পিউটার
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 text-[11px] font-mono font-medium bg-[#1B365D] text-white tabular-nums">
                        {topic.courseCode}
                      </span>
                      <span className="px-2.5 py-1 text-[11px] font-medium bg-[#F8F7F4]/95 text-[#1A1A19] border border-[#DDD9D0]">
                        {topic.category} · {LEVEL_LABELS[topic.level] || topic.level}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-5">
                    <div>
                      <p className="text-xs text-[#57534E] tabular-nums">
                        {topic.duration} · {topic.format}
                      </p>
                      <h2 className="mt-2 font-serif text-xl sm:text-2xl font-medium text-[#1A1A19] leading-snug">
                        {topic.title}
                      </h2>
                      <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed">
                        {topic.summary}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#EBE7DF] space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-[#57534E]">
                          কাদের জন্য: <span className="text-[#1A1A19] font-medium">{topic.audience}</span>
                        </p>
                        {topic.syllabus.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleSyllabus(topic.id)}
                            aria-expanded={isExpanded}
                            className="min-h-[34px] text-xs font-semibold text-[#1B365D] hover:underline whitespace-nowrap cursor-pointer"
                          >
                            {isExpanded
                              ? 'সিলেবাস লুকান'
                              : `সিলেবাস দেখুন (${topic.syllabus.length}টি মডিউল)`}
                          </button>
                        )}
                      </div>

                      {isExpanded && topic.syllabus.length > 0 && (
                        <div className="bg-[#FAF9F6] border border-[#DDD9D0] px-4 py-3.5">
                          <p className="text-xs font-semibold text-[#57534E] mb-2.5">
                            কোর্সের মডিউলসমূহ
                          </p>
                          <ol className="space-y-1.5 text-sm text-[#1A1A19]">
                            {topic.syllabus.map((moduleText, idx) => (
                              <li key={idx} className="leading-relaxed">
                                <span className="font-mono text-xs text-[#57534E] mr-2 tabular-nums">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                {moduleText}
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Verification Section when visiting via "Training" */}
      {focusSection !== 'verify' && (
        <section ref={verifySectionRef} id="verify" className="pt-8 pb-12">
          <CertificateVerifier
            initialCode={initialVerifyCode}
            sampleCodes={overview?.sampleCodes || []}
          />
        </section>
      )}
    </main>
  );
}
