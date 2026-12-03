/**
 * Admin Users & Roles Manager — add new admin roles, update email/password/role,
 * and remove inactive administrator accounts.
 */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ApiError,
  createAdminUser,
  deleteAdminUser,
  updateAdminUser,
} from '../../client/api.ts';
import type { AdminRole, AdminUserRecord } from '../../shared/types.ts';

interface AdminsManagerProps {
  token: string;
  admins: AdminUserRecord[];
  currentAdminEmail: string | null;
  onRefresh: () => Promise<void>;
  onSessionUpdated: (token: string, adminEmail: string) => void;
}

const ADMIN_ROLES: AdminRole[] = ['Super Admin', 'Admin', 'Editor', 'Moderator'];

const ROLE_LABELS: Record<AdminRole, string> = {
  'Super Admin': 'সুপার অ্যাডমিন',
  Admin: 'অ্যাডমিন',
  Editor: 'এডিটর',
  Moderator: 'মডারেটর',
};

export function AdminsManager({
  token,
  admins,
  currentAdminEmail,
  onRefresh,
  onSessionUpdated,
}: AdminsManagerProps) {
  const currentAdmin = useMemo(() => {
    if (!currentAdminEmail) return null;
    const normalized = currentAdminEmail.trim().toLowerCase();
    return admins.find((a) => a.email.toLowerCase() === normalized) || null;
  }, [admins, currentAdminEmail]);

  // Quick form for updating own email / password
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileConfirm, setProfileConfirm] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (currentAdmin) {
      setProfileEmail(currentAdmin.email);
    }
  }, [currentAdmin]);

  // Add / edit admin user form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    email: '',
    role: 'Admin' as AdminRole,
    password: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentAdmin) return;
    setProfileFeedback(null);

    if (profilePassword && profilePassword.length < 8) {
      setProfileFeedback({
        type: 'error',
        text: 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।',
      });
      return;
    }
    if (profilePassword && profilePassword !== profileConfirm) {
      setProfileFeedback({
        type: 'error',
        text: 'নতুন পাসওয়ার্ড দুটি মিলছে না।',
      });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateAdminUser(token, currentAdmin.id, {
        email: profileEmail.trim(),
        role: currentAdmin.role,
        ...(profilePassword ? { password: profilePassword } : {}),
      });
      if (res.refreshedSession) {
        onSessionUpdated(res.refreshedSession.token, res.refreshedSession.adminEmail);
      }
      setProfilePassword('');
      setProfileConfirm('');
      setProfileFeedback({
        type: 'success',
        text: 'আপনার ইমেইল ও পাসওয়ার্ড সফলভাবে হালনাগাদ হয়েছে।',
      });
      await onRefresh();
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'অ্যাকাউন্টের তথ্য হালনাগাদ করা যায়নি।',
      });
    } finally {
      setSavingProfile(false);
    }
  }

  function openCreate() {
    setEditingId(null);
    setForm({
      email: '',
      role: 'Admin',
      password: '',
      confirmPassword: '',
    });
    setFeedback(null);
    setShowForm(true);
  }

  function openEdit(admin: AdminUserRecord) {
    setEditingId(admin.id);
    setForm({
      email: admin.email,
      role: admin.role,
      password: '',
      confirmPassword: '',
    });
    setFeedback(null);
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (editingId === null && form.password.length < 8) {
      setFeedback({ type: 'error', text: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' });
      return;
    }
    if (form.password && form.password.length < 8) {
      setFeedback({ type: 'error', text: 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' });
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFeedback({ type: 'error', text: 'পাসওয়ার্ড দুটি মিলছে না।' });
      return;
    }

    setSaving(true);
    try {
      if (editingId === null) {
        await createAdminUser(token, {
          email: form.email.trim(),
          role: form.role,
          password: form.password,
        });
        setFeedback({ type: 'success', text: 'নতুন অ্যাডমিন অ্যাকাউন্ট তৈরি করা হয়েছে।' });
      } else {
        const res = await updateAdminUser(token, editingId, {
          email: form.email.trim(),
          role: form.role,
          ...(form.password ? { password: form.password } : {}),
        });
        if (res.refreshedSession) {
          onSessionUpdated(res.refreshedSession.token, res.refreshedSession.adminEmail);
        }
        setFeedback({ type: 'success', text: 'অ্যাডমিনের তথ্য হালনাগাদ করা হয়েছে।' });
      }
      setShowForm(false);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'অ্যাডমিন তথ্য সংরক্ষণ করা যায়নি।',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    setFeedback(null);
    try {
      await deleteAdminUser(token, id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'অ্যাডমিন অ্যাকাউন্ট মুছে ফেলা হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'অ্যাডমিন অ্যাকাউন্ট মুছে ফেলা যায়নি।',
      });
    }
  }

  return (
    <div className="space-y-8">
      {/* Own Account Email / Password Update */}
      {currentAdmin && (
        <section className="space-y-4">
          <div className="pb-4 border-b border-[#DDD9D0]">
            <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">
              আমার অ্যাকাউন্ট (ইমেইল ও পাসওয়ার্ড)
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              বর্তমান রোল: <span className="font-semibold text-[#1A1A19]">{ROLE_LABELS[currentAdmin.role] || currentAdmin.role}</span> · এখান থেকে আপনার লগইন ইমেইল বা পাসওয়ার্ড পরিবর্তন করতে পারবেন।
            </p>
          </div>

          {profileFeedback && (
            <div
              role={profileFeedback.type === 'error' ? 'alert' : 'status'}
              className={`px-4 py-3 text-sm border ${
                profileFeedback.type === 'error'
                  ? 'border-[#881337]/30 bg-[#FDF2F4] text-[#881337]'
                  : 'border-[#14532D]/30 bg-[#F2F9F4] text-[#14532D]'
              }`}
            >
              {profileFeedback.text}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="bg-white border border-[#DDD9D0] p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1A1A19]">লগইন ইমেইল</label>
                <input
                  type="email"
                  required
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A19]">
                  নতুন পাসওয়ার্ড (ঐচ্ছিক)
                </label>
                <input
                  type="password"
                  value={profilePassword}
                  onChange={(e) => setProfilePassword(e.target.value)}
                  placeholder="পরিবর্তন না করলে ফাঁকা রাখুন"
                  autoComplete="new-password"
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A19]">
                  নতুন পাসওয়ার্ড নিশ্চিত করুন
                </label>
                <input
                  type="password"
                  value={profileConfirm}
                  onChange={(e) => setProfileConfirm(e.target.value)}
                  placeholder="আবার পাসওয়ার্ড দিন"
                  autoComplete="new-password"
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
              >
                {savingProfile ? 'সংরক্ষণ হচ্ছে...' : 'ইমেইল / পাসওয়ার্ড হালনাগাদ করুন'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Admin Roles Directory & Creation */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">অ্যাডমিন ও রোল পরিচালনা</h2>
            <p className="mt-1 text-xs text-[#57534E]">
              নতুন অ্যাডমিন অ্যাকাউন্ট যোগ করুন এবং যেকোনো অ্যাডমিনের রোল, ইমেইল বা পাসওয়ার্ড পরিবর্তন করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap cursor-pointer"
          >
            নতুন অ্যাডমিন যোগ করুন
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
                {editingId === null ? 'নতুন অ্যাডমিন অ্যাকাউন্ট' : 'অ্যাডমিন তথ্য সম্পাদনা'}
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
                <label className="block text-xs font-semibold text-[#1A1A19]">ইমেইল</label>
                <input
                  type="email"
                  required
                  placeholder="newadmin@renesacomputer.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A19]">রোল (ভূমিকা)</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as AdminRole })}
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                >
                  {ADMIN_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]} ({role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A19]">
                  {editingId === null ? 'পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)' : 'নতুন পাসওয়ার্ড (ঐচ্ছিক)'}
                </label>
                <input
                  type="password"
                  required={editingId === null}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={editingId === null ? 'কমপক্ষে ৮ অক্ষর' : 'অপরিবর্তিত রাখতে ফাঁকা রাখুন'}
                  autoComplete="new-password"
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A19]">
                  পাসওয়ার্ড নিশ্চিত করুন
                </label>
                <input
                  type="password"
                  required={editingId === null || form.password.length > 0}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="আবার পাসওয়ার্ড দিন"
                  autoComplete="new-password"
                  className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? 'সংরক্ষণ হচ্ছে...'
                  : editingId === null
                    ? 'অ্যাডমিন তৈরি করুন'
                    : 'তথ্য আপডেট করুন'}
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
                <th className="py-3 px-4">ইমেইল</th>
                <th className="py-3 px-4">রোল</th>
                <th className="py-3 px-4">তৈরির তারিখ</th>
                <th className="py-3 px-4 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBE7DF] text-sm">
              {admins.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 px-4 text-center text-sm text-[#57534E]">
                    কোনো অ্যাডমিন অ্যাকাউন্ট পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                admins.map((admin) => {
                  const isSelf = currentAdmin?.id === admin.id;
                  return (
                    <tr key={admin.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3.5 px-4 font-medium text-[#1A1A19]">
                        <span>{admin.email}</span>
                        {isSelf && (
                          <span className="ml-2 text-xs font-normal text-[#14532D]">
                            (আপনি)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#1B365D] font-medium whitespace-nowrap">
                        {ROLE_LABELS[admin.role] || admin.role}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                        {admin.createdAt}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap text-xs space-x-3">
                        <button
                          type="button"
                          onClick={() => openEdit(admin)}
                          className="text-[#1B365D] font-medium hover:underline cursor-pointer"
                        >
                          সম্পাদনা
                        </button>
                        {!isSelf && admins.length > 1 && (
                          confirmDeleteId === admin.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleDelete(admin.id)}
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
                              onClick={() => setConfirmDeleteId(admin.id)}
                              className="text-[#881337] hover:underline cursor-pointer"
                            >
                              মুছুন
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
