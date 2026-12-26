/**
 * Page 3: Protected Admin Dashboard Workspace.
 * Classic institutional console with sidebar navigation, overview audit log,
 * and full CRUD for Services, Training Topics, Certificates, Settings, and Backups.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  fetchAdminAboutTeam,
  fetchAdminAuthStatus,
  fetchAdminBackups,
  fetchAdminCertificates,
  fetchAdminDashboard,
  fetchAdminJobs,
  fetchAdminOnlineServices,
  fetchAdminServices,
  fetchAdminSettings,
  fetchAdminTopics,
  fetchAdminTools,
  fetchAdminUsers,
  logoutAdmin,
} from '../client/api.ts';
import type {
  AboutTeamMember,
  AdminAuthStatus,
  AdminDashboardStats,
  AdminUserRecord,
  BackupRecord,
  CertificateRecord,
  JobCircular,
  OnlineServiceItem,
  ServiceItem,
  SiteSettings,
  TrainingTopic,
  ToolItem,
} from '../shared/types.ts';
import { AdminAuthGate } from './admin/AdminAuthGate.tsx';
import { AboutManager } from './admin/AboutManager.tsx';
import { AdminsManager } from './admin/AdminsManager.tsx';
import { CertificatesManager } from './admin/CertificatesManager.tsx';
import { JobsManager } from './admin/JobsManager.tsx';
import { OnlineServicesManager } from './admin/OnlineServicesManager.tsx';
import { ServicesManager } from './admin/ServicesManager.tsx';
import { BackupsManager, SettingsManager } from './admin/SettingsAndBackups.tsx';
import { TopicsManager } from './admin/TopicsManager.tsx';
import { ToolsManager } from './admin/ToolsManager.tsx';

type AdminTab = 'overview' | 'services' | 'tools' | 'onlineServices' | 'topics' | 'certificates' | 'jobs' | 'about' | 'admins' | 'settings' | 'backups';

interface AdminDashboardPageProps {
  token: string | null;
  adminEmail: string | null;
  onSessionChange: (token: string | null, email: string | null) => void;
  onPublicDataMutated: () => Promise<void>;
}

const SIDEBAR_TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'overview', label: 'একনজরে' },
  { id: 'services', label: 'সেবাসমূহ' },
  { id: 'tools', label: 'অনলাইন টুলস' },
  { id: 'onlineServices', label: 'Online Service' },
  { id: 'topics', label: 'প্রশিক্ষণ কোর্স' },
  { id: 'certificates', label: 'সার্টিফিকেট' },
  { id: 'jobs', label: 'চাকুরী' },
  { id: 'about', label: 'আমাদের কথা' },
  { id: 'admins', label: 'অ্যাডমিন ও রোল' },
  { id: 'settings', label: 'সাইট সেটিংস' },
  { id: 'backups', label: 'ব্যাকআপ ও এক্সপোর্ট' },
];

const OUTCOME_LABELS: Record<string, string> = {
  valid: 'বৈধ',
  expired: 'মেয়াদোত্তীর্ণ',
  revoked: 'বাতিল',
  not_found: 'পাওয়া যায়নি',
};

export function AdminDashboardPage({
  token,
  adminEmail,
  onSessionChange,
  onPublicDataMutated,
}: AdminDashboardPageProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [topics, setTopics] = useState<TrainingTopic[]>([]);
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [onlineServices, setOnlineServices] = useState<OnlineServiceItem[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [jobs, setJobs] = useState<JobCircular[]>([]);
  const [aboutTeamMembers, setAboutTeamMembers] = useState<AboutTeamMember[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const loadAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const status = await fetchAdminAuthStatus(token);
      setAuthStatus(status);
      if (token && !status.authenticated) {
        onSessionChange(null, null);
      }
    } catch {
      setAuthStatus({ mode: 'database_admin', authenticated: false, adminEmail: null });
    } finally {
      setAuthLoading(false);
    }
  }, [token, onSessionChange]);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  const loadAllAdminData = useCallback(async () => {
    if (!token) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [dashData, svcData, topicData, toolData, onlineServiceData, certData, jobsData, aboutTeamData, usersData, settingsData, backupData] =
        await Promise.all([
        fetchAdminDashboard(token),
        fetchAdminServices(token),
        fetchAdminTopics(token),
        fetchAdminTools(token),
        fetchAdminOnlineServices(token),
        fetchAdminCertificates(token),
        fetchAdminJobs(token),
        fetchAdminAboutTeam(token),
        fetchAdminUsers(token),
        fetchAdminSettings(token),
        fetchAdminBackups(token),
      ]);
      setStats(dashData);
      setServices(svcData);
      setTopics(topicData);
      setTools(toolData);
      setOnlineServices(onlineServiceData);
      setCertificates(certData);
      setJobs(jobsData);
      setAboutTeamMembers(aboutTeamData);
      setAdminUsers(usersData);
      setSettings(settingsData);
      setBackups(backupData);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionChange(null, null);
      } else {
        setDataError('অ্যাডমিন তথ্য লোড করা যাচ্ছে না।');
      }
    } finally {
      setDataLoading(false);
    }
  }, [token, onSessionChange]);

  useEffect(() => {
    if (token && authStatus?.authenticated) {
      void loadAllAdminData();
    }
  }, [token, authStatus?.authenticated, loadAllAdminData]);

  async function handleRefreshAfterMutation() {
    await Promise.all([loadAllAdminData(), onPublicDataMutated()]);
  }

  async function handleSignOut() {
    if (token) {
      try {
        await logoutAdmin(token);
      } catch {
        // Ignore network errors during logout
      }
    }
    onSessionChange(null, null);
    setStats(null);
  }

  if (authLoading || !authStatus) {
    return (
      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-16">
        <p className="text-sm text-[#57534E]">অ্যাডমিন অ্যাক্সেস যাচাই করা হচ্ছে...</p>
      </main>
    );
  }

  if (!token || !authStatus.authenticated) {
    return (
      <AdminAuthGate
        authStatus={authStatus}
        onAuthenticated={(newToken, email) => {
          onSessionChange(newToken, email);
          setAuthStatus({ mode: 'database_admin', authenticated: true, adminEmail: email });
        }}
      />
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10">
      {/* Contextual Top Bar */}
      <div className="pb-6 border-b border-[#DDD9D0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#57534E]">
            অ্যাডমিনিস্ট্রেশন / {SIDEBAR_TABS.find((t) => t.id === activeTab)?.label}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-[#1A1A19]">
            প্রতিষ্ঠান ব্যবস্থাপনা ড্যাশবোর্ড
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="text-[#57534E]">{adminEmail || authStatus.adminEmail}</span>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="min-h-[38px] px-3.5 py-1.5 font-medium border border-[#C5BFB3] bg-white text-[#1A1A19] hover:border-[#1A1A19] whitespace-nowrap cursor-pointer"
          >
            লগ আউট
          </button>
        </div>
      </div>

      {/* Responsive Workspace: 240px Sidebar + Main Content */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside aria-label="ড্যাশবোর্ড মেনু" className="lg:col-span-3">
          <nav className="bg-white border border-[#DDD9D0] divide-y divide-[#EBE7DF] flex lg:flex-col overflow-x-auto lg:overflow-visible">
            {SIDEBAR_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-3 text-left text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1B365D] text-white font-medium'
                      : 'text-[#1A1A19] hover:bg-[#F8F7F4]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="lg:col-span-9 min-w-0">
          {dataError && (
            <div role="alert" className="mb-6 border border-[#881337]/30 bg-[#FDF2F4] p-4 text-sm text-[#881337]">
              {dataError}
            </div>
          )}

          {dataLoading && !stats ? (
            <div className="bg-white border border-[#DDD9D0] p-8 text-sm text-[#57534E]">
              ড্যাশবোর্ডের তথ্য লোড হচ্ছে...
            </div>
          ) : activeTab === 'overview' && stats ? (
            <div className="space-y-8">
              {/* Single-elevation metric grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 border border-[#DDD9D0] bg-white divide-y md:divide-y-0 md:divide-x divide-[#DDD9D0]">
                <div className="p-5">
                  <p className="text-xs text-[#57534E]">সেবাসমূহ</p>
                  <p className="mt-2 font-serif text-3xl font-medium text-[#1A1A19] tabular-nums">
                    {stats.totalServices}
                  </p>
                  <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                    {stats.publishedServices}টি প্রকাশিত
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#57534E]">প্রশিক্ষণ কোর্স</p>
                  <p className="mt-2 font-serif text-3xl font-medium text-[#1A1A19] tabular-nums">
                    {stats.totalTopics}
                  </p>
                  <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                    {stats.publishedTopics}টি প্রকাশিত
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#57534E]">বৈধ সার্টিফিকেট</p>
                  <p className="mt-2 font-serif text-3xl font-medium text-[#14532D] tabular-nums">
                    {stats.validCertificates}
                  </p>
                  <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                    মোট {stats.totalCertificates}টি ইস্যু হয়েছে
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#57534E]">মেয়াদোত্তীর্ণ / বাতিল</p>
                  <p className="mt-2 font-serif text-3xl font-medium text-[#881337] tabular-nums">
                    {stats.expiredCertificates + stats.revokedCertificates}
                  </p>
                  <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                    {stats.expiredCertificates} মেয়াদোত্তীর্ণ · {stats.revokedCertificates} বাতিল
                  </p>
                </div>
              </div>

              {/* Latest Backup Summary */}
              <div className="bg-white border border-[#DDD9D0] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#57534E]">ডেটা ব্যাকআপ অবস্থা</p>
                  <p className="mt-1 text-sm text-[#1A1A19]">
                    {stats.latestBackup
                      ? `সর্বশেষ ব্যাকআপ সংরক্ষিত হয়েছে ${new Date(stats.latestBackup.createdAt).toLocaleString('bn-BD')} (${stats.latestBackup.filename})।`
                      : 'এখনো কোনো ম্যানুয়াল ব্যাকআপ তৈরি করা হয়নি।'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('backups')}
                  className="min-h-[38px] px-4 py-1.5 text-xs font-medium bg-[#1B365D] text-white hover:bg-[#132744] whitespace-nowrap cursor-pointer"
                >
                  ব্যাকআপ পরিচালনা করুন
                </button>
              </div>

              {/* Recent Certificate Verification Audit Log */}
              <div className="bg-white border border-[#DDD9D0]">
                <div className="px-6 py-4 border-b border-[#DDD9D0] flex items-center justify-between">
                  <h2 className="font-serif text-lg font-medium text-[#1A1A19]">
                    সাম্প্রতিক সার্টিফিকেট যাচাইয়ের তালিকা
                  </h2>
                  <span className="text-xs text-[#57534E] tabular-nums">
                    সর্বশেষ {stats.recentVerifications.length}টি যাচাই
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#EBE7DF] bg-[#F8F7F4] text-xs font-semibold text-[#57534E]">
                        <th className="py-2.5 px-6">সার্টিফিকেট আইডি</th>
                        <th className="py-2.5 px-6">ফলাফল</th>
                        <th className="py-2.5 px-6 text-right">যাচাইয়ের সময় (UTC)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBE7DF] text-xs">
                      {stats.recentVerifications.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-6 px-6 text-center text-[#57534E]">
                            এখনো কোনো সার্টিফিকেট যাচাই করা হয়নি।
                          </td>
                        </tr>
                      ) : (
                        stats.recentVerifications.map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-3 px-6 font-mono text-[#1A1A19] tabular-nums">
                              {entry.certificateCode}
                            </td>
                            <td className="py-3 px-6 font-medium">
                              <span
                                className={
                                  entry.outcome === 'valid'
                                    ? 'text-[#14532D]'
                                    : entry.outcome === 'expired'
                                      ? 'text-[#92400E]'
                                      : 'text-[#881337]'
                                }
                              >
                                {OUTCOME_LABELS[entry.outcome] || entry.outcome.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="py-3 px-6 font-mono text-[#57534E] text-right tabular-nums">
                              {entry.checkedAt}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : activeTab === 'services' ? (
            <ServicesManager
              token={token}
              services={services}
              onRefresh={handleRefreshAfterMutation}
            />
          ) : activeTab === 'topics' ? (
            <TopicsManager
              token={token}
              topics={topics}
              onRefresh={handleRefreshAfterMutation}
            />
          ) : activeTab === 'tools' ? (
            <ToolsManager
              token={token}
              tools={tools}
              onRefresh={handleRefreshAfterMutation}
            />
          ) : activeTab === 'onlineServices' ? (
            <OnlineServicesManager
              token={token}
              items={onlineServices}
              onRefresh={handleRefreshAfterMutation}
            />
          ) : activeTab === 'certificates' ? (
            <CertificatesManager
              token={token}
              certificates={certificates}
              topics={topics}
              defaultAuthority={settings?.issuingAuthority || 'রেনেশ কম্পিউটার'}
              onRefresh={handleRefreshAfterMutation}
            />
          ) : activeTab === 'jobs' ? (
            <JobsManager
              token={token}
              jobs={jobs}
              onRefresh={handleRefreshAfterMutation}
            />
          ) : activeTab === 'admins' ? (
            <AdminsManager
              token={token}
              admins={adminUsers}
              currentAdminEmail={adminEmail || authStatus.adminEmail}
              onRefresh={handleRefreshAfterMutation}
              onSessionUpdated={(newToken, newEmail) => {
                onSessionChange(newToken, newEmail);
                setAuthStatus({ mode: 'database_admin', authenticated: true, adminEmail: newEmail });
              }}
            />
          ) : activeTab === 'about' ? (
            <AboutManager
              token={token}
              settings={settings}
              teamMembers={aboutTeamMembers}
              onRefresh={handleRefreshAfterMutation}
            />
          ) : activeTab === 'settings' ? (
            <SettingsManager
              token={token}
              settings={settings}
              onRefresh={handleRefreshAfterMutation}
            />
          ) : (
            <BackupsManager
              token={token}
              backups={backups}
              onRefresh={handleRefreshAfterMutation}
            />
          )}
        </section>
      </div>
    </main>
  );
}
