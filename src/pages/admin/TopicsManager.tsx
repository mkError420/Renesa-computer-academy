/**
 * Admin Training Topics CRUD Manager — maintain course codes, levels, formats, and syllabi.
 */
import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ApiError,
  createAdminTopic,
  deleteAdminTopic,
  updateAdminTopic,
  uploadAdminImage,
} from '../../client/api.ts';
import type { TopicLevel, TrainingTopic } from '../../shared/types.ts';

interface TopicsManagerProps {
  token: string;
  topics: TrainingTopic[];
  onRefresh: () => Promise<void>;
}

const LEVELS: TopicLevel[] = ['Foundational', 'Intermediate', 'Advanced', 'Executive'];

const LEVEL_LABELS: Record<TopicLevel, string> = {
  Foundational: 'প্রাথমিক',
  Intermediate: 'মধ্যম',
  Advanced: 'উন্নত',
  Executive: 'নির্বাহী',
};

const EMPTY_FORM = {
  courseCode: '',
  title: '',
  category: 'আর্কিটেকচার',
  level: 'Intermediate' as TopicLevel,
  duration: '২ দিন (১৪ ঘণ্টা)',
  format: 'লাইভ সেমিনার ও ল্যাব',
  audience: 'ব্যাকএন্ড ও ফুল-স্ট্যাক ডেভেলপার',
  summary: '',
  syllabusText: '',
  coverImageUrl: '',
  isPublished: true,
};

