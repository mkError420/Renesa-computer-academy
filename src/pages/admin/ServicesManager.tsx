/**
 * Admin Services CRUD Manager — create, edit, publish/draft, and delete services.
 */
import { useState, type FormEvent } from 'react';
import {
  ApiError,
  createAdminService,
  deleteAdminService,
  updateAdminService,
} from '../../client/api.ts';
import type { ServiceItem } from '../../shared/types.ts';

interface ServicesManagerProps {
  token: string;
  services: ServiceItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM = {
  title: '',
  category: 'Data Systems',
  engagementModel: 'Fixed-Scope Audit',
  typicalDuration: '3 – 5 Weeks',
  summary: '',
  deliverablesText: '',
  sortOrder: 0,
  isPublished: true,
};

export function ServicesManager({ token, services, onRefresh }: ServicesManagerProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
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
      sortOrder: service.sortOrder,
      isPublished: service.isPublished,
    });
    setFeedback(null);
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const deliverables = form.deliverablesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (deliverables.length === 0) {
      setFeedback({ type: 'error', text: 'Enter at least one deliverable (one per line).' });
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
        sortOrder: Number(form.sortOrder) || 0,
        isPublished: form.isPublished,
      };

      if (editingId === null) {
        await createAdminService(token, payload);
        setFeedback({ type: 'success', text: 'Service added.' });
      } else {
        await updateAdminService(token, editingId, payload);
        setFeedback({ type: 'success', text: 'Service updated.' });
      }

      setShowForm(false);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to save service.',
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
      setFeedback({ type: 'success', text: 'Service removed.' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to delete service.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">Advisory Services</h2>
          <p className="mt-1 text-xs text-[#57534E]">
            Maintain published practice areas, deliverables, and display ordering.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap cursor-pointer"
        >
          Add Service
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
              {editingId === null ? 'New Advisory Service' : 'Edit Advisory Service'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-[#57534E] hover:text-[#1A1A19] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#1A1A19]">Service Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">Category</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">Engagement Model</label>
              <input
                type="text"
                required
                value={form.engagementModel}
                onChange={(e) => setForm({ ...form, engagementModel: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">Typical Duration</label>
              <input
                type="text"
                required
                value={form.typicalDuration}
                onChange={(e) => setForm({ ...form, typicalDuration: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">Display Order</label>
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
              <label className="block text-xs font-semibold text-[#1A1A19]">Summary</label>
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
                Deliverables (one per line)
              </label>
              <textarea
                required
                rows={4}
                value={form.deliverablesText}
                onChange={(e) => setForm({ ...form, deliverablesText: e.target.value })}
                placeholder="Normalized schema review&#10;Indexing strategy report"
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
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
                Published on public Services page
              </label>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingId === null ? 'Save Service' : 'Update Service'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] px-4 py-2 text-xs font-medium border border-[#C5BFB3] bg-white text-[#1A1A19] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#DDD9D0] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DDD9D0] bg-[#F1EFEA] text-xs font-semibold text-[#57534E]">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Service</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Duration</th>
              <th className="py-3 px-4">Visibility</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBE7DF] text-sm">
            {services.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-sm text-[#57534E]">
                  No services recorded yet.
                </td>
              </tr>
            ) : (
              services.map((svc) => (
                <tr key={svc.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3.5 px-4 font-mono text-xs text-[#57534E] tabular-nums">
                    {svc.sortOrder}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-[#1A1A19]">{svc.title}</p>
                    <p className="text-xs text-[#57534E]">{svc.engagementModel}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap">
                    {svc.category}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                    {svc.typicalDuration}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                    <span className={svc.isPublished ? 'text-[#14532D]' : 'text-[#92400E]'}>
                      {svc.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap text-xs space-x-3">
                    <button
                      type="button"
                      onClick={() => openEdit(svc)}
                      className="text-[#1B365D] font-medium hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    {confirmDeleteId === svc.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDelete(svc.id)}
                          className="text-[#881337] font-semibold hover:underline cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[#57534E] hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(svc.id)}
                        className="text-[#881337] hover:underline cursor-pointer"
                      >
                        Delete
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
