/**
 * Admin Services CRUD Manager — create, edit, publish/draft, and delete services.
 */
import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ApiError,
  createAdminService,
  deleteAdminService,
  updateAdminService,
  uploadAdminImage,
} from '../../client/api.ts';
import type { ServiceItem } from '../../shared/types.ts';

interface ServicesManagerProps {
  token: string;
  services: ServiceItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM = {
  title: '',
  category: 'ডেটা সিস্টেম',
  engagementModel: 'নির্দিষ্ট মেয়াদি অডিট',
  typicalDuration: '৩ – ৫ সপ্তাহ',
  summary: '',
  deliverablesText: '',
  coverImageUrl: '',
  sortOrder: 0,
  isPublished: true,
};

export function ServicesManager({ token, services, onRefresh }: ServicesManagerProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: services.length + 1 });
    setFeedback(null);
    setShowForm(true);
  }

  function openEdit(service: ServiceItem) {
    setEditingId(service.id);
    setForm({
      title: service.title,
      category: service.category,
      engagementModel: service.engagementModel,
      typicalDuration: service.typicalDuration,
      summary: service.summary,
      deliverablesText: service.deliverables.join('\n'),
      coverImageUrl: service.coverImageUrl || '',
      sortOrder: service.sortOrder,
      isPublished: service.isPublished,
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
      const { url } = await uploadAdminImage(token, 'service', file);
      setForm((prev) => ({ ...prev, coverImageUrl: url }));
      setFeedback({ type: 'success', text: 'সেবার কভার ছবি আপলোড হয়েছে। সংরক্ষণ করতে ফর্মটি সাবমিট করুন।' });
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

    const deliverables = form.deliverablesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (deliverables.length === 0) {
      setFeedback({ type: 'error', text: 'কমপক্ষে একটি ডেলিভারেবল লিখুন (প্রতি লাইনে একটি)।' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category.trim(),
        engagementModel: form.engagementModel.trim(),
        typicalDuration: form.typicalDuration.trim(),
        summary: form.summary.trim(),
        deliverables,
        coverImageUrl: form.coverImageUrl.trim(),
        sortOrder: Number(form.sortOrder) || 0,
        isPublished: form.isPublished,
      };

      if (editingId === null) {
        await createAdminService(token, payload);
        setFeedback({ type: 'success', text: 'নতুন সেবা যোগ করা হয়েছে।' });
      } else {
        await updateAdminService(token, editingId, payload);
        setFeedback({ type: 'success', text: 'সেবার তথ্য হালনাগাদ করা হয়েছে।' });
      }

      setShowForm(false);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'সেবা সংরক্ষণ করা যায়নি।',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    setFeedback(null);
    try {
      await deleteAdminService(token, id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'সেবা মুছে ফেলা হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'সেবা মুছে ফেলা যায়নি।',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">পরামর্শ ও প্রযুক্তি সেবা</h2>
          <p className="mt-1 text-xs text-[#57534E]">
            প্রকাশিত সেবার তালিকা, ডেলিভারেবল ও প্রদর্শনের ক্রম পরিচালনা করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap cursor-pointer"
        >
          নতুন সেবা যোগ করুন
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
              {editingId === null ? 'নতুন সেবা' : 'সেবা সম্পাদনা'}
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
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#1A1A19]">সেবার শিরোনাম</label>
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
              <label className="block text-xs font-semibold text-[#1A1A19]">সেবার ধরন</label>
              <input
                type="text"
                required
                value={form.engagementModel}
                onChange={(e) => setForm({ ...form, engagementModel: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">সম্ভাব্য সময়কাল</label>
              <input
                type="text"
                required
                value={form.typicalDuration}
                onChange={(e) => setForm({ ...form, typicalDuration: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">প্রদর্শন ক্রম</label>
              <input
                type="number"
                min={0}
                max={999}
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 font-mono text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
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
                ডেলিভারেবলসমূহ (প্রতি লাইনে একটি)
              </label>
              <textarea
                required
                rows={4}
                value={form.deliverablesText}
                onChange={(e) => setForm({ ...form, deliverablesText: e.target.value })}
                placeholder="ডেটাবেস স্কিমা পর্যালোচনা&#10;ইনডেক্সিং ও পারফরম্যান্স রিপোর্ট"
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 border border-[#DDD9D0] bg-[#FAF9F6] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#1A1A19]">
                    সেবার কভার ছবি (Cover Image)
                  </label>
                  <p className="text-[11px] text-[#57534E]">
                    পাবলিক সেবাসমূহ পাতায় এই সেবার কার্ডে প্রদর্শিত হবে (JPG, PNG, WebP বা GIF, সর্বোচ্চ ৪MB)।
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
                    placeholder="/uploads/service-... অথবা https://example.com/cover.jpg"
                    className="w-full min-h-[40px] px-3 py-1.5 font-mono text-xs bg-white border border-[#C5BFB3] focus:border-[#1B365D] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <div className="aspect-[16/10] w-full bg-[#EAE6DD] border border-[#DDD9D0] overflow-hidden flex items-center justify-center">
                    {form.coverImageUrl ? (
                      <img
                        src={form.coverImageUrl}
                        alt="সেবার কভার প্রিভিউ"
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
                id="service-published"
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="h-4 w-4 accent-[#1B365D]"
              />
              <label htmlFor="service-published" className="text-sm text-[#1A1A19]">
                পাবলিক সেবা পাতায় প্রকাশ করুন
              </label>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : editingId === null ? 'সেবা সংরক্ষণ করুন' : 'সেবা আপডেট করুন'}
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
              <th className="py-3 px-4">ক্রম</th>
              <th className="py-3 px-4">সেবা</th>
              <th className="py-3 px-4">ক্যাটাগরি</th>
              <th className="py-3 px-4">সময়কাল</th>
              <th className="py-3 px-4">অবস্থা</th>
              <th className="py-3 px-4 text-right">অ্যাকশন</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBE7DF] text-sm">
            {services.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-sm text-[#57534E]">
                  এখনো কোনো সেবা যোগ করা হয়নি।
                </td>
              </tr>
            ) : (
              services.map((svc) => (
                <tr key={svc.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3.5 px-4 font-mono text-xs text-[#57534E] tabular-nums">
                    {svc.sortOrder}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-10 shrink-0 bg-[#EAE6DD] border border-[#DDD9D0] overflow-hidden flex items-center justify-center">
                        {svc.coverImageUrl ? (
                          <img
                            src={svc.coverImageUrl}
                            alt={svc.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] text-[#57534E]">—</span>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-[#1A1A19]">{svc.title}</p>
                        <p className="text-xs text-[#57534E]">{svc.engagementModel}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap">
                    {svc.category}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                    {svc.typicalDuration}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                    <span className={svc.isPublished ? 'text-[#14532D]' : 'text-[#92400E]'}>
                      {svc.isPublished ? 'প্রকাশিত' : 'খসড়া'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap text-xs space-x-3">
                    <button
                      type="button"
                      onClick={() => openEdit(svc)}
                      className="text-[#1B365D] font-medium hover:underline cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                    {confirmDeleteId === svc.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDelete(svc.id)}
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
                        onClick={() => setConfirmDeleteId(svc.id)}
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
