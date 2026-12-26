import { useState, type FormEvent } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import {
  ApiError,
  createAdminOnlineService,
  deleteAdminOnlineService,
  updateAdminOnlineService,
} from '../../client/api.ts';
import { AVAILABLE_TOOL_ICONS, ToolIcon } from '../../components/tools/toolIcons.tsx';
import type { OnlineServiceInput, OnlineServiceItem } from '../../shared/types.ts';

interface OnlineServicesManagerProps {
  token: string;
  items: OnlineServiceItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: OnlineServiceInput = {
  title: '',
  category: 'পরিচয়পত্র ও জন্ম নিবন্ধন',
  url: 'https://',
  description: '',
  icon: 'globe',
  accentColor: '#0f766e',
  sortOrder: 0,
  isPublished: true,
};

function formFromItem(item: OnlineServiceItem): OnlineServiceInput {
  return {
    title: item.title,
    category: item.category,
    url: item.url,
    description: item.description,
    icon: item.icon,
    accentColor: item.accentColor,
    sortOrder: item.sortOrder,
    isPublished: item.isPublished,
  };
}

export function OnlineServicesManager({ token, items, onRefresh }: OnlineServicesManagerProps) {
  const [form, setForm] = useState<OnlineServiceInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const visibleItems = items.filter((item) =>
    `${item.title} ${item.category} ${item.url} ${item.description}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase())
  );

  function startCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: items.length + 1 });
    setFeedback(null);
    setShowForm(true);
  }

  function startEdit(item: OnlineServiceItem) {
    setEditingId(item.id);
    setForm(formFromItem(item));
    setFeedback(null);
    setShowForm(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = { ...form, url: form.url.trim() };
      if (editingId === null) {
        await createAdminOnlineService(token, payload);
      } else {
        await updateAdminOnlineService(token, editingId, payload);
      }
      setShowForm(false);
      setFeedback({
        type: 'success',
        text: editingId === null ? 'নতুন সরকারি সেবা লিঙ্ক যোগ করা হয়েছে।' : 'সেবার তথ্য হালনাগাদ হয়েছে।',
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'সংরক্ষণ করা যায়নি।',
      });
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: OnlineServiceItem) {
    if (!window.confirm(`"${item.title}" লিঙ্কটি মুছে ফেলবেন?`)) return;
    setFeedback(null);
    try {
      await deleteAdminOnlineService(token, item.id);
      setFeedback({ type: 'success', text: 'লিঙ্ক মুছে ফেলা হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'মুছে ফেলা যায়নি।',
      });
    }
  }

  function field<K extends keyof OnlineServiceInput>(key: K, value: OnlineServiceInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
        <div>
          <h2 className="font-serif text-2xl font-medium">Online Service (সরকারি পোর্টাল লিঙ্ক)</h2>
          <p className="mt-1 text-xs text-[#57534E]">
            টুলস পেজের Online Service সেকশনে দেখানো বাংলাদেশ সরকারের সকল ওয়েবসাইট লিঙ্ক পরিচালনা করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          নতুন লিঙ্ক যোগ করুন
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
        <form onSubmit={submit} className="bg-white border border-[#DDD9D0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#EBE7DF] pb-3">
            <h3 className="font-serif text-lg font-medium">
              {editingId === null ? 'নতুন সরকারি সাইট লিঙ্ক' : 'লিঙ্ক সম্পাদনা'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs text-[#57534E] cursor-pointer">
              বাতিল
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="text-xs font-semibold">
              সেবার নাম (শিরোনাম)
              <input
                required
                minLength={2}
                maxLength={160}
                value={form.title}
                onChange={(e) => field('title', e.target.value)}
                placeholder="যেমন: জাতীয় পরিচয়পত্র (NID) সেবা"
                className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm font-normal"
              />
            </label>
            <label className="text-xs font-semibold">
              ক্যাটাগরি
              <input
                required
                minLength={2}
                maxLength={80}
                value={form.category}
                onChange={(e) => field('category', e.target.value)}
                placeholder="যেমন: পরিচয়পত্র ও জন্ম নিবন্ধন"
                className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm font-normal"
              />
            </label>
            <label className="md:col-span-2 text-xs font-semibold">
              সরকারি ওয়েবসাইট লিঙ্ক (URL)
              <input
                required
                type="url"
                value={form.url}
                onChange={(e) => field('url', e.target.value)}
                placeholder="https://example.gov.bd"
                className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm font-normal"
              />
            </label>
            <label className="text-xs font-semibold">
              আইকন
              <select
                value={form.icon}
                onChange={(e) => field('icon', e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] bg-white text-sm font-normal"
              >
                {AVAILABLE_TOOL_ICONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold">
              অ্যাকসেন্ট কালার
              <input
                type="color"
                value={form.accentColor}
                onChange={(e) => field('accentColor', e.target.value)}
                className="mt-1 block h-10 w-full border border-[#C5BFB3] bg-white p-1 cursor-pointer"
              />
            </label>
            <label className="text-xs font-semibold">
              প্রদর্শন ক্রম
              <input
                type="number"
                min={0}
                max={9999}
                value={form.sortOrder}
                onChange={(e) => field('sortOrder', Number(e.target.value))}
                className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm font-normal"
              />
            </label>
            <label className="flex items-center gap-2 text-sm pt-5">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => field('isPublished', e.target.checked)}
              />
              প্রকাশিত (টুলস পেজে দেখাবে)
            </label>
            <label className="md:col-span-2 text-xs font-semibold">
              সংক্ষিপ্ত বিবরণ
              <textarea
                rows={2}
                maxLength={400}
                value={form.description}
                onChange={(e) => field('description', e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm font-normal"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] px-5 py-2 text-sm font-medium bg-[#1B365D] text-white disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
          </button>
        </form>
      )}

      <label className="block text-xs font-medium text-[#57534E]">
        লিংক খুঁজুন ({visibleItems.length}/{items.length})
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="নাম, ক্যাটাগরি বা URL লিখুন"
          className="mt-1 min-h-[40px] w-full px-3 border border-[#C5BFB3] bg-white text-sm text-[#1A1A19]"
        />
      </label>

      <div className="bg-white border border-[#DDD9D0] divide-y divide-[#EBE7DF]">
        {visibleItems.map((item) => (
          <div key={item.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span
                className="grid place-items-center w-9 h-9 shrink-0"
                style={{ backgroundColor: `${item.accentColor}16`, color: item.accentColor }}
              >
                <ToolIcon name={item.icon} className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-medium text-sm">{item.title}</h3>
                  <span
                    className={`px-2 py-0.5 text-[10px] ${
                      item.isPublished ? 'bg-[#F2F9F4] text-[#14532D]' : 'bg-[#F1EFEA] text-[#57534E]'
                    }`}
                  >
                    {item.isPublished ? 'প্রকাশিত' : 'খসড়া'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#57534E] truncate">
                  {item.category} · #{item.sortOrder} ·{' '}
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1B365D] hover:underline inline-flex items-center gap-1"
                  >
                    {item.url}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => startEdit(item)}
                className="px-3 py-1.5 text-xs border border-[#C5BFB3] bg-white hover:border-[#1A1A19] cursor-pointer"
              >
                সম্পাদনা
              </button>
              <button
                type="button"
                onClick={() => void remove(item)}
                className="px-3 py-1.5 text-xs border border-[#881337]/40 text-[#881337] bg-white hover:bg-[#FDF2F4] cursor-pointer"
              >
                মুছুন
              </button>
            </div>
          </div>
        ))}
        {visibleItems.length === 0 && (
          <p className="p-6 text-sm text-[#57534E]">
            {items.length === 0 ? 'এখনো কোনো Online Service লিঙ্ক যোগ করা হয়নি।' : 'কোনো লিঙ্ক মেলেনি।'}
          </p>
        )}
      </div>
    </div>
  );
}
