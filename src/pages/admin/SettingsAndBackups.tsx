/**
 * Site Settings Editor & Automated Data Backup Snapshot Manager for Admin Dashboard.
 */
import { useEffect, useState, type FormEvent } from 'react';
import {
  ApiError,
  createAdminBackup,
  downloadAdminBackup,
  updateAdminSettings,
} from '../../client/api.ts';
import type { BackupRecord, SiteSettings } from '../../shared/types.ts';

interface SettingsManagerProps {
  token: string;
  settings: SiteSettings | null;
  onRefresh: () => Promise<void>;
}

export function SettingsManager({ token, settings, onRefresh }: SettingsManagerProps) {
  const [form, setForm] = useState({
    practiceName: '',
    tagline: '',
    heroHeading: '',
    heroSummary: '',
    contactEmail: '',
    officeLocation: '',
    officeHours: '',
    issuingAuthority: '',
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (settings) {
      setForm({
        practiceName: settings.practiceName,
        tagline: settings.tagline,
        heroHeading: settings.heroHeading,
        heroSummary: settings.heroSummary,
        contactEmail: settings.contactEmail,
        officeLocation: settings.officeLocation,
        officeHours: settings.officeHours,
        issuingAuthority: settings.issuingAuthority,
      });
    }
  }, [settings]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await updateAdminSettings(token, form);
      setFeedback({ type: 'success', text: 'সাইট সেটিংস সংরক্ষণ ও প্রকাশ করা হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'সেটিংস হালনাগাদ করা যায়নি।',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#DDD9D0]">
        <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">সাইট সেটিংস</h2>
        <p className="mt-1 text-xs text-[#57534E]">
          প্রতিষ্ঠানের নাম, হোমপেজের লেখা, যোগাযোগের তথ্য এবং সার্টিফিকেট প্রদানকারী কর্তৃপক্ষ হালনাগাদ করুন।
        </p>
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

      <form onSubmit={handleSubmit} className="bg-white border border-[#DDD9D0] p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1A1A19]">প্রতিষ্ঠানের নাম</label>
            <input
              type="text"
              required
              value={form.practiceName}
              onChange={(e) => setForm({ ...form, practiceName: e.target.value })}
              className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A1A19]">
              সনদ প্রদানকারী কর্তৃপক্ষ
            </label>
            <input
              type="text"
              required
              value={form.issuingAuthority}
              onChange={(e) => setForm({ ...form, issuingAuthority: e.target.value })}
              className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#1A1A19]">ট্যাগলাইন</label>
            <input
              type="text"
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#1A1A19]">হোমপেজের প্রধান শিরোনাম</label>
            <input
              type="text"
              required
              value={form.heroHeading}
              onChange={(e) => setForm({ ...form, heroHeading: e.target.value })}
              className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#1A1A19]">হোমপেজের পরিচিতি</label>
            <textarea
              required
              rows={3}
              value={form.heroSummary}
              onChange={(e) => setForm({ ...form, heroSummary: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A1A19]">যোগাযোগের ইমেইল</label>
            <input
              type="email"
              required
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A1A19]">অফিসের ঠিকানা</label>
            <input
              type="text"
              required
              value={form.officeLocation}
              onChange={(e) => setForm({ ...form, officeLocation: e.target.value })}
              className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#1A1A19]">অফিস সময়সূচি</label>
            <input
              type="text"
              required
              value={form.officeHours}
              onChange={(e) => setForm({ ...form, officeHours: e.target.value })}
              className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সংরক্ষণ করুন'}
          </button>
        </div>
      </form>
    </div>
  );
}

interface BackupsManagerProps {
  token: string;
  backups: BackupRecord[];
  onRefresh: () => Promise<void>;
}

export function BackupsManager({ token, backups, onRefresh }: BackupsManagerProps) {
  const [creating, setCreating] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  async function handleCreateBackup() {
    setFeedback(null);
    setCreating(true);
    try {
      const created = await createAdminBackup(token);
      setFeedback({
        type: 'success',
        text: `ব্যাকআপ ${created.filename} সংরক্ষিত হয়েছে (${(created.sizeBytes / 1024).toFixed(1)} KB)।`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'ব্যাকআপ তৈরি করা যায়নি।',
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleDownload(filename: string) {
    setFeedback(null);
    setDownloadingFile(filename);
    try {
      await downloadAdminBackup(token, filename);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'ব্যাকআপ ডাউনলোড করা যায়নি।',
      });
    } finally {
      setDownloadingFile(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">ব্যাকআপ ও এক্সপোর্ট</h2>
          <p className="mt-1 text-xs text-[#57534E]">
            সেবা, প্রশিক্ষণ কোর্স, সার্টিফিকেট এবং সাইট সেটিংসের নিরাপদ ব্যাকআপ স্ন্যাপশট তৈরি করুন।
          </p>
        </div>
        <button
          type="button"
          disabled={creating}
          onClick={() => void handleCreateBackup()}
          className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 whitespace-nowrap cursor-pointer"
        >
          {creating ? 'ব্যাকআপ তৈরি হচ্ছে...' : 'নতুন ব্যাকআপ তৈরি করুন'}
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

      <div className="bg-white border border-[#DDD9D0] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DDD9D0] bg-[#F1EFEA] text-xs font-semibold text-[#57534E]">
              <th className="py-3 px-4">ব্যাকআপ ফাইল</th>
              <th className="py-3 px-4">তৈরির সময়</th>
              <th className="py-3 px-4">তথ্য সংখ্যা</th>
              <th className="py-3 px-4 text-right">আকার</th>
              <th className="py-3 px-4 text-right">অ্যাকশন</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBE7DF] text-sm">
            {backups.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 px-4 text-center text-sm text-[#57534E]">
                  এখনো কোনো ব্যাকআপ তৈরি করা হয়নি। এক্সপোর্টযোগ্য ফাইল তৈরি করতে &ldquo;নতুন ব্যাকআপ তৈরি করুন&rdquo; বাটনে ক্লিক করুন।
                </td>
              </tr>
            ) : (
              backups.map((backup) => (
                <tr key={backup.filename} className="hover:bg-[#FAF9F6]">
                  <td className="py-3.5 px-4 font-mono text-xs text-[#1A1A19] whitespace-nowrap">
                    {backup.filename}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                    {new Date(backup.createdAt).toLocaleString('bn-BD')}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                    {backup.serviceCount} সেবা · {backup.topicCount} কোর্স ·{' '}
                    {backup.certificateCount} সার্টিফিকেট
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[#57534E] text-right whitespace-nowrap tabular-nums">
                    {(backup.sizeBytes / 1024).toFixed(1)} KB
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      disabled={downloadingFile === backup.filename}
                      onClick={() => void handleDownload(backup.filename)}
                      className="text-xs font-medium text-[#1B365D] hover:underline disabled:opacity-60 cursor-pointer"
                    >
                      {downloadingFile === backup.filename ? 'ডাউনলোড হচ্ছে...' : 'JSON ডাউনলোড'}
                    </button>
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
