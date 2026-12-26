/**
 * Typed HTTP client for Renesh Computer REST endpoints.
 * Administrator Bearer tokens are persisted across reloads and cleared on explicit sign-out.
 */
import type {
  AboutPageData,
  AboutPageInput,
  AboutTeamMember,
  AboutTeamMemberInput,
  AdminAuthStatus,
  AdminDashboardStats,
  AdminRole,
  AdminUserRecord,
  BackupRecord,
  CertificateRecord,
  CertificateVerificationResponse,
  JobCategory,
  JobCircular,
  JobCircularInput,
  OnlineServiceInput,
  OnlineServiceItem,
  PublicOverviewResponse,
  ServiceItem,
  SiteSettings,
  SiteSettingsInput,
  ToolAccessUser,
  ToolAuthStatus,
  ToolInput,
  ToolItem,
  TrainingTopic,
} from '../shared/types.ts';

export class ApiError extends Error {
  status: number;
  details?: string[];

  constructor(message: string, status: number, details?: string[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const body = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      isJson && body && typeof body === 'object' && 'error' in body
        ? String((body as { error: unknown }).error)
        : `Request failed with status ${response.status}`;
    const details =
      isJson && body && typeof body === 'object' && Array.isArray((body as { details?: unknown }).details)
        ? ((body as { details: unknown[] }).details.map(String))
        : undefined;
    throw new ApiError(message, response.status, details);
  }

  return body as T;
}

// Public API
export function fetchPublicOverview(): Promise<PublicOverviewResponse> {
  return requestJson('/api/public/overview');
}

export function fetchPublicAbout(): Promise<AboutPageData> {
  return requestJson('/api/public/about');
}

export function fetchPublicServices(): Promise<ServiceItem[]> {
  return requestJson('/api/services');
}

export function fetchPublicJobs(category?: JobCategory): Promise<JobCircular[]> {
  const qs = category ? `?category=${encodeURIComponent(category)}` : '';
  return requestJson(`/api/jobs${qs}`);
}

export function fetchPublicTools(filters?: { category?: string; q?: string }): Promise<ToolItem[]> {
  const params = new URLSearchParams();
  if (filters?.category) params.set('category', filters.category);
  if (filters?.q) params.set('q', filters.q);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return requestJson(`/api/tools${qs}`);
}

export function fetchPublicOnlineServices(filters?: { category?: string; q?: string }): Promise<OnlineServiceItem[]> {
  const params = new URLSearchParams();
  if (filters?.category) params.set('category', filters.category);
  if (filters?.q) params.set('q', filters.q);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return requestJson(`/api/online-services${qs}`);
}

export function fetchToolAuthStatus(token?: string | null): Promise<ToolAuthStatus> {
  return requestJson('/api/tools/auth/status', {}, token);
}

export function loginToolAccess(payload: {
  username: string;
  password: string;
}): Promise<{ token: string; expiresAt: string; username: string }> {
  return requestJson('/api/tools/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutToolAccess(token: string): Promise<{ ok: boolean }> {
  return requestJson('/api/tools/auth/logout', { method: 'POST' }, token);
}

export function fetchPublicTopics(filters?: {
  category?: string;
  level?: string;
  q?: string;
}): Promise<TrainingTopic[]> {
  const params = new URLSearchParams();
  if (filters?.category && filters.category !== 'All') params.set('category', filters.category);
  if (filters?.level && filters.level !== 'All') params.set('level', filters.level);
  if (filters?.q?.trim()) params.set('q', filters.q.trim());
  const qs = params.toString();
  return requestJson(`/api/topics${qs ? `?${qs}` : ''}`);
}

export function verifyCertificate(code: string): Promise<CertificateVerificationResponse> {
  const encoded = encodeURIComponent(code.trim());
  return requestJson(`/api/certificates/verify/${encoded}`);
}

export function fetchOpenApiSpec(): Promise<Record<string, unknown>> {
  return requestJson('/api/openapi.json');
}

// Admin Auth API
export function fetchAdminAuthStatus(token?: string | null): Promise<AdminAuthStatus> {
  return requestJson('/api/admin/auth/status', {}, token);
}

export function setupInitialAdmin(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; expiresAt: string; adminEmail: string; mode: string }> {
  return requestJson('/api/admin/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAdmin(payload: {
  email?: string;
  password: string;
}): Promise<{ token: string; expiresAt: string; adminEmail: string; mode: string }> {
  return requestJson('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutAdmin(token: string): Promise<{ ok: boolean }> {
  return requestJson('/api/admin/auth/logout', { method: 'POST' }, token);
}

// Admin Dashboard & Maintenance API
export function fetchAdminDashboard(token: string): Promise<AdminDashboardStats> {
  return requestJson('/api/admin/dashboard', {}, token);
}

export function fetchAdminServices(token: string): Promise<ServiceItem[]> {
  return requestJson('/api/admin/services', {}, token);
}

export function createAdminService(
  token: string,
  payload: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<ServiceItem> {
  return requestJson('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateAdminService(
  token: string,
  id: number,
  payload: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<ServiceItem> {
  return requestJson(`/api/admin/services/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function deleteAdminService(token: string, id: number): Promise<{ deleted: boolean; id: number }> {
  return requestJson(`/api/admin/services/${id}`, { method: 'DELETE' }, token);
}

export function fetchAdminTopics(token: string): Promise<TrainingTopic[]> {
  return requestJson('/api/admin/topics', {}, token);
}

export function createAdminTopic(
  token: string,
  payload: Omit<TrainingTopic, 'id' | 'createdAt' | 'updatedAt'>
): Promise<TrainingTopic> {
  return requestJson('/api/admin/topics', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateAdminTopic(
  token: string,
  id: number,
  payload: Omit<TrainingTopic, 'id' | 'createdAt' | 'updatedAt'>
): Promise<TrainingTopic> {
  return requestJson(`/api/admin/topics/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function deleteAdminTopic(token: string, id: number): Promise<{ deleted: boolean; id: number }> {
  return requestJson(`/api/admin/topics/${id}`, { method: 'DELETE' }, token);
}

export function fetchAdminCertificates(token: string): Promise<CertificateRecord[]> {
  return requestJson('/api/admin/certificates', {}, token);
}

export function createAdminCertificate(
  token: string,
  payload: Omit<CertificateRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<CertificateRecord> {
  return requestJson('/api/admin/certificates', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateAdminCertificate(
  token: string,
  id: number,
  payload: Omit<CertificateRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<CertificateRecord> {
  return requestJson(`/api/admin/certificates/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function deleteAdminCertificate(token: string, id: number): Promise<{ deleted: boolean; id: number }> {
  return requestJson(`/api/admin/certificates/${id}`, { method: 'DELETE' }, token);
}

export function fetchAdminSettings(token: string): Promise<SiteSettings> {
  return requestJson('/api/admin/settings', {}, token);
}

export function updateAdminSettings(
  token: string,
  payload: SiteSettingsInput
): Promise<SiteSettings> {
  return requestJson('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function updateAdminAboutPage(token: string, payload: AboutPageInput): Promise<SiteSettings> {
  return requestJson('/api/admin/about', { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function fetchAdminAboutTeam(token: string): Promise<AboutTeamMember[]> {
  return requestJson('/api/admin/about/team', {}, token);
}

export function createAdminAboutTeamMember(
  token: string,
  payload: AboutTeamMemberInput
): Promise<AboutTeamMember> {
  return requestJson('/api/admin/about/team', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateAdminAboutTeamMember(
  token: string,
  id: number,
  payload: AboutTeamMemberInput
): Promise<AboutTeamMember> {
  return requestJson(`/api/admin/about/team/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function deleteAdminAboutTeamMember(
  token: string,
  id: number
): Promise<{ deleted: boolean; id: number }> {
  return requestJson(`/api/admin/about/team/${id}`, { method: 'DELETE' }, token);
}

export function fetchAdminJobs(token: string): Promise<JobCircular[]> {
  return requestJson('/api/admin/jobs', {}, token);
}

export function createAdminJob(token: string, payload: JobCircularInput): Promise<JobCircular> {
  return requestJson('/api/admin/jobs', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateAdminJob(
  token: string,
  id: number,
  payload: JobCircularInput
): Promise<JobCircular> {
  return requestJson(`/api/admin/jobs/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function deleteAdminJob(token: string, id: number): Promise<{ deleted: boolean; id: number }> {
  return requestJson(`/api/admin/jobs/${id}`, { method: 'DELETE' }, token);
}

export async function uploadAdminImage(
  token: string,
  target: 'services' | 'training' | 'service' | 'topic' | 'about' | 'logo' | 'jobs',
  file: File
): Promise<{ url: string }> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });

  return requestJson(
    '/api/admin/upload-image',
    {
      method: 'POST',
      body: JSON.stringify({
        target,
        mimeType: file.type,
        dataBase64,
      }),
    },
    token
  );
}

export function fetchAdminUsers(token: string): Promise<AdminUserRecord[]> {
  return requestJson('/api/admin/users', {}, token);
}

export function createAdminUser(
  token: string,
  payload: { email: string; role: AdminRole; password: string }
): Promise<AdminUserRecord> {
  return requestJson('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateAdminUser(
  token: string,
  id: number,
  payload: { email: string; role: AdminRole; password?: string }
): Promise<{
  user: AdminUserRecord;
  refreshedSession?: { token: string; expiresAt: string; adminEmail: string };
}> {
  return requestJson(`/api/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function deleteAdminUser(token: string, id: number): Promise<{ deleted: boolean; id: number }> {
  return requestJson(`/api/admin/users/${id}`, { method: 'DELETE' }, token);
}

export function fetchAdminTools(token: string): Promise<ToolItem[]> {
  return requestJson('/api/admin/tools', {}, token);
}

export function createAdminTool(token: string, payload: ToolInput): Promise<ToolItem> {
  return requestJson('/api/admin/tools', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateAdminTool(token: string, id: number, payload: ToolInput): Promise<ToolItem> {
  return requestJson(`/api/admin/tools/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function deleteAdminTool(token: string, id: number): Promise<{ deleted: boolean; id: number }> {
  return requestJson(`/api/admin/tools/${id}`, { method: 'DELETE' }, token);
}

export function fetchAdminToolUsers(token: string): Promise<ToolAccessUser[]> {
  return requestJson('/api/admin/tool-users', {}, token);
}

export function createAdminToolUser(
  token: string,
  payload: { username: string; password: string; isActive: boolean; notes: string }
): Promise<ToolAccessUser> {
  return requestJson('/api/admin/tool-users', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateAdminToolUser(
  token: string,
  id: number,
  payload: { username: string; password?: string; isActive: boolean; notes: string }
): Promise<ToolAccessUser> {
  return requestJson(`/api/admin/tool-users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function deleteAdminToolUser(token: string, id: number): Promise<{ deleted: boolean; id: number }> {
  return requestJson(`/api/admin/tool-users/${id}`, { method: 'DELETE' }, token);
}

export function fetchAdminOnlineServices(token: string): Promise<OnlineServiceItem[]> {
  return requestJson('/api/admin/online-services', {}, token);
}

export function createAdminOnlineService(token: string, payload: OnlineServiceInput): Promise<OnlineServiceItem> {
  return requestJson('/api/admin/online-services', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateAdminOnlineService(token: string, id: number, payload: OnlineServiceInput): Promise<OnlineServiceItem> {
  return requestJson(`/api/admin/online-services/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
}

export function deleteAdminOnlineService(token: string, id: number): Promise<{ deleted: boolean; id: number }> {
  return requestJson(`/api/admin/online-services/${id}`, { method: 'DELETE' }, token);
}

export function fetchAdminBackups(token: string): Promise<BackupRecord[]> {
  return requestJson('/api/admin/backups', {}, token);
}

export function createAdminBackup(token: string): Promise<BackupRecord> {
  return requestJson('/api/admin/backups', { method: 'POST' }, token);
}

export async function downloadAdminBackup(token: string, filename: string): Promise<void> {
  const response = await fetch(`/api/admin/backups/${encodeURIComponent(filename)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new ApiError('Unable to download backup file.', response.status);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
