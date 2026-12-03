/**
 * Admin Certificates Registry Manager — issue, edit, search, revoke/reinstate,
 * and delete verifiable training certificates.
 */
import { useMemo, useState, type FormEvent } from 'react';
import {
  ApiError,
  createAdminCertificate,
  deleteAdminCertificate,
  updateAdminCertificate,
} from '../../client/api.ts';
import type { CertificateRecord, CertificateStatus, TrainingTopic } from '../../shared/types.ts';

interface CertificatesManagerProps {
  token: string;
  certificates: CertificateRecord[];
  topics: TrainingTopic[];
  defaultAuthority: string;
  onRefresh: () => Promise<void>;
}

export function CertificatesManager({
  token,
  certificates,
  topics,
  defaultAuthority,
  onRefresh,
}: CertificatesManagerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CertificateStatus>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    certificateCode: '',
    recipientName: '',
    recipientEmail: '',
    topicId: '' as string,
    programTitle: '',
    issueDate: today,
    expiryDate: '',
    status: 'valid' as CertificateStatus,
    instructorName: 'মোঃ রাকিবুল ইসলাম',
    issuingAuthority: defaultAuthority || 'রেনেশ কম্পিউটার',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates.filter((cert) => {
      if (statusFilter !== 'all' && cert.status !== statusFilter) return false;
      if (q) {
        const hay = `${cert.certificateCode} ${cert.recipientName} ${cert.recipientEmail} ${cert.programTitle}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [certificates, search, statusFilter]);

  function openCreate() {
    const year = new Date().getFullYear();
    const nextNumber = String(certificates.length + 1).padStart(3, '0');
    const firstTopic = topics[0];
    setEditingId(null);
    setForm({
      certificateCode: `CERT-${year}-${nextNumber}`,
      recipientName: '',
      recipientEmail: '',
      topicId: firstTopic ? String(firstTopic.id) : '',
      programTitle: firstTopic ? firstTopic.title : '',
      issueDate: today,
      expiryDate: '',
      status: 'valid',
      instructorName: 'মোঃ রাকিবুল ইসলাম',
      issuingAuthority: defaultAuthority || 'রেনেশ কম্পিউটার',
      notes: '',
    });
    setFeedback(null);
    setShowForm(true);
  }

  function openEdit(cert: CertificateRecord) {
    setEditingId(cert.id);
    setForm({
      certificateCode: cert.certificateCode,
      recipientName: cert.recipientName,
      recipientEmail: cert.recipientEmail,
      topicId: cert.topicId ? String(cert.topicId) : '',
      programTitle: cert.programTitle,
      issueDate: cert.issueDate,
      expiryDate: cert.expiryDate || '',
      status: cert.status,
      instructorName: cert.instructorName,
      issuingAuthority: cert.issuingAuthority,
      notes: cert.notes || '',
    });
    setFeedback(null);
    setShowForm(true);
  }

  function handleTopicChange(topicIdStr: string) {
    const matched = topics.find((t) => String(t.id) === topicIdStr);
    setForm((prev) => ({
      ...prev,
      topicId: topicIdStr,
      programTitle: matched ? matched.title : prev.programTitle,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const payload = {
        certificateCode: form.certificateCode.trim().toUpperCase(),
        recipientName: form.recipientName.trim(),
        recipientEmail: form.recipientEmail.trim(),
        topicId: form.topicId ? Number(form.topicId) : null,
        programTitle: form.programTitle.trim(),
        issueDate: form.issueDate,
        expiryDate: form.expiryDate.trim() || null,
        status: form.status,
        instructorName: form.instructorName.trim(),
        issuingAuthority: form.issuingAuthority.trim(),
        notes: form.notes.trim(),
      };

      if (editingId === null) {
        await createAdminCertificate(token, payload);
        setFeedback({ type: 'success', text: `সার্টিফিকেট ${payload.certificateCode} ইস্যু করা হয়েছে।` });
      } else {
        await updateAdminCertificate(token, editingId, payload);
        setFeedback({ type: 'success', text: `সার্টিফিকেট ${payload.certificateCode} হালনাগাদ করা হয়েছে।` });
      }

      setShowForm(false);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'সার্টিফিকেট সংরক্ষণ করা যায়নি।',
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(cert: CertificateRecord) {
    setFeedback(null);
    const nextStatus: CertificateStatus = cert.status === 'revoked' ? 'valid' : 'revoked';
    try {
      await updateAdminCertificate(token, cert.id, {
        certificateCode: cert.certificateCode,
        recipientName: cert.recipientName,
        recipientEmail: cert.recipientEmail,
        topicId: cert.topicId,
        programTitle: cert.programTitle,
        issueDate: cert.issueDate,
        expiryDate: cert.expiryDate,
        status: nextStatus,
        instructorName: cert.instructorName,
        issuingAuthority: cert.issuingAuthority,
        notes: cert.notes,
      });
      setFeedback({
        type: 'success',
        text: `সার্টিফিকেট ${cert.certificateCode}-এর অবস্থা "${nextStatus === 'valid' ? 'বৈধ' : 'বাতিল'}" করা হয়েছে।`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'সার্টিফিকেটের অবস্থা পরিবর্তন করা যায়নি।',
      });
    }
  }

  async function handleDelete(id: number) {
    setFeedback(null);
    try {
      await deleteAdminCertificate(token, id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'সার্টিফিকেট রেজিস্ট্রি থেকে মুছে ফেলা হয়েছে।' });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'সার্টিফিকেট মুছে ফেলা যায়নি।',
      });
    }
  }

  function statusClass(status: CertificateStatus): string {
    if (status === 'valid') return 'text-[#14532D]';
    if (status === 'expired') return 'text-[#92400E]';
    return 'text-[#881337]';
  }

  function statusLabel(status: CertificateStatus): string {
    if (status === 'valid') return 'বৈধ';
    if (status === 'expired') return 'মেয়াদোত্তীর্ণ';
    return 'বাতিল';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DDD9D0]">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1A1A19]">সার্টিফিকেট রেজিস্ট্রি</h2>
          <p className="mt-1 text-xs text-[#57534E]">
            নতুন সার্টিফিকেট ইস্যু করুন, মেয়াদ হালনাগাদ করুন অথবা সক্রিয় সার্টিফিকেট বাতিল করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap cursor-pointer"
        >
          নতুন সার্টিফিকেট ইস্যু করুন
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
              {editingId === null ? 'নতুন সার্টিফিকেট ইস্যু করুন' : 'সার্টিফিকেটের তথ্য সম্পাদনা'}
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
              <label className="block text-xs font-semibold text-[#1A1A19]">
                সার্টিফিকেট আইডি নম্বর
              </label>
              <input
                type="text"
                required
                placeholder="CERT-2026-004"
                value={form.certificateCode}
                onChange={(e) => setForm({ ...form, certificateCode: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 font-mono text-sm uppercase bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">অবস্থা</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as CertificateStatus })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              >
                <option value="valid">বৈধ</option>
                <option value="expired">মেয়াদোত্তীর্ণ</option>
                <option value="revoked">বাতিল</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">প্রশিক্ষণার্থীর নাম</label>
              <input
                type="text"
                required
                value={form.recipientName}
                onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">
                প্রশিক্ষণার্থীর ইমেইল (গোপন রেকর্ড)
              </label>
              <input
                type="email"
                required
                value={form.recipientEmail}
                onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">
                সংশ্লিষ্ট প্রশিক্ষণ কোর্স (ঐচ্ছিক)
              </label>
              <select
                value={form.topicId}
                onChange={(e) => handleTopicChange(e.target.value)}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              >
                <option value="">কাস্টম / আলাদা প্রোগ্রাম</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.courseCode} — {topic.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">প্রোগ্রামের নাম</label>
              <input
                type="text"
                required
                value={form.programTitle}
                onChange={(e) => setForm({ ...form, programTitle: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">ইস্যুর তারিখ</label>
              <input
                type="date"
                required
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 font-mono text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">
                মেয়াদ শেষের তারিখ (আজীবন মেয়াদের জন্য ফাঁকা রাখুন)
              </label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 font-mono text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">প্রধান প্রশিক্ষক</label>
              <input
                type="text"
                required
                value={form.instructorName}
                onChange={(e) => setForm({ ...form, instructorName: e.target.value })}
                className="mt-1 w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A1A19]">
                প্রদানকারী কর্তৃপক্ষ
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
              <label className="block text-xs font-semibold text-[#1A1A19]">
                অভ্যন্তরীণ নোট (গোপন)
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F8F7F4] border border-[#C5BFB3] focus:bg-white focus:border-[#1B365D] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : editingId === null ? 'সার্টিফিকেট ইস্যু করুন' : 'সার্টিফিকেট আপডেট করুন'}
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

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'valid', 'expired', 'revoked'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`min-h-[36px] px-3 py-1 text-xs font-medium border cursor-pointer ${
                statusFilter === status
                  ? 'bg-[#1B365D] text-white border-[#1B365D]'
                  : 'bg-white text-[#1A1A19] border-[#DDD9D0] hover:border-[#1A1A19]'
              }`}
            >
              {status === 'all' ? 'সবগুলো' : statusLabel(status)}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="আইডি, নাম বা কোর্স দিয়ে খুঁজুন"
          className="min-h-[36px] sm:w-72 px-3 py-1 text-sm bg-white border border-[#C5BFB3] focus:border-[#1B365D] focus:outline-none"
        />
      </div>

      <div className="bg-white border border-[#DDD9D0] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DDD9D0] bg-[#F1EFEA] text-xs font-semibold text-[#57534E]">
              <th className="py-3 px-4">সার্টিফিকেট আইডি</th>
              <th className="py-3 px-4">প্রশিক্ষণার্থী ও কোর্স</th>
              <th className="py-3 px-4">ইস্যু / মেয়াদ</th>
              <th className="py-3 px-4">অবস্থা</th>
              <th className="py-3 px-4 text-right">অ্যাকশন</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBE7DF] text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 px-4 text-center text-sm text-[#57534E]">
                  এই ফিল্টার অনুযায়ী কোনো সার্টিফিকেট পাওয়া যায়নি।
                </td>
              </tr>
            ) : (
              filtered.map((cert) => (
                <tr key={cert.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3.5 px-4 font-mono text-xs font-medium text-[#1B365D] whitespace-nowrap tabular-nums">
                    {cert.certificateCode}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-[#1A1A19]">{cert.recipientName}</p>
                    <p className="text-xs text-[#57534E]">{cert.programTitle}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[#57534E] whitespace-nowrap tabular-nums">
                    <div>{cert.issueDate}</div>
                    <div>{cert.expiryDate ? `মেয়াদ: ${cert.expiryDate}` : 'আজীবন মেয়াদ'}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                    <span className={statusClass(cert.status)}>{statusLabel(cert.status)}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap text-xs space-x-3">
                    <button
                      type="button"
                      onClick={() => openEdit(cert)}
                      className="text-[#1B365D] font-medium hover:underline cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleStatus(cert)}
                      className="text-[#92400E] hover:underline cursor-pointer"
                    >
                      {cert.status === 'revoked' ? 'পুনরায় সক্রিয়' : 'বাতিল করুন'}
                    </button>
                    {confirmDeleteId === cert.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDelete(cert.id)}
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
                        onClick={() => setConfirmDeleteId(cert.id)}
                        className="text-[#881337] hover:underline cursor-pointer"
                      >
                        মুছুন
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
