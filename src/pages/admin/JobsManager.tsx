/**
 * Admin Job Circulars CRUD Manager — upload circular image, set category (Govt / Non-Govt),
 * manage title, description, sort order, publish state, and delete circulars.
 */
import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ApiError,
  createAdminJob,
  deleteAdminJob,
  updateAdminJob,
  uploadAdminImage,
} from '../../client/api.ts';
import type { JobCategory, JobCircular } from '../../shared/types.ts';

interface JobsManagerProps {
  token: string;
  jobs: JobCircular[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: {
  title: string;
  category: JobCategory;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isPublished: boolean;
} = {
  title: '',
  category: 'Govt',
  description: '',
  imageUrl: '',
  sortOrder: 0,
  isPublished: true,
};

const CATEGORY_LABELS: Record<JobCategory, string> = {
  Govt: 'সরকারি (Govt)',
  'Non-Govt': 'বেসরকারি (Non-Govt)',
};

export function JobsManager({ token, jobs, onRefresh }: JobsManagerProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [filterCategory, setFilterCategory] = useState<'All' | JobCategory>('All');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: jobs.length + 1 });
    setFeedback(null);
    setShowForm(true);
  }

  function openEdit(job: JobCircular) {
    setEditingId(job.id);
    setForm({
      title: job.title,
      category: job.category,
      description: job.description || '',
      imageUrl: job.imageUrl,
      sortOrder: job.sortOrder,
      isPublished: job.isPublished,
    });
    setFeedback(null);
    setShowForm(true);
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingImage(true);
    setFeedback(null);
    try {
      const { url } = await uploadAdminImage(token, 'jobs', file);
      setForm((prev) => ({ ...prev, imageUrl: url }));
      setFeedback({ type: 'success', text: 'সার্কুলার ছবি আপলোড হয়েছে। সংরক্ষণ করতে ফর্মটি সাবমিট করুন।' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'ছবি আপলোড করা যায়নি।',
      });
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!form.imageUrl.trim()) {
      setFeedback({ type: 'error', text: 'অনুগ্রহ করে চাকুরীর সার্কুলার ছবি আপলোড করুন অথবা ছবির লিংক দিন।' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        sortOrder: Number(form.sortOrder) || 0,
        isPublished: form.isPublished,
      };

      if (editingId === null) {
        await createAdminJob(token, payload);
        setFeedback({ type: 'success', text: 'নতুন চাকুরীর সার্কুলার যোগ করা হয়েছে।' });
      } else {
        await updateAdminJob(token, editingId, payload);
        setFeedback({ type: 'success', text: 'চাকুরীর সার্কুলার হালনাগাদ করা হয়েছে।' });
      }
      setShowForm(false);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'সার্কুলার সংরক্ষণ করা যায়নি।',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(job: JobCircular) {
    setFeedback(null);
    try {
      await updateAdminJob(token, job.id, {
        title: job.title,
        category: job.category,
        description: job.description,
        imageUrl: job.imageUrl,
        sortOrder: job.sortOrder,
        isPublished: !job.isPublished,
      });
      setFeedback({
        type: 'success',
        text: !job.isPublished ? 'সার্কুলার প্রকাশিত হয়েছে।' : 'সার্কুলার খসড়ায় রাখা হয়েছে।',
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'অবস্থা পরিবর্তন করা যায়নি।',
      });
    }
  }

  async function handleDelete(id: number) {
    setFeedback(null);
    try {
      await deleteAdminJob(token, id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'সার্কুলার মুছে ফেলা হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'সার্কুলার মুছে ফেলা যায়নি।',
      });
    }
  }

  const visibleJobs =
    filterCategory === 'All' ? jobs : jobs.filter((job) => job.category === filterCategory);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#DDD9D0]">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">চাকুরীর সার্কুলার</h2>
          <p className="mt-1 text-sm text-[#57534E]">
            সরকারি (Govt) ও বেসরকারি (Non-Govt) চাকুরীর সার্কুলার ছবি আপলোড ও পরিচালনা করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 text-sm font-medium bg-[#1B365D] text-white rounded-sm hover:bg-[#132744] cursor-pointer"
        >
          নতুন সার্কুলার যোগ করুন
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`p-3.5 text-sm border rounded-sm ${
            feedback.type === 'error'
              ? 'bg-[#FFF5F5] border-[#FECACA] text-[#881337]'
              : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#DDD9D0] p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#EBE7DF]">
            <h3 className="font-serif text-lg font-medium text-[#1A1A19]">
              {editingId === null ? 'নতুন চাকুরীর সার্কুলার' : 'সার্কুলার সম্পাদনা'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="text-xs font-medium text-[#57534E] hover:text-[#1A1A19] cursor-pointer"
            >
              বাতিল করুন
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="job-title" className="block text-xs font-medium text-[#57534E]">
                সার্কুলারের শিরোনাম *
              </label>
              <input
                id="job-title"
                type="text"
                required
                minLength={2}
                maxLength={180}
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="যেমন: বাংলাদেশ ব্যাংক অফিসার নিয়োগ ২০২৬"
                className="mt-1.5 w-full px-3 py-2 text-sm bg-white border border-[#DDD9D0] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <div>
              <label htmlFor="job-category" className="block text-xs font-medium text-[#57534E]">
                ক্যাটাগরি (Govt / Non-Govt) *
              </label>
              <select
                id="job-category"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value as JobCategory }))}
                className="mt-1.5 w-full px-3 py-2 text-sm bg-white border border-[#DDD9D0] rounded-sm focus:outline-none focus:border-[#1B365D]"
              >
                <option value="Govt">Govt (সরকারি)</option>
                <option value="Non-Govt">Non-Govt (বেসরকারি)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label htmlFor="job-image-upload" className="block text-xs font-medium text-[#57534E]">
                সার্কুলার ছবি আপলোড *
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center px-3.5 py-2 text-xs font-medium border border-[#1B365D] text-[#1B365D] bg-white hover:bg-[#F1EFEA] rounded-sm cursor-pointer">
                  <input
                    id="job-image-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    className="sr-only"
                  />
                  {uploadingImage ? 'আপলোড হচ্ছে...' : 'ছবি নির্বাচন করুন'}
                </label>
                {form.imageUrl && (
                  <span className="text-xs text-[#14532D] font-medium">ছবি যুক্ত হয়েছে</span>
                )}
              </div>
              <input
                type="text"
                value={form.imageUrl}
                onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                placeholder="/uploads/... অথবা https://..."
                aria-label="সার্কুলার ছবির ইউআরএল"
                className="mt-2 w-full px-3 py-2 text-xs font-mono bg-white border border-[#DDD9D0] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            {form.imageUrl && (
              <div>
                <p className="text-xs font-medium text-[#57534E] mb-1.5">প্রিভিউ</p>
                <img
                  src={form.imageUrl}
                  alt="সার্কুলার প্রিভিউ"
                  className="max-h-40 w-auto border border-[#DDD9D0] bg-[#ECE8DF] object-contain"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="job-description" className="block text-xs font-medium text-[#57534E]">
              সংক্ষিপ্ত বিবরণ / আবেদনের তথ্য (ঐচ্ছিক)
            </label>
            <textarea
              id="job-description"
              rows={3}
              maxLength={2000}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="আবেদনের শেষ তারিখ, পদ সংখ্যা বা প্রয়োজনীয় নির্দেশনা লিখুন..."
              className="mt-1.5 w-full px-3 py-2 text-sm bg-white border border-[#DDD9D0] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <label htmlFor="job-sort" className="block text-xs font-medium text-[#57534E]">
                সাজানোর ক্রম
              </label>
              <input
                id="job-sort"
                type="number"
                min={0}
                max={999}
                value={form.sortOrder}
                onChange={(e) => setForm((p) => ({ ...p, sortOrder: Number(e.target.value) || 0 }))}
                className="mt-1.5 w-24 px-3 py-2 text-sm bg-white border border-[#DDD9D0] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <label className="inline-flex items-center gap-2 pt-5 text-sm text-[#1A1A19] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
                className="w-4 h-4 accent-[#1B365D]"
              />
              প্রকাশিত (পাবলিক পেজে দেখাবে)
            </label>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="px-5 py-2.5 text-sm font-medium bg-[#1B365D] text-white rounded-sm hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : editingId === null ? 'সার্কুলার যোগ করুন' : 'পরিবর্তন সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      )}

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(['All', 'Govt', 'Non-Govt'] as const).map((cat) => {
          const active = filterCategory === cat;
          const label =
            cat === 'All'
              ? `সকল (${jobs.length})`
              : `${CATEGORY_LABELS[cat]} (${jobs.filter((j) => j.category === cat).length})`;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1B365D] text-white border-[#1B365D]'
                  : 'bg-white text-[#57534E] border-[#DDD9D0] hover:border-[#1B365D]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {visibleJobs.length === 0 ? (
        <div className="bg-white border border-[#DDD9D0] p-8 text-center text-sm text-[#57534E]">
          কোনো চাকুরীর সার্কুলার পাওয়া যায়নি। নতুন সার্কুলার যোগ করতে উপরের বাটনে ক্লিক করুন।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleJobs.map((job) => (
            <article key={job.id} className="bg-white border border-[#DDD9D0] flex flex-col">
              <div className="relative bg-[#ECE8DF] border-b border-[#EBE7DF] h-52 flex items-center justify-center overflow-hidden">
                <img
                  src={job.imageUrl}
                  alt={job.title}
                  className="w-full h-full object-cover"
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
                <span
                  className={`absolute top-3 right-3 px-2.5 py-1 text-xs font-medium rounded-sm ${
                    job.isPublished
                      ? 'bg-[#F0FDF4] text-[#14532D] border border-[#BBF7D0]'
                      : 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]'
                  }`}
                >
                  {job.isPublished ? 'প্রকাশিত' : 'খসড়া'}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="font-serif text-lg font-medium text-[#1A1A19]">{job.title}</h3>
                  {job.description && (
                    <p className="mt-2 text-sm text-[#57534E] line-clamp-3 whitespace-pre-line">
                      {job.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EBE7DF] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(job)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#DDD9D0] text-[#1A1A19] hover:border-[#1B365D] rounded-sm cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(job)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#DDD9D0] text-[#57534E] hover:text-[#1A1A19] rounded-sm cursor-pointer"
                    >
                      {job.isPublished ? 'খসড়া করুন' : 'প্রকাশ করুন'}
                    </button>
                  </div>

                  {confirmDeleteId === job.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(job.id)}
                        className="px-2.5 py-1.5 text-xs font-medium bg-[#881337] text-white rounded-sm cursor-pointer"
                      >
                        নিশ্চিত মুছুন
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs text-[#57534E] hover:text-[#1A1A19] cursor-pointer"
                      >
                        না
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(job.id)}
                      className="px-3 py-1.5 text-xs font-medium text-[#881337] hover:bg-[#FFF5F5] rounded-sm cursor-pointer"
                    >
                      মুছুন
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
