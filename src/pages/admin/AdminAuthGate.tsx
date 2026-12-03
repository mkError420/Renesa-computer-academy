/**
 * Administrator authentication gate supporting standard administrator sign-in
 * (verified against SQL password hash or server env passcode).
 */
import { useState, type FormEvent } from 'react';
import { ApiError, loginAdmin } from '../../client/api.ts';
import type { AdminAuthStatus } from '../../shared/types.ts';

interface AdminAuthGateProps {
  authStatus: AdminAuthStatus;
  onAuthenticated: (token: string, adminEmail: string) => void;
}

export function AdminAuthGate({ authStatus, onAuthenticated }: AdminAuthGateProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEnvPasscode = authStatus.mode === 'env_passcode';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    setSubmitting(true);
    try {
      const res = await loginAdmin({
        email: email.trim() || undefined,
        password,
      });
      onAuthenticated(res.token, res.adminEmail);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('লগইন সেবার সাথে সংযোগ করা যাচ্ছে না।');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-lg mx-auto px-5 sm:px-8 py-16 sm:py-24">
      <div className="bg-white border border-[#DDD9D0] p-7 sm:p-10">
        <p className="text-xs font-medium tracking-wider text-[#57534E]">
          সংরক্ষিত অ্যাডমিন প্যানেল
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[#1A1A19]">
          অ্যাডমিন লগইন
        </h1>
        <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
          {isEnvPasscode
            ? 'সেবা, প্রশিক্ষণ কোর্স, সার্টিফিকেট ও ব্যাকআপ পরিচালনা করতে সার্ভারের অ্যাডমিন পাসকোড দিন।'
            : 'সেবা, প্রশিক্ষণ কোর্স, সার্টিফিকেট ও ব্যাকআপ পরিচালনা করতে আপনার অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।'}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 border border-[#881337]/30 bg-[#FDF2F4] px-4 py-3 text-sm text-[#881337]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {!isEnvPasscode && (
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-[#1A1A19]">
                অ্যাডমিন ইমেইল
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@renesacomputer.com"
                autoComplete="email"
                className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] text-[#1A1A19] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold text-[#1A1A19]">
              {isEnvPasscode ? 'অ্যাডমিন পাসকোড' : 'পাসওয়ার্ড'}
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="পাসওয়ার্ড লিখুন"
              autoComplete="current-password"
              className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] text-[#1A1A19] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] px-5 py-2.5 text-sm font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'লগইন হচ্ছে...' : 'ড্যাশবোর্ডে প্রবেশ করুন'}
          </button>
        </form>
      </div>
    </main>
  );
}
