/**
 * Admin Training Topics CRUD Manager — maintain course codes, levels, formats, and syllabi.
 */
import { useState, type FormEvent } from 'react';
import {
  ApiError,
  createAdminTopic,
  deleteAdminTopic,
  updateAdminTopic,
} from '../../client/api.ts';
import type { TopicLevel, TrainingTopic } from '../../shared/types.ts';

interface TopicsManagerProps {
  token: string;
  topics: TrainingTopic[];
  onRefresh: () => Promise<void>;
}

const LEVELS: TopicLevel[] = ['Foundational', 'Intermediate', 'Advanced', 'Executive'];

const EMPTY_FORM = {
  courseCode: '',
  title: '',
  category: 'Architecture',
  level: 'Intermediate' as TopicLevel,
  duration: '2 Days (14 Hours)',
  format: 'Live Seminar & Labs',
  audience: 'Backend & Full-Stack Engineers',
  summary: '',
  syllabusText: '',
  isPublished: true,
};

export function TopicsManager({ token, topics, onRefresh }: TopicsManagerProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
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
      isPublished: topic.isPublished,
    });
    setFeedback(null);
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const syllabus = form.syllabusText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (syllabus.length === 0) {
      setFeedback({ type: 'error', text: 'Enter at least one syllabus module (one per line).' });
      return;
    }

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
        isPublished: form.isPublished,
      };

      if (editingId === null) {
        await createAdminTopic(token, payload);
        setFeedback({ type: 'success', text: 'Training topic created.' });
      } else {
        await updateAdminTopic(token, editingId, payload);
        setFeedback({ type: 'success', text: 'Training topic updated.' });
      }

      setShowForm(false);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to save training topic.',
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
      setFeedback({ type: 'success', text: 'Training topic deleted.' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to delete training topic.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">Training Topics</h2>
          <p className="mt-1 text-xs text-[#57534E]">
            Maintain training programs, target levels, and course module syllabi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap cursor-pointer"
        >
          Add Training Topic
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
              {editingId === null ? 'New Training Topic' : 'Edit Training Topic'}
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
            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">Course Code</label>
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
              <label className="block text-xs font-semibold text-[#1A1A19]">Level</label>
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value as TopicLevel })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#1A1A19]">Program Title</label>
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
              <label className="block text-xs font-semibold text-[#1A1A19]">Duration</label>
              <input
                type="text"
                required
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">Delivery Format</label>
              <input
                type="text"
                required
                value={form.format}
                onChange={(e) => setForm({ ...form, format: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">Target Audience</label>
              <input
                type="text"
                required
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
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
                Syllabus Modules (one per line)
              </label>
              <textarea
                required
                rows={4}
                value={form.syllabusText}
                onChange={(e) => setForm({ ...form, syllabusText: e.target.value })}
                placeholder="Module 1: Foundations&#10;Module 2: Practical Implementation"
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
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
                Published on public Training Curriculum page
              </label>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingId === null ? 'Save Topic' : 'Update Topic'}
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
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Program</th>
              <th className="py-3 px-4">Level</th>
              <th className="py-3 px-4">Duration</th>
              <th className="py-3 px-4">Visibility</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBE7DF] text-sm">
            {topics.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-sm text-[#57534E]">
                  No training topics recorded yet.
                </td>
              </tr>
            ) : (
              topics.map((topic) => (
                <tr key={topic.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3.5 px-4 font-mono text-xs font-medium text-[#1B365D] whitespace-nowrap">
                    {topic.courseCode}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-[#1A1A19]">{topic.title}</p>
                    <p className="text-xs text-[#57534E]">
                      {topic.category} · {topic.syllabus.length} Modules
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap">
                    {topic.level}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                    {topic.duration}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                    <span className={topic.isPublished ? 'text-[#14532D]' : 'text-[#92400E]'}>
                      {topic.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap text-xs space-x-3">
                    <button
                      type="button"
                      onClick={() => openEdit(topic)}
                      className="text-[#1B365D] font-medium hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    {confirmDeleteId === topic.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDelete(topic.id)}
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
                        onClick={() => setConfirmDeleteId(topic.id)}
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
