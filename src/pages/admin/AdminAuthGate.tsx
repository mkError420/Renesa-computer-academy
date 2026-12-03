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
        setError('Unable to reach authentication service.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-lg mx-auto px-5 sm:px-8 py-16 sm:py-24">
      <div className="bg-white border border-[#DDD9D0] p-7 sm:p-10">
        <p className="text-xs font-medium tracking-wider text-[#57534E]">
          Restricted Workspace
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[#1A1A19]">
          Administrator Sign In
        </h1>
        <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
          {isEnvPasscode
            ? 'Enter the server-configured administrator passcode to manage services, training topics, certificates, and backups.'
            : 'Sign in with your administrator email and password to maintain services, training topics, certificates, and backups.'}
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
                Administrator Email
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
              {isEnvPasscode ? 'Administrator Passcode' : 'Password'}
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] text-[#1A1A19] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] px-5 py-2.5 text-sm font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </main>
  );
}
