import { useState, type FormEvent } from 'react';
import { ApiError, createAdminTool, deleteAdminTool, updateAdminTool } from '../../client/api.ts';
import { AVAILABLE_TOOL_ICONS } from '../../components/tools/toolIcons.tsx';
import type { ToolInput, ToolItem } from '../../shared/types.ts';

interface ToolsManagerProps {
  token: string;
  tools: ToolItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: ToolInput = {
  slug: '',
  title: '',
  category: 'Image & BG Tools',
  sectionName: 'All Tools',
  description: '',
  icon: 'wrench',
  accentColor: '#4f46e5',
  badge: '',
  toolType: 'builtin',
  externalUrl: '',
  sortOrder: 0,
  isFeatured: false,
  isPublished: true,
};

function formFromTool(tool: ToolItem): ToolInput {
  return {
    slug: tool.slug,
    title: tool.title,
    category: tool.category,
    sectionName: tool.sectionName,
    description: tool.description,
    icon: tool.icon,
    accentColor: tool.accentColor,
    badge: tool.badge,
    toolType: tool.toolType,
    externalUrl: tool.externalUrl,
    sortOrder: tool.sortOrder,
    isFeatured: tool.isFeatured,
    isPublished: tool.isPublished,
  };
}

export function ToolsManager({ token, tools, onRefresh }: ToolsManagerProps) {
  const [form, setForm] = useState<ToolInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const visibleTools = tools.filter((tool) =>
    `${tool.title} ${tool.slug} ${tool.category} ${tool.sectionName}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  );

  function startCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: tools.length + 1 });
    setFeedback(null);
    setShowForm(true);
  }

  function startEdit(tool: ToolItem) {
    setEditingId(tool.id);
    setForm(formFromTool(tool));
    setFeedback(null);
    setShowForm(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = { ...form, slug: form.slug.trim().toLowerCase(), externalUrl: form.externalUrl.trim() };
      if (editingId === null) {
        await createAdminTool(token, payload);
      } else {
        await updateAdminTool(token, editingId, payload);
      }
      setShowForm(false);
      setFeedback({ type: 'success', text: editingId === null ? 'নতুন টুল যোগ করা হয়েছে।' : 'টুলের তথ্য হালনাগাদ হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof ApiError ? err.message : 'টুল সংরক্ষণ করা যায়নি।' });
    } finally {
      setSaving(false);
    }
  }

  async function remove(tool: ToolItem) {
    if (!window.confirm(`"${tool.title}" টুলটি মুছে ফেলবেন?`)) return;
    setFeedback(null);
    try {
      await deleteAdminTool(token, tool.id);
      setFeedback({ type: 'success', text: 'টুল মুছে ফেলা হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof ApiError ? err.message : 'টুল মুছে ফেলা যায়নি।' });
    }
  }

  function field<K extends keyof ToolInput>(key: K, value: ToolInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
        <div>
          <h2 className="font-serif text-2xl font-medium">অনলাইন টুলস</h2>
          <p className="mt-1 text-xs text-[#57534E]">টুল যোগ, সম্পাদনা, প্রকাশ, বিভাগ, প্রদর্শন ক্রম এবং বাহ্যিক লিংক পরিচালনা করুন।</p>
        </div>
        <button type="button" onClick={startCreate} className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744]">
          নতুন টুল যোগ করুন
        </button>
      </div>

      {feedback && <div role={feedback.type === 'error' ? 'alert' : 'status'} className={`px-4 py-3 text-sm border ${feedback.type === 'error' ? 'border-[#881337]/30 bg-[#FDF2F4] text-[#881337]' : 'border-[#14532D]/30 bg-[#F2F9F4] text-[#14532D]'}`}>{feedback.text}</div>}

      {showForm && (
        <form onSubmit={submit} className="bg-white border border-[#DDD9D0] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#EBE7DF] pb-3">
            <h3 className="font-serif text-lg font-medium">{editingId === null ? 'নতুন টুল' : 'টুল সম্পাদনা'}</h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs text-[#57534E]">বাতিল</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="text-xs font-semibold">Slug
              <input required pattern="[a-z0-9][a-z0-9-]{1,59}" value={form.slug} onChange={(e) => field('slug', e.target.value.toLowerCase())} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
            </label>
            <label className="text-xs font-semibold">শিরোনাম
              <input required minLength={2} maxLength={140} value={form.title} onChange={(e) => field('title', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
            </label>
            <label className="text-xs font-semibold">ক্যাটাগরি
              <input required value={form.category} onChange={(e) => field('category', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
            </label>
            <label className="text-xs font-semibold">সেকশন
              <input value={form.sectionName} onChange={(e) => field('sectionName', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
            </label>
            <label className="text-xs font-semibold">আইকন
              <select value={form.icon} onChange={(e) => field('icon', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] bg-white text-sm">
                {AVAILABLE_TOOL_ICONS.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold">অ্যাকসেন্ট কালার
              <input type="color" value={form.accentColor} onChange={(e) => field('accentColor', e.target.value)} className="mt-1 block h-10 w-full border border-[#C5BFB3] bg-white p-1" />
            </label>
            <label className="text-xs font-semibold">ব্যাজ
              <input maxLength={30} value={form.badge} onChange={(e) => field('badge', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
            </label>
            <label className="text-xs font-semibold">প্রদর্শন ক্রম
              <input type="number" min={0} max={9999} value={form.sortOrder} onChange={(e) => field('sortOrder', Number(e.target.value))} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
            </label>
            <label className="text-xs font-semibold">টুলের ধরন
              <select value={form.toolType} onChange={(e) => field('toolType', e.target.value as ToolInput['toolType'])} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] bg-white text-sm">
                <option value="builtin">সাইটের টুল</option>
                <option value="external">বাহ্যিক URL</option>
              </select>
            </label>
            {form.toolType === 'external' && <label className="text-xs font-semibold">বাহ্যিক URL
              <input type="url" required value={form.externalUrl} onChange={(e) => field('externalUrl', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
            </label>}
            <label className="md:col-span-2 text-xs font-semibold">বিবরণ
              <textarea rows={3} maxLength={500} value={form.description} onChange={(e) => field('description', e.target.value)} className="mt-1 block w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
            </label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isFeatured} onChange={(e) => field('isFeatured', e.target.checked)} /> ফিচার্ড টুল</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isPublished} onChange={(e) => field('isPublished', e.target.checked)} /> প্রকাশিত</label>
          </div>
          <button type="submit" disabled={saving} className="min-h-[40px] px-5 py-2 text-sm font-medium bg-[#1B365D] text-white disabled:opacity-50">{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</button>
        </form>
      )}

      <label className="block text-xs font-medium text-[#57534E]">
        টুল খুঁজুন ({visibleTools.length}/{tools.length})
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="নাম, slug বা বিভাগ" className="mt-1 min-h-[40px] w-full px-3 border border-[#C5BFB3] bg-white text-sm text-[#1A1A19]" />
      </label>
      <div className="bg-white border border-[#DDD9D0] divide-y divide-[#EBE7DF]">
        {visibleTools.map((tool) => (
          <div key={tool.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium text-sm">{tool.title}</h3>
                <span className={`px-2 py-0.5 text-[10px] ${tool.isPublished ? 'bg-[#F2F9F4] text-[#14532D]' : 'bg-[#F1EFEA] text-[#57534E]'}`}>{tool.isPublished ? 'প্রকাশিত' : 'খসড়া'}</span>
              </div>
              <p className="mt-1 text-xs text-[#57534E]">{tool.category} · {tool.sectionName} · #{tool.sortOrder} · {tool.slug}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={() => startEdit(tool)} className="px-3 py-1.5 text-xs border border-[#C5BFB3] bg-white">সম্পাদনা</button>
              <button type="button" onClick={() => void remove(tool)} className="px-3 py-1.5 text-xs border border-[#881337]/40 text-[#881337] bg-white">মুছুন</button>
            </div>
          </div>
        ))}
        {visibleTools.length === 0 && <p className="p-6 text-sm text-[#57534E]">{tools.length === 0 ? 'এখনো কোনো টুল যোগ করা হয়নি।' : 'কোনো টুল মেলেনি।'}</p>}
      </div>
    </div>
  );
}
