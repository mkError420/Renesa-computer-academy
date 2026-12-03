/**
 * Site Settings Editor & Automated Data Backup Snapshot Manager for Admin Dashboard.
 */
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ApiError,
  createAdminBackup,
  downloadAdminBackup,
  updateAdminSettings,
  uploadAdminImage,
} from '../../client/api.ts';
import type { BackupRecord, SiteSettings } from '../../shared/types.ts';

const DEFAULT_SERVICES_IMAGE = '/src/assets/images/classic_advisory_hall_1796272461351.jpg';
const DEFAULT_TRAINING_IMAGE = '/src/assets/images/classic_seminar_room_1796272463110.jpg';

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
    whatsappNumber: '',
    officeLocation: '',
    officeHours: '',
    issuingAuthority: '',
    logoImageUrl: '',
    logoWidth: 240,
    logoHeight: 48,
    servicesImageUrl: DEFAULT_SERVICES_IMAGE,
    trainingImageUrl: DEFAULT_TRAINING_IMAGE,
  });
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<'logo' | 'services' | 'training' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (settings) {
      setForm({
        practiceName: settings.practiceName,
        tagline: settings.tagline,
        heroHeading: settings.heroHeading,
        heroSummary: settings.heroSummary,
        contactEmail: settings.contactEmail,
        whatsappNumber: settings.whatsappNumber || '',
        officeLocation: settings.officeLocation,
        officeHours: settings.officeHours,
        issuingAuthority: settings.issuingAuthority,
        logoImageUrl: settings.logoImageUrl || '',
        logoWidth: settings.logoWidth || 240,
        logoHeight: settings.logoHeight || 48,
        servicesImageUrl: settings.servicesImageUrl || DEFAULT_SERVICES_IMAGE,
        trainingImageUrl: settings.trainingImageUrl || DEFAULT_TRAINING_IMAGE,
      });
    }
  }, [settings]);

  async function handleImageFileChange(
    target: 'logo' | 'services' | 'training',
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'ছবির আকার সর্বোচ্চ ৮ মেগাবাইট হতে পারবে।' });
      return;
    }

    setFeedback(null);
    setUploadingTarget(target);
    try {
      const uploaded = await uploadAdminImage(token, target, file);
      const nextForm = {
        ...form,
        ...(target === 'logo'
          ? { logoImageUrl: uploaded.url }
          : target === 'services'
            ? { servicesImageUrl: uploaded.url }
            : { trainingImageUrl: uploaded.url }),
      };
      setForm(nextForm);

      if (settings) {
        await updateAdminSettings(token, nextForm);
        await onRefresh();
        setFeedback({
          type: 'success',
          text: target === 'logo'
            ? 'সাইট লোগো আপলোড ও সংরক্ষণ হয়েছে।'
            : target === 'services'
              ? 'সেবাসমূহ পেজের নতুন ছবি আপলোড ও সংরক্ষণ হয়েছে।'
              : 'প্রশিক্ষণ পেজের নতুন ছবি আপলোড ও সংরক্ষণ হয়েছে।',
        });
      } else {
        setFeedback({
          type: 'success',
          text: 'ছবি আপলোড হয়েছে। পরিবর্তন সংরক্ষণ করতে "সেটিংস সংরক্ষণ করুন" বাটনে ক্লিক করুন।',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'ছবি আপলোড করা যায়নি।',
      });
    } finally {
      setUploadingTarget(null);
    }
  }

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
            <label className="block text-xs font-semibold text-[#1A1A19]">
              WhatsApp নম্বর (ফাঁকা রাখলে বাটন লুকানো থাকবে)
            </label>
            <input
              type="text"
              placeholder="+880 1792-785028"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="mt-1 w-full min-h-[40px] px-3 py-1.5 font-mono text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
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

          <div>
            <label className="block text-xs font-semibold text-[#1A1A19]">অফিস সময়সূচি</label>
            <input
              type="text"
              required
              value={form.officeHours}
              onChange={(e) => setForm({ ...form, officeHours: e.target.value })}
              className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          {/* Site Logo */}
          <div className="md:col-span-2 pt-3 border-t border-[#EBE7DF] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-[#1A1A19]">সাইট লোগো</label>
              <div className="flex items-center gap-2">
                <label className="min-h-[34px] inline-flex items-center px-3 py-1 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer">
                  {uploadingTarget === 'logo' ? 'আপলোড হচ্ছে...' : 'লোগো আপলোড করুন'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadingTarget !== null}
                    onChange={(e) => void handleImageFileChange('logo', e)}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  disabled={uploadingTarget !== null}
                  onClick={() => setForm({ ...form, logoImageUrl: '' })}
                  className="min-h-[34px] px-3 py-1 text-xs font-medium border border-[#C5BFB3] bg-white text-[#1A1A19] hover:border-[#1A1A19] disabled:opacity-60 cursor-pointer"
                >
                  লোগো সরান
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4 h-28 border border-[#DDD9D0] bg-[#ECE8DF] overflow-hidden flex items-center justify-center p-3">
                {form.logoImageUrl ? (
                  <img
                    src={form.logoImageUrl}
                    alt="সাইট লোগোর প্রিভিউ"
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-[#57534E]">লোগো সেট করা নেই</span>
                )}
              </div>
              <div className="sm:col-span-8 space-y-3">
                <input
                  type="text"
                  value={form.logoImageUrl}
                  onChange={(e) => setForm({ ...form, logoImageUrl: e.target.value })}
                  placeholder="https://example.com/logo.png অথবা /uploads/logo-....png"
                  className="w-full min-h-[40px] px-3 py-1.5 font-mono text-xs bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1A1A19]">
                      লোগোর প্রস্থ (Width px)
                    </label>
                    <input
                      type="number"
                      min={40}
                      max={400}
                      value={form.logoWidth}
                      onChange={(e) =>
                        setForm({ ...form, logoWidth: Math.max(40, Math.min(400, Number(e.target.value) || 240)) })
                      }
                      className="mt-1 w-full min-h-[38px] px-3 py-1 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1A1A19]">
                      লোগোর উচ্চতা (Height px)
                    </label>
                    <input
                      type="number"
                      min={20}
                      max={120}
                      value={form.logoHeight}
                      onChange={(e) =>
                        setForm({ ...form, logoHeight: Math.max(20, Math.min(120, Number(e.target.value) || 48)) })
                      }
                      className="mt-1 w-full min-h-[38px] px-3 py-1 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[#57534E]">
                  JPG/PNG/WebP/GIF আপলোড করুন (সর্বোচ্চ ৮ MB), অথবা ছবির URL দিন। সংরক্ষণের পর লোগো হেডার ও ফুটারে দেখাবে।
                </p>
              </div>
            </div>
          </div>

          {/* Services Page Image */}
          <div className="md:col-span-2 pt-3 border-t border-[#EBE7DF] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-[#1A1A19]">
                সেবাসমূহ পেজের ছবি (প্রচ্ছদ)
              </label>
              <div className="flex items-center gap-2">
                <label className="min-h-[34px] inline-flex items-center px-3 py-1 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer">
                  {uploadingTarget === 'services' ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড করুন'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadingTarget !== null}
                    onChange={(e) => void handleImageFileChange('services', e)}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, servicesImageUrl: DEFAULT_SERVICES_IMAGE })}
                  className="min-h-[34px] px-3 py-1 text-xs font-medium border border-[#C5BFB3] bg-white text-[#1A1A19] hover:border-[#1A1A19] cursor-pointer"
                >
                  ডিফল্ট ছবি
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4 h-28 border border-[#DDD9D0] bg-[#ECE8DF] overflow-hidden">
                <img
                  src={form.servicesImageUrl || DEFAULT_SERVICES_IMAGE}
                  alt="সেবাসমূহ পেজের প্রিভিউ"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-8">
                <input
                  type="text"
                  required
                  value={form.servicesImageUrl}
                  onChange={(e) => setForm({ ...form, servicesImageUrl: e.target.value })}
                  placeholder="/src/assets/images/..."
                  className="w-full min-h-[40px] px-3 py-1.5 font-mono text-xs bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-[#57534E]">
                  নতুন ছবি আপলোড করুন (JPG/PNG/WebP/GIF, সর্বোচ্চ ৮ MB) অথবা সরাসরি ছবির URL দিন।
                </p>
              </div>
            </div>
          </div>

          {/* Training Page Image */}
          <div className="md:col-span-2 pt-3 border-t border-[#EBE7DF] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-[#1A1A19]">
                প্রশিক্ষণ পেজের ছবি (ব্যানার)
              </label>
              <div className="flex items-center gap-2">
                <label className="min-h-[34px] inline-flex items-center px-3 py-1 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer">
                  {uploadingTarget === 'training' ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড করুন'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadingTarget !== null}
                    onChange={(e) => void handleImageFileChange('training', e)}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, trainingImageUrl: DEFAULT_TRAINING_IMAGE })}
                  className="min-h-[34px] px-3 py-1 text-xs font-medium border border-[#C5BFB3] bg-white text-[#1A1A19] hover:border-[#1A1A19] cursor-pointer"
                >
                  ডিফল্ট ছবি
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4 h-28 border border-[#DDD9D0] bg-[#ECE8DF] overflow-hidden">
                <img
                  src={form.trainingImageUrl || DEFAULT_TRAINING_IMAGE}
                  alt="প্রশিক্ষণ পেজের প্রিভিউ"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-8">
                <input
                  type="text"
                  required
                  value={form.trainingImageUrl}
                  onChange={(e) => setForm({ ...form, trainingImageUrl: e.target.value })}
                  placeholder="/src/assets/images/..."
                  className="w-full min-h-[40px] px-3 py-1.5 font-mono text-xs bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-[#57534E]">
                  নতুন ছবি আপলোড করুন (JPG/PNG/WebP/GIF, সর্বোচ্চ ৮ MB) অথবা সরাসরি ছবির URL দিন।
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving || uploadingTarget !== null}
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
