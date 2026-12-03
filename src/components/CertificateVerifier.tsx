/**
 * Public Certificate Verification Registry lookup component.
 * Displays an institutional accession-style verification record using pure
 * typography and semantic color + explicit text labels (zero icons).
 */
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, verifyCertificate } from '../client/api.ts';
import type { CertificateVerificationResponse } from '../shared/types.ts';

interface CertificateVerifierProps {
  initialCode?: string;
  sampleCodes?: Array<{ code: string; label: string }>;
  compact?: boolean;
  onQuickSubmit?: (code: string) => void;
}

export function CertificateVerifier({
  initialCode = '',
  sampleCodes = [],
  compact = false,
  onQuickSubmit,
}: CertificateVerifierProps) {
  const [inputCode, setInputCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<CertificateVerificationResponse | null>(null);

  useEffect(() => {
    if (initialCode) {
      setInputCode(initialCode);
      void runVerification(initialCode);
    }
  }, [initialCode]);

  async function runVerification(codeToCheck: string) {
    const trimmed = codeToCheck.trim();
    if (!trimmed) {
      setErrorMessage('Enter a certificate ID number to verify.');
      setResult(null);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await verifyCertificate(trimmed);
      setResult(response);
    } catch (err) {
      setResult(null);
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Verification service is temporarily unavailable. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (compact && onQuickSubmit && inputCode.trim()) {
      onQuickSubmit(inputCode.trim().toUpperCase());
      return;
    }
    void runVerification(inputCode);
  }

  function statusToneClass(label: CertificateVerificationResponse['statusLabel']): string {
    switch (label) {
      case 'Valid Certificate':
        return 'text-[#14532D]';
      case 'Expired Certificate':
        return 'text-[#92400E]';
      case 'Revoked Certificate':
      case 'Record Not Found':
        return 'text-[#881337]';
    }
  }

  return (
    <div className="bg-white border border-[#DDD9D0] p-6 sm:p-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wider text-[#57534E]">
          Official Credential Registry
        </p>
        <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#1A1A19]">
          Verify a Training Certificate
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed">
          Enter the unique identifier printed on a Renesa Computer completion certificate to confirm
          its authenticity, training track, and active standing.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-2xl">
        <div className="flex-1">
          <label htmlFor={compact ? 'cert-code-quick' : 'cert-code-main'} className="sr-only">
            Certificate ID Number
          </label>
          <input
            id={compact ? 'cert-code-quick' : 'cert-code-main'}
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            placeholder="e.g., CERT-2026-001"
            autoComplete="off"
            spellCheck={false}
            className="w-full min-h-[44px] px-4 py-2.5 font-mono text-sm uppercase bg-[#F8F7F4] border border-[#C5BFB3] text-[#1A1A19] placeholder:normal-case placeholder:font-sans placeholder:text-[#78716C] focus:bg-white focus:border-[#1B365D] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="min-h-[44px] px-6 py-2.5 text-sm font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
        >
          {loading ? 'Checking Registry...' : 'Verify Certificate'}
        </button>
      </form>

      {sampleCodes.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#57534E]">
          <span>Sample registry IDs:</span>
          {sampleCodes.map((sample, index) => (
            <span key={sample.code} className="inline-flex items-center gap-2">
              {index > 0 && <span aria-hidden="true">·</span>}
              <button
                type="button"
                onClick={() => {
                  setInputCode(sample.code);
                  if (compact && onQuickSubmit) {
                    onQuickSubmit(sample.code);
                  } else {
                    void runVerification(sample.code);
                  }
                }}
                className="font-mono text-[#1B365D] hover:underline cursor-pointer"
              >
                {sample.code} ({sample.label})
              </button>
            </span>
          ))}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-6 border border-[#881337]/30 bg-[#FDF2F4] px-5 py-4 text-sm text-[#881337]"
        >
          <p className="font-semibold">Unable to complete verification</p>
          <p className="mt-1">{errorMessage}</p>
        </div>
      )}

      {!compact && result && (
        <div
          aria-live="polite"
          className="mt-8 pt-8 border-t border-[#DDD9D0]"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-5 border-b border-[#EBE7DF]">
            <div>
              <p className="text-xs text-[#57534E]">Verification Status</p>
              <p className={`mt-1 font-serif text-2xl font-semibold ${statusToneClass(result.statusLabel)}`}>
                {result.statusLabel}
              </p>
            </div>
            <p className="font-mono text-xs text-[#57534E] tabular-nums">
              Checked {new Date(result.checkedAt).toLocaleString()}
            </p>
          </div>

          <p className="mt-4 text-sm text-[#1A1A19] leading-relaxed">{result.message}</p>

          {result.certificate && (
            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 border-t border-[#EBE7DF] pt-6">
              <div>
                <dt className="text-xs text-[#57534E]">Certificate Identifier</dt>
                <dd className="mt-1 font-mono text-sm font-medium text-[#1A1A19] tabular-nums">
                  {result.certificate.certificateCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">Recipient Name</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1A1A19]">
                  {result.certificate.recipientName}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#57534E]">Training Program</dt>
                <dd className="mt-1 font-serif text-base font-medium text-[#1A1A19]">
                  {result.certificate.programTitle}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">Date of Issuance</dt>
                <dd className="mt-1 font-mono text-sm text-[#1A1A19] tabular-nums">
                  {result.certificate.issueDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">Validity / Expiration</dt>
                <dd className="mt-1 font-mono text-sm text-[#1A1A19] tabular-nums">
                  {result.certificate.expiryDate ? result.certificate.expiryDate : 'No Expiration'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">Lead Instructor</dt>
                <dd className="mt-1 text-sm text-[#1A1A19]">
                  {result.certificate.instructorName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">Issuing Authority</dt>
                <dd className="mt-1 text-sm text-[#1A1A19]">
                  {result.certificate.issuingAuthority}
                </dd>
              </div>
            </dl>
          )}
        </div>
      )}
    </div>
  );
}
