/**
 * Public Job Circulars Page ("চাকুরী") — displays published Govt and Non-Govt
 * job circular images with category filtering and full-screen image preview.
 */
import { useEffect, useState } from 'react';
import { fetchPublicJobs } from '../client/api.ts';
import type { JobCategory, JobCircular } from '../shared/types.ts';

type FilterOption = 'All' | JobCategory;

const CATEGORY_LABELS: Record<JobCategory, string> = {
  Govt: 'সরকারি (Govt)',
  'Non-Govt': 'বেসরকারি (Non-Govt)',
};

export function JobsPage() {
  const [jobs, setJobs] = useState<JobCircular[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<FilterOption>('All');
  const [previewJob, setPreviewJob] = useState<JobCircular | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicJobs()
      .then((data) => {
        if (active) setJobs(data);
      })
      .catch(() => {
        if (active) setError('চাকুরীর সার্কুলার লোড করা যাচ্ছে না। অনুগ্রহ করে পরে আবার চেষ্টা করুন।');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!previewJob) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setPreviewJob(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewJob]);

  const filteredJobs =
    selectedCategory === 'All'
      ? jobs
      : jobs.filter((job) => job.category === selectedCategory);

  const govtCount = jobs.filter((job) => job.category === 'Govt').length;
  const nonGovtCount = jobs.filter((job) => job.category === 'Non-Govt').length;

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <section className="pb-8 border-b border-[#DDD9D0]">
        <p className="text-xs font-medium tracking-wider text-[#57534E]">নিয়োগ বিজ্ঞপ্তি</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#1A1A19]">
          চাকুরী
        </h1>
        <p className="mt-4 text-base text-[#57534E] max-w-2xl leading-relaxed">
          সর্বশেষ সরকারি (Govt) এবং বেসরকারি (Non-Govt) চাকুরীর সার্কুলার দেখুন। যেকোনো সার্কুলারের ছবিতে ক্লিক করে বড় আকারে দেখতে পারবেন।
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          {(
            [
              { id: 'All', label: `সকল (${jobs.length})` },
              { id: 'Govt', label: `সরকারি / Govt (${govtCount})` },
              { id: 'Non-Govt', label: `বেসরকারি / Non-Govt (${nonGovtCount})` },
            ] as Array<{ id: FilterOption; label: string }>
          ).map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-4 py-2 text-sm font-medium rounded-sm border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1B365D] text-white border-[#1B365D]'
                    : 'bg-white text-[#57534E] border-[#DDD9D0] hover:border-[#1B365D] hover:text-[#1A1A19]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {loading ? (
        <section className="py-16">
          <p className="text-sm text-[#57534E]">চাকুরীর সার্কুলার লোড হচ্ছে...</p>
        </section>
      ) : error ? (
        <section className="py-16">
          <p role="alert" className="text-sm text-[#881337]">
            {error}
          </p>
        </section>
      ) : filteredJobs.length === 0 ? (
        <section className="py-16">
          <div className="bg-white border border-[#DDD9D0] p-10 text-center">
            <p className="text-sm text-[#57534E]">
              এই ক্যাটাগরিতে বর্তমানে কোনো প্রকাশিত চাকুরীর সার্কুলার নেই।
            </p>
          </div>
        </section>
      ) : (
        <section className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredJobs.map((job) => (
            <article key={job.id} className="bg-white border border-[#DDD9D0] flex flex-col">
              <button
                type="button"
                onClick={() => setPreviewJob(job)}
                className="group relative bg-[#ECE8DF] border-b border-[#EBE7DF] h-64 overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
              >
                <img
                  src={job.imageUrl}
                  alt={job.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span
                  className={`absolute top-3 left-3 px-2.5 py-1 text-xs font-semibold rounded-sm ${
                    job.category === 'Govt'
                      ? 'bg-[#1B365D] text-white'
                      : 'bg-[#F8F7F4] text-[#1A1A19] border border-[#DDD9D0]'
                  }`}
                >
                  {CATEGORY_LABELS[job.category]}
                </span>
              </button>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="font-serif text-xl font-medium text-[#1A1A19] leading-snug">
                    {job.title}
                  </h2>
                  {job.description && (
                    <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed whitespace-pre-line">
                      {job.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EBE7DF] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setPreviewJob(job)}
                    className="text-xs font-semibold text-[#1B365D] hover:underline cursor-pointer"
                  >
                    সার্কুলার বড় করে দেখুন
                  </button>
                  <a
                    href={job.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[#57534E] hover:text-[#1A1A19] hover:underline"
                  >
                    নতুন ট্যাবে খুলুন
                  </a>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {previewJob && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewJob.title}
          onClick={() => setPreviewJob(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#DDD9D0] max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EBE7DF] flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-[#1B365D]">
                  {CATEGORY_LABELS[previewJob.category]}
                </span>
                <h3 className="font-serif text-lg font-medium text-[#1A1A19]">{previewJob.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewJob(null)}
                className="px-3 py-1.5 text-xs font-medium border border-[#DDD9D0] text-[#1A1A19] hover:bg-[#F8F7F4] rounded-sm cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
            <div className="p-4 bg-[#F8F7F4] overflow-auto flex-1 flex items-center justify-center">
              <img
                src={previewJob.imageUrl}
                alt={previewJob.title}
                className="max-w-full max-h-[75vh] object-contain border border-[#DDD9D0] bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