export function TopicsManager({ token, topics, onRefresh }: TopicsManagerProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFeedback(null);
    setShowForm(true);
  }

  function openEdit(topic: TrainingTopic) {
    setEditingId(topic.id);
    setForm({
      courseCode: topic.courseCode,
      title: topic.title,
      category: topic.category,
      level: topic.level,
      duration: topic.duration,
      format: topic.format,
      audience: topic.audience,
      summary: topic.summary,
      syllabusText: topic.syllabus.join('\n'),
      coverImageUrl: topic.coverImageUrl || '',
      isPublished: topic.isPublished,
    });
    setFeedback(null);
    setShowForm(true);
  }

  async function handleCoverUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingCover(true);
    setFeedback(null);
    try {
      const { url } = await uploadAdminImage(token, 'topic', file);
      setForm((prev) => ({ ...prev, coverImageUrl: url }));
      setFeedback({ type: 'success', text: 'কোর্সের কভার ছবি আপলোড হয়েছে। সংরক্ষণ করতে ফর্মটি সাবমিট করুন।' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'ছবি আপলোড করা যায়নি।',
      });
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const syllabus = form.syllabusText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const payload = {
        courseCode: form.courseCode.trim().toUpperCase(),
        title: form.title.trim(),
        category: form.category.trim(),
        level: form.level,
        duration: form.duration.trim(),
        format: form.format.trim(),
        audience: form.audience.trim(),
        summary: form.summary.trim(),
        syllabus,
        coverImageUrl: form.coverImageUrl.trim(),
        isPublished: form.isPublished,
      };

      if (editingId === null) {
        await createAdminTopic(token, payload);
        setFeedback({ type: 'success', text: 'নতুন প্রশিক্ষণ কোর্স তৈরি হয়েছে।' });
      } else {
        await updateAdminTopic(token, editingId, payload);
        setFeedback({ type: 'success', text: 'প্রশিক্ষণ কোর্স হালনাগাদ হয়েছে।' });
      }

      setShowForm(false);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'প্রশিক্ষণ কোর্স সংরক্ষণ করা যায়নি।',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    setFeedback(null);
    try {
      await deleteAdminTopic(token, id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'প্রশিক্ষণ কোর্স মুছে ফেলা হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'প্রশিক্ষণ কোর্স মুছে ফেলা যায়নি।',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">প্রশিক্ষণ কোর্সসমূহ</h2>
          <p className="mt-1 text-xs text-[#57534E]">
            প্রশিক্ষণ প্রোগ্রাম, স্তর এবং কোর্স মডিউলের সিলেবাস পরিচালনা করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap cursor-pointer"
        >
          নতুন কোর্স যোগ করুন
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`px-4 py-3 text-sm border ${
            feedback.type === 'error'
              ? 'border-[#881337]/30 bg-[#FDF2F4] text-[#881337]'
              : 'border-[#14532D]/30 bg-[#F2F9F4] text-[#14532D]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#DDD9D0] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#EBE7DF] pb-3">
            <h3 className="font-serif text-lg font-medium text-[#1A1A19]">
              {editingId === null ? 'নতুন প্রশিক্ষণ কোর্স' : 'প্রশিক্ষণ কোর্স সম্পাদনা'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-[#57534E] hover:text-[#1A1A19] cursor-pointer"
            >
              বাতিল
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">কোর্স কোড</label>
              <input
                type="text"
                required
                placeholder="TRN-501"
                value={form.courseCode}
                onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 font-mono text-sm uppercase bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">স্তর</label>
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value as TopicLevel })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {LEVEL_LABELS[lvl]}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#1A1A19]">কোর্সের শিরোনাম</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">ক্যাটাগরি</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">সময়কাল</label>
              <input
                type="text"
                required
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">প্রশিক্ষণের ধরন</label>
              <input
                type="text"
                required
                value={form.format}
                onChange={(e) => setForm({ ...form, format: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">কাদের জন্য</label>
              <input
                type="text"
                required
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#1A1A19]">সংক্ষিপ্ত বিবরণ</label>
              <textarea
                required
                rows={3}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#1A1A19]">
                সিলেবাস মডিউল (প্রতি লাইনে একটি, ঐচ্ছিক)
              </label>
              <textarea
                rows={4}
                value={form.syllabusText}
                onChange={(e) => setForm({ ...form, syllabusText: e.target.value })}
                placeholder="মডিউল ১: মূল ধারণা&#10;মডিউল ২: ব্যবহারিক অনুশীলন"
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 border border-[#DDD9D0] bg-[#FAF9F6] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#1A1A19]">
                    কোর্সের কভার ছবি (Cover Image)
                  </label>
                  <p className="text-[11px] text-[#57534E]">
                    পাবলিক প্রশিক্ষণ পাতায় এই কোর্সের কার্ডে প্রদর্শিত হবে (JPG, PNG, WebP বা GIF, সর্বোচ্চ ৪MB)।
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center min-h-[34px] px-3 py-1.5 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer">
                    {uploadingCover ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড করুন'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploadingCover}
                      onChange={(e) => void handleCoverUpload(e)}
                      className="sr-only"
                    />
                  </label>
                  {form.coverImageUrl && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, coverImageUrl: '' })}
                      className="min-h-[34px] px-3 py-1.5 text-xs border border-[#C5BFB3] bg-white text-[#881337] hover:bg-[#FDF2F4] cursor-pointer"
                    >
                      মুছুন
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-8">
                  <input
                    type="text"
                    value={form.coverImageUrl}
                    onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                    placeholder="/uploads/topic-... অথবা https://example.com/course-cover.jpg"
                    className="w-full min-h-[40px] px-3 py-1.5 font-mono text-xs bg-white border border-[#C5BFB3] focus:border-[#1B365D] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <div className="aspect-[16/10] w-full bg-[#EAE6DD] border border-[#DDD9D0] overflow-hidden flex items-center justify-center">
                    {form.coverImageUrl ? (
                      <img
                        src={form.coverImageUrl}
                        alt="কোর্সের কভার প্রিভিউ"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-[#57534E]">কোনো ছবি নেই</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="md:col-span-2 flex items-center gap-2.5 pt-1">
              <input
                id="topic-published"
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="h-4 w-4 accent-[#1B365D]"
              />
              <label htmlFor="topic-published" className="text-sm text-[#1A1A19]">
                পাবলিক প্রশিক্ষণ পাতায় প্রকাশ করুন
              </label>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : editingId === null ? 'কোর্স সংরক্ষণ করুন' : 'কোর্স আপডেট করুন'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] px-4 py-2 text-xs font-medium border border-[#C5BFB3] bg-white text-[#1A1A19] cursor-pointer"
            >
              বাতিল
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#DDD9D0] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DDD9D0] bg-[#F1EFEA] text-xs font-semibold text-[#57534E]">
              <th className="py-3 px-4">কোড</th>
              <th className="py-3 px-4">প্রোগ্রাম</th>
              <th className="py-3 px-4">স্তর</th>
              <th className="py-3 px-4">সময়কাল</th>
              <th className="py-3 px-4">অবস্থা</th>
              <th className="py-3 px-4 text-right">অ্যাকশন</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBE7DF] text-sm">
            {topics.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-sm text-[#57534E]">
                  এখনো কোনো প্রশিক্ষণ কোর্স যোগ করা হয়নি।
                </td>
              </tr>
            ) : (
              topics.map((topic) => (
                <tr key={topic.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3.5 px-4 font-mono text-xs font-medium text-[#1B365D] whitespace-nowrap">
                    {topic.courseCode}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-10 shrink-0 bg-[#EAE6DD] border border-[#DDD9D0] overflow-hidden flex items-center justify-center">
                        {topic.coverImageUrl ? (
                          <img
                            src={topic.coverImageUrl}
                            alt={topic.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] text-[#57534E]">—</span>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-[#1A1A19]">{topic.title}</p>
                        <p className="text-xs text-[#57534E]">
                          {topic.category} · {topic.syllabus.length}টি মডিউল
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap">
                    {LEVEL_LABELS[topic.level] || topic.level}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                    {topic.duration}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                    <span className={topic.isPublished ? 'text-[#14532D]' : 'text-[#92400E]'}>
                      {topic.isPublished ? 'প্রকাশিত' : 'খসড়া'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap text-xs space-x-3">
                    <button
                      type="button"
                      onClick={() => openEdit(topic)}
                      className="text-[#1B365D] font-medium hover:underline cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                    {confirmDeleteId === topic.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDelete(topic.id)}
                          className="text-[#881337] font-semibold hover:underline cursor-pointer"
                        >
                          নিশ্চিত করুন
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[#57534E] hover:underline cursor-pointer"
                        >
                          বাতিল
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(topic.id)}
                        className="text-[#881337] hover:underline cursor-pointer"
                      >
                        মুছুন
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
