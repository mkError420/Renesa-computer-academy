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
      setErrorMessage('যাচাই করার জন্য সার্টিফিকেট নম্বর লিখুন।');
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
        setErrorMessage('যাচাই সেবা এই মুহূর্তে চালু নেই। একটু পর আবার চেষ্টা করুন।');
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

  function translateStatusLabel(label: CertificateVerificationResponse['statusLabel']): string {
    switch (label) {
      case 'Valid Certificate':
        return 'বৈধ সার্টিফিকেট';
      case 'Expired Certificate':
        return 'মেয়াদোত্তীর্ণ সার্টিফিকেট';
      case 'Revoked Certificate':
        return 'বাতিলকৃত সার্টিফিকেট';
      case 'Record Not Found':
        return 'তথ্য পাওয়া যায়নি';
    }
  }

  function translateResultMessage(res: CertificateVerificationResponse): string {
    switch (res.statusLabel) {
      case 'Valid Certificate':
        return 'এই সার্টিফিকেটটি সম্পূর্ণ বৈধ এবং আমাদের অফিসিয়াল রেজিস্ট্রিতে সক্রিয় আছে।';
      case 'Expired Certificate':
        return 'এই সার্টিফিকেটটি যথাযথভাবে প্রদান করা হয়েছিল, তবে এর মেয়াদ শেষ হয়ে গেছে।';
      case 'Revoked Certificate':
        return 'কর্তৃপক্ষ এই সার্টিফিকেটটি বাতিল করেছে এবং এটি আর কার্যকর নেই।';
      case 'Record Not Found':
        return `"${res.checkedCode}" নম্বরের কোনো সার্টিফিকেট আমাদের অফিসিয়াল রেজিস্ট্রিতে পাওয়া যায়নি।`;
    }
  }

  function translateSampleLabel(label: string): string {
    if (label === 'Valid') return 'বৈধ';
    if (label === 'Expired') return 'মেয়াদোত্তীর্ণ';
    if (label === 'Revoked') return 'বাতিল';
    return label;
  }

  return (
    <div className="bg-white border border-[#DDD9D0] p-6 sm:p-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wider text-[#57534E]">
          অফিসিয়াল সনদ রেজিস্ট্রি
        </p>
        <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#1A1A19]">
          প্রশিক্ষণ সার্টিফিকেট যাচাই করুন
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed">
          রেনেশ কম্পিউটার থেকে পাওয়া সার্টিফিকেটের নির্দিষ্ট কোড নম্বর লিখুন এবং সনদটির সত্যতা,
          কোর্সের নাম ও বর্তমান অবস্থা যাচাই করুন।
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-2xl">
        <div className="flex-1">
          <label htmlFor={compact ? 'cert-code-quick' : 'cert-code-main'} className="sr-only">
            সার্টিফিকেট আইডি নম্বর
          </label>
          <input
            id={compact ? 'cert-code-quick' : 'cert-code-main'}
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            placeholder="যেমন: CERT-2026-001"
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
          {loading ? 'যাচাই হচ্ছে...' : 'সার্টিফিকেট যাচাই করুন'}
        </button>
      </form>

      {sampleCodes.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#57534E]">
          <span>নমুনা আইডি:</span>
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
                {sample.code} ({translateSampleLabel(sample.label)})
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
          <p className="font-semibold">যাচাই সম্পন্ন করা যায়নি</p>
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
              <p className="text-xs text-[#57534E]">যাচাইয়ের ফলাফল</p>
              <p className={`mt-1 font-serif text-2xl font-semibold ${statusToneClass(result.statusLabel)}`}>
                {translateStatusLabel(result.statusLabel)}
              </p>
            </div>
            <p className="font-mono text-xs text-[#57534E] tabular-nums">
              যাচাইয়ের সময়: {new Date(result.checkedAt).toLocaleString('bn-BD')}
            </p>
          </div>

          <p className="mt-4 text-sm text-[#1A1A19] leading-relaxed">
            {translateResultMessage(result)}
          </p>

          {result.certificate && (
            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 border-t border-[#EBE7DF] pt-6">
              <div>
                <dt className="text-xs text-[#57534E]">সার্টিফিকেট নম্বর</dt>
                <dd className="mt-1 font-mono text-sm font-medium text-[#1A1A19] tabular-nums">
                  {result.certificate.certificateCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">প্রশিক্ষণার্থীর নাম</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1A1A19]">
                  {result.certificate.recipientName}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#57534E]">প্রশিক্ষণ কোর্সের নাম</dt>
                <dd className="mt-1 font-serif text-base font-medium text-[#1A1A19]">
                  {result.certificate.programTitle}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">প্রদানের তারিখ</dt>
                <dd className="mt-1 font-mono text-sm text-[#1A1A19] tabular-nums">
                  {result.certificate.issueDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">মেয়াদ / শেষ তারিখ</dt>
                <dd className="mt-1 font-mono text-sm text-[#1A1A19] tabular-nums">
                  {result.certificate.expiryDate ? result.certificate.expiryDate : 'আজীবন মেয়াদ'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">প্রধান প্রশিক্ষক</dt>
                <dd className="mt-1 text-sm text-[#1A1A19]">
                  {result.certificate.instructorName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534E]">প্রদানকারী প্রতিষ্ঠান</dt>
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
