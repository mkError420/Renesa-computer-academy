/**
 * Administrator authentication gate supporting:
 * 1) One-time initial administrator setup (claims and hashes password via scrypt in SQL)
 * 2) Standard administrator sign-in (verified against SQL hash or server env passcode)
 */
import { useState, type FormEvent } from 'react';
import { ApiError, loginAdmin, setupInitialAdmin } from '../../client/api.ts';
import type { AdminAuthStatus } from '../../shared/types.ts';

interface AdminAuthGateProps {
  authStatus: AdminAuthStatus;
  onAuthenticated: (token: string, adminEmail: string) => void;
}

export function AdminAuthGate({ authStatus, onAuthenticated }: AdminAuthGateProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSetup = authStatus.mode === 'setup_required';
  const isEnvPasscode = authStatus.mode === 'env_passcode';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (isSetup) {
      if (password.length < 8) {
        setError('Administrator password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isSetup) {
        const res = await setupInitialAdmin({ email: email.trim(), password });
        onAuthenticated(res.token, res.adminEmail);
      } else {
        const res = await loginAdmin({
          email: email.trim() || undefined,
          password,
        });
        onAuthenticated(res.token, res.adminEmail);
      }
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
          {isSetup ? 'Initial Setup' : 'Restricted Workspace'}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[#1A1A19]">
          {isSetup ? 'Claim Administrator Access' : 'Administrator Sign In'}
        </h1>
        <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
          {isSetup
            ? 'No administrator password has been claimed yet. Create the primary administrator account below; credentials are hashed on the server and initial setup locks permanently once completed.'
            : isEnvPasscode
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
                placeholder="admin@renesacomputer.example"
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
              placeholder={isSetup ? 'Minimum 8 characters' : 'Enter password'}
              autoComplete={isSetup ? 'new-password' : 'current-password'}
              className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] text-[#1A1A19] focus:bg-white focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          {isSetup && (
            <div>
              <label
                htmlFor="admin-confirm-password"
                className="block text-xs font-semibold text-[#1A1A19]"
              >
                Confirm Password
              </label>
              <input
                id="admin-confirm-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                autoComplete="new-password"
                className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] text-[#1A1A19] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] px-5 py-2.5 text-sm font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? isSetup
                ? 'Creating Administrator Account...'
                : 'Signing In...'
              : isSetup
                ? 'Create Administrator Account'
                : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </main>
  );
}
