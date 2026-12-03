import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ApiError,
  createAdminAboutTeamMember,
  deleteAdminAboutTeamMember,
  updateAdminAboutPage,
  updateAdminAboutTeamMember,
  uploadAdminImage,
} from '../../client/api.ts';
import type { AboutTeamMember, AboutTeamMemberInput, SiteSettings } from '../../shared/types.ts';

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const DEFAULT_PAGE_FORM = {
  aboutHeading: 'আমাদের কথা',
  aboutContent: '',
  aboutImageUrl: '',
};
const DEFAULT_MEMBER_FORM: AboutTeamMemberInput = {
  name: '',
  role: 'Founder',
  bio: '',
  imageUrl: '',
  sortOrder: 0,
  isPublished: true,
};

interface AboutManagerProps {
  token: string;
  settings: SiteSettings | null;
  teamMembers: AboutTeamMember[];
  onRefresh: () => Promise<void>;
}

export function AboutManager({ token, settings, teamMembers, onRefresh }: AboutManagerProps) {
  const [pageForm, setPageForm] = useState(DEFAULT_PAGE_FORM);
  const [memberForm, setMemberForm] = useState<AboutTeamMemberInput>(DEFAULT_MEMBER_FORM);
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [savingPage, setSavingPage] = useState(false);
  const [savingMember, setSavingMember] = useState(false);
  const [uploadingPageImage, setUploadingPageImage] = useState(false);
  const [uploadingMemberImage, setUploadingMemberImage] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (settings) {
      setPageForm({
        aboutHeading: settings.aboutHeading,
        aboutContent: settings.aboutContent,
        aboutImageUrl: settings.aboutImageUrl,
      });
    }
  }, [settings]);

  function openCreateMember() {
    setEditingMemberId(null);
    setMemberForm({ ...DEFAULT_MEMBER_FORM, sortOrder: teamMembers.length + 1 });
    setShowMemberForm(true);
    setFeedback(null);
  }

  function openEditMember(member: AboutTeamMember) {
    setEditingMemberId(member.id);
    setMemberForm({
      name: member.name,
      role: member.role,
      bio: member.bio,
      imageUrl: member.imageUrl,
      sortOrder: member.sortOrder,
      isPublished: member.isPublished,
    });
    setShowMemberForm(true);
    setFeedback(null);
  }

  async function uploadImage(
    event: ChangeEvent<HTMLInputElement>,
    onSuccess: (url: string) => void,
    setUploading: (value: boolean) => void,
    successText: string
  ) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > MAX_IMAGE_SIZE) {
      setFeedback({ type: 'error', text: 'ছবির আকার সর্বোচ্চ ৮ মেগাবাইট হতে পারবে।' });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const { url } = await uploadAdminImage(token, 'about', file);
      onSuccess(url);
      setFeedback({ type: 'success', text: successText });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'ছবি আপলোড করা যায়নি।',
      });
    } finally {
      setUploading(false);
    }
  }

  async function handlePageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingPage(true);
    setFeedback(null);
    try {
      await updateAdminAboutPage(token, {
        aboutHeading: pageForm.aboutHeading.trim(),
        aboutContent: pageForm.aboutContent.trim(),
        aboutImageUrl: pageForm.aboutImageUrl.trim(),
      });
      await onRefresh();
      setFeedback({ type: 'success', text: 'আমাদের কথা পেজের পরিচিতি প্রকাশ করা হয়েছে।' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'পেজের পরিচিতি সংরক্ষণ করা যায়নি।',
      });
    } finally {
      setSavingPage(false);
    }
  }

  async function handleMemberSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingMember(true);
    setFeedback(null);
    try {
      const payload = {
        ...memberForm,
        name: memberForm.name.trim(),
        role: memberForm.role.trim(),
        bio: memberForm.bio.trim(),
        imageUrl: memberForm.imageUrl.trim(),
        sortOrder: Number(memberForm.sortOrder),
      };
      if (editingMemberId === null) {
        await createAdminAboutTeamMember(token, payload);
        setFeedback({ type: 'success', text: 'নতুন টিম সদস্য যোগ করা হয়েছে।' });
      } else {
        await updateAdminAboutTeamMember(token, editingMemberId, payload);
        setFeedback({ type: 'success', text: 'টিম সদস্যের তথ্য হালনাগাদ হয়েছে।' });
      }
      setShowMemberForm(false);
      setEditingMemberId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'টিম সদস্যের তথ্য সংরক্ষণ করা যায়নি।',
      });
    } finally {
      setSavingMember(false);
    }
  }

  async function handleMemberDelete(member: AboutTeamMember) {
    if (!window.confirm(`"${member.name}"-কে টিম তালিকা থেকে মুছে ফেলবেন?`)) return;
    setFeedback(null);
    try {
      await deleteAdminAboutTeamMember(token, member.id);
      setFeedback({ type: 'success', text: 'টিম সদস্য মুছে ফেলা হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'টিম সদস্য মুছে ফেলা যায়নি।',
      });
    }
  }

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#DDD9D0]">
        <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">আমাদের কথা পেজ</h2>
        <p className="mt-1 text-xs text-[#57534E]">
          পেজের পরিচিতি, প্রচ্ছদ ছবি এবং প্রতিষ্ঠাতা/কর্মীসহ টিম সদস্য পরিচালনা করুন।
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

      <form onSubmit={handlePageSubmit} className="bg-white border border-[#DDD9D0] p-6 space-y-4">
        <h3 className="font-serif text-lg font-medium text-[#1A1A19]">পেজ পরিচিতি</h3>
        <div>
          <label className="block text-xs font-semibold text-[#1A1A19]">শিরোনাম</label>
          <input
            type="text"
            required
            maxLength={180}
            value={pageForm.aboutHeading}
            onChange={(event) => setPageForm({ ...pageForm, aboutHeading: event.target.value })}
            className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1A1A19]">বিস্তারিত লেখা</label>
          <textarea
            required
            rows={8}
            maxLength={10_000}
            value={pageForm.aboutContent}
            onChange={(event) => setPageForm({ ...pageForm, aboutContent: event.target.value })}
            className="mt-1 w-full px-3 py-2 text-sm leading-7 bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-[#57534E]">নতুন অনুচ্ছেদ দিতে একটি ফাঁকা লাইন রাখুন।</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-4 h-40 border border-[#DDD9D0] bg-[#ECE8DF] overflow-hidden">
            {pageForm.aboutImageUrl ? (
              <img src={pageForm.aboutImageUrl} alt="আমাদের কথা পেজের প্রচ্ছদ" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-[#57534E]">প্রচ্ছদ ছবি নেই</div>
            )}
          </div>
          <div className="sm:col-span-8 space-y-2">
            <label className="min-h-[36px] inline-flex items-center px-3 py-1 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer">
              {uploadingPageImage ? 'আপলোড হচ্ছে...' : 'প্রচ্ছদ ছবি আপলোড'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={uploadingPageImage}
                onChange={(event) =>
                  void uploadImage(
                    event,
                    (url) => setPageForm((previous) => ({ ...previous, aboutImageUrl: url })),
                    setUploadingPageImage,
                    'প্রচ্ছদ ছবি আপলোড হয়েছে। পরিচিতি প্রকাশ করতে সংরক্ষণ করুন।'
                  )
                }
                className="sr-only"
              />
            </label>
            <input
              type="text"
              maxLength={500}
              value={pageForm.aboutImageUrl}
              onChange={(event) => setPageForm({ ...pageForm, aboutImageUrl: event.target.value })}
              placeholder="ছবির URL (ঐচ্ছিক)"
              className="w-full min-h-[40px] px-3 py-1.5 font-mono text-xs bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setPageForm({ ...pageForm, aboutImageUrl: '' })}
              className="text-xs text-[#57534E] hover:text-[#1A1A19] hover:underline cursor-pointer"
            >
              ছবি সরান
            </button>
            <p className="text-[11px] text-[#57534E]">JPG, PNG, WebP বা GIF; সর্বোচ্চ ৮ MB।</p>
          </div>
        </div>
        <button
          type="submit"
          disabled={savingPage}
          className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
        >
          {savingPage ? 'সংরক্ষণ হচ্ছে...' : 'পরিচিতি প্রকাশ করুন'}
        </button>
      </form>

      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#1A1A19]">প্রতিষ্ঠাতা ও টিম সদস্য</h3>
            <p className="mt-1 text-xs text-[#57534E]">
              নাম, পদ, পরিচিতি, ছবি, প্রদর্শনের ক্রম এবং প্রকাশের অবস্থা নির্ধারণ করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateMember}
            className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap cursor-pointer"
          >
            নতুন সদস্য যোগ করুন
          </button>
        </div>

        {showMemberForm && (
          <form onSubmit={handleMemberSubmit} className="bg-white border border-[#DDD9D0] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EBE7DF] pb-3">
              <h4 className="font-serif text-lg font-medium text-[#1A1A19]">
                {editingMemberId === null ? 'নতুন টিম সদস্য' : 'টিম সদস্য সম্পাদনা'}
              </h4>
              <button
                type="button"
                onClick={() => setShowMemberForm(false)}
                className="text-xs font-medium text-[#57534E] hover:text-[#1A1A19] cursor-pointer"
              >
                বাতিল
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1A1A19]">নাম</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={memberForm.name}
                  onChange={(event) => setMemberForm({ ...memberForm, name: event.target.value })}
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1A1A19]">পদ / পরিচয়</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder="Founder, কর্মী, পরিচালক..."
                  value={memberForm.role}
                  onChange={(event) => setMemberForm({ ...memberForm, role: event.target.value })}
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#1A1A19]">সংক্ষিপ্ত পরিচিতি (ঐচ্ছিক)</label>
                <textarea
                  rows={3}
                  maxLength={1200}
                  value={memberForm.bio}
                  onChange={(event) => setMemberForm({ ...memberForm, bio: event.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm leading-6 bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-4 h-36 border border-[#DDD9D0] bg-[#ECE8DF] overflow-hidden">
                  {memberForm.imageUrl ? (
                    <img src={memberForm.imageUrl} alt={`${memberForm.name || 'টিম সদস্য'}-এর ছবি`} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-[#57534E]">সদস্যের ছবি নেই</div>
                  )}
                </div>
                <div className="sm:col-span-8 space-y-2">
                  <label className="min-h-[36px] inline-flex items-center px-3 py-1 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer">
                    {uploadingMemberImage ? 'আপলোড হচ্ছে...' : 'সদস্যের ছবি আপলোড'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploadingMemberImage}
                      onChange={(event) =>
                        void uploadImage(
                          event,
                          (url) => setMemberForm((previous) => ({ ...previous, imageUrl: url })),
                          setUploadingMemberImage,
                          'সদস্যের ছবি আপলোড হয়েছে। সংরক্ষণ করতে ফর্মটি সাবমিট করুন।'
                        )
                      }
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={memberForm.imageUrl}
                    onChange={(event) => setMemberForm({ ...memberForm, imageUrl: event.target.value })}
                    placeholder="ছবির URL (ঐচ্ছিক)"
                    className="w-full min-h-[40px] px-3 py-1.5 font-mono text-xs bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setMemberForm({ ...memberForm, imageUrl: '' })}
                    className="text-xs text-[#57534E] hover:text-[#1A1A19] hover:underline cursor-pointer"
                  >
                    ছবি সরান
                  </button>
                  <p className="text-[11px] text-[#57534E]">সর্বোচ্চ ৮ MB।</p>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1A1A19]">প্রদর্শনের ক্রম</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  required
                  value={memberForm.sortOrder}
                  onChange={(event) =>
                    setMemberForm({ ...memberForm, sortOrder: Number(event.target.value) })
                  }
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-[#1A1A19]">
                <input
                  type="checkbox"
                  checked={memberForm.isPublished}
                  onChange={(event) =>
                    setMemberForm({ ...memberForm, isPublished: event.target.checked })
                  }
                  className="accent-[#1B365D]"
                />
                ওয়েবসাইটে প্রকাশিত
              </label>
            </div>
            <button
              type="submit"
              disabled={savingMember || uploadingMemberImage}
              className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
            >
              {savingMember ? 'সংরক্ষণ হচ্ছে...' : editingMemberId === null ? 'সদস্য যোগ করুন' : 'পরিবর্তন সংরক্ষণ'}
            </button>
          </form>
        )}

        {teamMembers.length === 0 ? (
          <div className="bg-white border border-[#DDD9D0] p-8 text-center text-sm text-[#57534E]">
            এখনো কোনো প্রতিষ্ঠাতা বা টিম সদস্য যোগ করা হয়নি।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teamMembers.map((member) => (
              <article key={member.id} className="bg-white border border-[#DDD9D0] p-4 flex gap-4">
                <div className="w-20 h-20 shrink-0 border border-[#DDD9D0] bg-[#ECE8DF] overflow-hidden">
                  {member.imageUrl ? (
                    <img src={member.imageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-serif text-2xl text-[#57534E]">
                      {member.name.trim().slice(0, 1)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-medium text-sm text-[#1A1A19] truncate">{member.name}</h4>
                      <p className="mt-0.5 text-xs text-[#57534E]">{member.role}</p>
                    </div>
                    <span className={`text-[10px] whitespace-nowrap ${member.isPublished ? 'text-[#14532D]' : 'text-[#92400E]'}`}>
                      {member.isPublished ? 'প্রকাশিত' : 'লুকানো'}
                    </span>
                  </div>
                  {member.bio && <p className="mt-2 text-xs text-[#57534E] line-clamp-2">{member.bio}</p>}
                  <div className="mt-3 flex items-center gap-3 text-xs">
                    <span className="text-[#57534E]">ক্রম {member.sortOrder}</span>
                    <button
                      type="button"
                      onClick={() => openEditMember(member)}
                      className="text-[#1B365D] hover:underline cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleMemberDelete(member)}
                      className="text-[#881337] hover:underline cursor-pointer"
                    >
                      মুছুন
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
