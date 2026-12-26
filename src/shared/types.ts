/**
 * Shared domain types for Renesh Computer services, training curriculum,
 * certificate verification registry, and administration console.
 */

export interface ServiceItem {
  id: number;
  title: string;
  category: string;
  engagementModel: string;
  typicalDuration: string;
  summary: string;
  deliverables: string[];
  coverImageUrl: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TopicLevel = 'Foundational' | 'Intermediate' | 'Advanced' | 'Executive';

export interface TrainingTopic {
  id: number;
  courseCode: string;
  title: string;
  category: string;
  level: TopicLevel;
  duration: string;
  format: string;
  audience: string;
  summary: string;
  syllabus: string[];
  coverImageUrl: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CertificateStatus = 'valid' | 'revoked' | 'expired';

export interface CertificateRecord {
  id: number;
  certificateCode: string;
  recipientName: string;
  recipientEmail: string;
  topicId: number | null;
  programTitle: string;
  issueDate: string;
  expiryDate: string | null;
  status: CertificateStatus;
  instructorName: string;
  issuingAuthority: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Public-safe certificate verification response (omits PII such as email and private notes).
 */
export interface PublicCertificateDetails {
  certificateCode: string;
  recipientName: string;
  programTitle: string;
  issueDate: string;
  expiryDate: string | null;
  status: CertificateStatus;
  effectiveStatus: CertificateStatus;
  instructorName: string;
  issuingAuthority: string;
}

export interface CertificateVerificationResponse {
  found: boolean;
  isValid: boolean;
  checkedCode: string;
  checkedAt: string;
  statusLabel: 'Valid Certificate' | 'Expired Certificate' | 'Revoked Certificate' | 'Record Not Found';
  message: string;
  certificate: PublicCertificateDetails | null;
}

export interface SiteSettings {
  practiceName: string;
  tagline: string;
  heroHeading: string;
  heroSummary: string;
  aboutHeading: string;
  aboutContent: string;
  aboutImageUrl: string;
  contactEmail: string;
  whatsappNumber: string;
  officeLocation: string;
  officeHours: string;
  issuingAuthority: string;
  logoImageUrl: string;
  logoWidth: number;
  logoHeight: number;
  servicesImageUrl: string;
  trainingImageUrl: string;
  updatedAt: string;
}

export type SiteSettingsInput = Omit<
  SiteSettings,
  'aboutHeading' | 'aboutContent' | 'aboutImageUrl' | 'updatedAt'
>;

export type AboutPageInput = Pick<SiteSettings, 'aboutHeading' | 'aboutContent' | 'aboutImageUrl'>;

export interface AboutTeamMemberInput {
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface AboutTeamMember extends AboutTeamMemberInput {
  id: number;
  createdAt: string;
  updatedAt: string;
}

export interface AboutPageData {
  aboutHeading: string;
  aboutContent: string;
  aboutImageUrl: string;
  practiceName: string;
  officeLocation: string;
  officeHours: string;
  teamMembers: AboutTeamMember[];
}

export type JobCategory = 'Govt' | 'Non-Govt';

export interface JobCircularInput {
  title: string;
  category: JobCategory;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface JobCircular extends JobCircularInput {
  id: number;
  createdAt: string;
  updatedAt: string;
}

export interface BackupRecord {
  filename: string;
  createdAt: string;
  sizeBytes: number;
  serviceCount: number;
  topicCount: number;
  certificateCount: number;
}

export interface VerificationLogItem {
  id: number;
  certificateCode: string;
  outcome: string;
  checkedAt: string;
}

export interface PublicOverviewResponse {
  settings: SiteSettings;
  counts: {
    services: number;
    topics: number;
    validCertificates: number;
  };
  sampleCodes: Array<{
    code: string;
    label: string;
  }>;
}

export interface AdminDashboardStats {
  totalServices: number;
  publishedServices: number;
  totalTopics: number;
  publishedTopics: number;
  totalCertificates: number;
  validCertificates: number;
  revokedCertificates: number;
  expiredCertificates: number;
  recentVerifications: VerificationLogItem[];
  latestBackup: BackupRecord | null;
}

export type AdminRole = 'Super Admin' | 'Admin' | 'Editor' | 'Moderator';

export interface AdminUserRecord {
  id: number;
  email: string;
  role: AdminRole;
  createdAt: string;
}

export type ToolType = 'builtin' | 'external';

export interface ToolInput {
  slug: string;
  title: string;
  category: string;
  sectionName: string;
  description: string;
  icon: string;
  accentColor: string;
  badge: string;
  toolType: ToolType;
  externalUrl: string;
  sortOrder: number;
  isFeatured: boolean;
  isPublished: boolean;
}

export interface ToolItem extends ToolInput {
  id: number;
  createdAt: string;
  updatedAt: string;
}

export interface ToolAccessUser {
  id: number;
  username: string;
  isActive: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface OnlineServiceInput {
  title: string;
  category: string;
  url: string;
  description: string;
  icon: string;
  accentColor: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface OnlineServiceItem extends OnlineServiceInput {
  id: number;
  createdAt: string;
  updatedAt: string;
}

export interface ToolAuthStatus {
  authenticated: boolean;
  username: string | null;
}

export interface AdminAuthStatus {
  mode: 'env_passcode' | 'database_admin' | 'setup_required';
  authenticated: boolean;
  adminEmail: string | null;
}
