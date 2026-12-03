import { useEffect, useState } from 'react';
import { fetchPublicAbout } from '../client/api.ts';
import type { AboutPageData } from '../shared/types.ts';

export function AboutPage() {
  const [about, setAbout] = useState<AboutPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicAbout()
      .then((data) => {
        if (active) setAbout(data);
      })
      .catch(() => {
        if (active) setError('আমাদের কথা পেজের তথ্য লোড করা যাচ্ছে না।');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading && !about) {
    return (
      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-16">
        <p className="text-sm text-[#57534E]">আমাদের কথা পেজ লোড হচ্ছে...</p>
      </main>
    );
  }

  if (error || !about) {
    return (
      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-16">
        <p role="alert" className="text-sm text-[#881337]">
          {error || 'আমাদের কথা পেজের তথ্য পাওয়া যায়নি।'}
        </p>
      </main>
    );
  }

  const paragraphs = about.aboutContent.split(/\n\s*\n/).filter((paragraph) => paragraph.trim());

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className={about.aboutImageUrl ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl'}>
          <p className="text-xs font-medium tracking-wider text-[#57534E]">{about.practiceName}</p>
          <h1 className="mt-4 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#1A1A19]">
            {about.aboutHeading}
          </h1>
          <div className="mt-7 space-y-5 text-base text-[#57534E] leading-8">
            {paragraphs.map((paragraph, index) => (
              <p key={`${index}-${paragraph.slice(0, 24)}`} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
          <div className="mt-8 pt-5 border-t border-[#DDD9D0] text-sm text-[#57534E]">
            <p>{about.officeLocation}</p>
            <p className="mt-1">{about.officeHours}</p>
          </div>
        </div>

        {about.aboutImageUrl && (
          <figure className="lg:col-span-5">
            <img
              src={about.aboutImageUrl}
              alt={`${about.practiceName} পরিচিতি`}
              referrerPolicy="no-referrer"
              className="w-full max-h-[440px] min-h-[280px] object-cover border border-[#DDD9D0] bg-[#ECE8DF]"
            />
          </figure>
        )}
      </section>

      {about.teamMembers.length > 0 && (
        <section className="mt-16 sm:mt-20">
          <div className="pb-6 border-b border-[#DDD9D0]">
            <p className="text-xs font-medium tracking-wider text-[#57534E]">আমাদের মানুষ</p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#1A1A19]">
              আমাদের প্রতিষ্ঠাতা ও টিম
            </h2>
          </div>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {about.teamMembers.map((member) => (
              <article key={member.id} className="bg-white border border-[#DDD9D0]">
                {member.imageUrl ? (
                  <img
                    src={member.imageUrl}
                    alt={`${member.name} — ${member.role}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-64 object-cover bg-[#ECE8DF]"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="w-full h-64 flex items-center justify-center bg-[#ECE8DF] text-4xl font-serif text-[#57534E]"
                  >
                    {member.name.trim().slice(0, 1)}
                  </div>
                )}
                <div className="p-5">
                  <p className="text-xs font-medium tracking-wide text-[#57534E]">{member.role}</p>
                  <h3 className="mt-1 font-serif text-xl font-medium text-[#1A1A19]">{member.name}</h3>
                  {member.bio && (
                    <p className="mt-3 text-sm text-[#57534E] leading-6 whitespace-pre-line">{member.bio}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
