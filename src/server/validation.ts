/**
 * Input validation and sanitization schemas using Zod.
 * All incoming request payloads and route parameters pass through these validators
 * prior to reaching parameterized SQL statements.
 */
import { z } from 'zod';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const CERT_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{3,39}$/;
const COURSE_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,19}$/;
const BACKUP_FILENAME_PATTERN = /^backup-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.json$/;

/**
 * Normalizes a certificate ID string (trims whitespace and uppercases).
 */
export function normalizeCertificateCode(raw: string): string {
  return raw.trim().toUpperCase();
}

/**
 * Validates that a certificate code contains only safe alphanumeric and hyphen characters.
 */
export function isValidCertificateCodeFormat(code: string): boolean {
  return CERT_CODE_PATTERN.test(normalizeCertificateCode(code));
}

/**
 * Parses a route parameter as a strictly positive integer ID.
 */
export function parsePositiveIntId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

/**
 * Validates that a backup filename strictly matches the generated timestamp pattern
 * to prevent path traversal attacks.
 */
export function isSafeBackupFilename(filename: string): boolean {
  return BACKUP_FILENAME_PATTERN.test(filename);
}

export const serviceInputSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  category: z.string().trim().min(2, 'Category is required').max(60),
  engagementModel: z.string().trim().min(2, 'Engagement model is required').max(60),
  typicalDuration: z.string().trim().min(2, 'Duration is required').max(60),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(1200),
  deliverables: z
    .array(z.string().trim().min(2).max(160))
    .min(1, 'At least one deliverable is required')
    .max(12),
  coverImageUrl: z
    .string()
    .trim()
    .max(500, 'Cover image URL is too long')
    .optional()
    .default('')
    .refine((v) => v === '' || isSafeImageUrl(v), {
      message: 'Cover image must be a valid http(s) or relative path URL',
    }),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isPublished: z.boolean().default(true),
});

export const topicInputSchema = z.object({
  courseCode: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => COURSE_CODE_PATTERN.test(v), {
      message: 'Course code must be 2–20 uppercase letters, numbers, or hyphens (e.g., TRN-101)',
    }),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  category: z.string().trim().min(2, 'Category is required').max(60),
  level: z.enum(['Foundational', 'Intermediate', 'Advanced', 'Executive']),
  duration: z.string().trim().min(2, 'Duration is required').max(60),
  format: z.string().trim().min(2, 'Format is required').max(80),
  audience: z.string().trim().min(2, 'Target audience is required').max(160),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(1200),
  syllabus: z
    .array(z.string().trim().min(1).max(500))
    .optional()
    .default([]),
  coverImageUrl: z
    .string()
    .trim()
    .max(500, 'Cover image URL is too long')
    .optional()
    .default('')
    .refine((v) => v === '' || isSafeImageUrl(v), {
      message: 'Cover image must be a valid http(s) or relative path URL',
    }),
  isPublished: z.boolean().default(true),
});

export const certificateInputSchema = z.object({
  certificateCode: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => CERT_CODE_PATTERN.test(v), {
      message: 'Certificate ID must be 4–40 uppercase letters, digits, or hyphens (e.g., CERT-2026-001)',
    }),
  recipientName: z.string().trim().min(2, 'Recipient name is required').max(120),
  recipientEmail: z.string().trim().email('Valid recipient email is required').max(160),
  topicId: z.number().int().positive().nullable().optional().default(null),
  programTitle: z.string().trim().min(3, 'Program title is required').max(180),
  issueDate: z.string().trim().regex(DATE_PATTERN, 'Issue date must use YYYY-MM-DD format'),
  expiryDate: z
    .string()
    .trim()
    .regex(DATE_PATTERN, 'Expiry date must use YYYY-MM-DD format')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null))
    .default(null),
  status: z.enum(['valid', 'revoked', 'expired']).default('valid'),
  instructorName: z.string().trim().min(2, 'Instructor name is required').max(120),
  issuingAuthority: z.string().trim().min(2, 'Issuing authority is required').max(140),
  notes: z.string().trim().max(500).optional().default(''),
});

export const DEFAULT_SERVICES_IMAGE_URL = '/src/assets/images/classic_advisory_hall_1796272461351.jpg';
export const DEFAULT_TRAINING_IMAGE_URL = '/src/assets/images/classic_seminar_room_1796272463110.jpg';
export const DEFAULT_LOGO_IMAGE_URL = '';
export const DEFAULT_LOGO_WIDTH = 240;
export const DEFAULT_LOGO_HEIGHT = 48;
export const DEFAULT_WHATSAPP_NUMBER = '+880 1792-785028';
export const DEFAULT_ABOUT_HEADING = 'আমাদের কথা';
export const DEFAULT_ABOUT_CONTENT =
  'রেনেশ কম্পিউটার বাংলাদেশের প্রতিষ্ঠান ও শিক্ষার্থীদের জন্য আধুনিক সফটওয়্যার আর্কিটেকচার, ডেটাবেস সুরক্ষা এবং হাতে-কলমে প্রযুক্তি প্রশিক্ষণ প্রদান করে। আমাদের প্রশিক্ষণ কোর্স শেষে অনলাইনে যাচাইযোগ্য সার্টিফিকেট প্রদান করা হয়।';
export const DEFAULT_ABOUT_IMAGE_URL = '';

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const settingsInputSchema = z.object({
  practiceName: z.string().trim().min(2).max(100),
  tagline: z.string().trim().min(4).max(180),
  heroHeading: z.string().trim().min(6).max(200),
  heroSummary: z.string().trim().min(12).max(600),
  contactEmail: z.string().trim().email().max(140),
  whatsappNumber: z.string().trim().max(40).optional().default(DEFAULT_WHATSAPP_NUMBER),
  officeLocation: z.string().trim().min(2).max(120),
  officeHours: z.string().trim().min(2).max(120),
  issuingAuthority: z.string().trim().min(2).max(140),
  logoImageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default(DEFAULT_LOGO_IMAGE_URL)
    .refine((v) => v === '' || isSafeImageUrl(v), { message: 'Logo must be a valid http(s) or relative path URL' }),
  logoWidth: z.coerce.number().int().min(40).max(400).optional().default(DEFAULT_LOGO_WIDTH),
  logoHeight: z.coerce.number().int().min(20).max(120).optional().default(DEFAULT_LOGO_HEIGHT),
  servicesImageUrl: z
    .string()
    .trim()
    .optional()
    .default(DEFAULT_SERVICES_IMAGE_URL)
    .refine((v) => isSafeImageUrl(v), { message: 'Services image must be a valid http(s) or relative path URL' }),
  trainingImageUrl: z
    .string()
    .trim()
    .optional()
    .default(DEFAULT_TRAINING_IMAGE_URL)
    .refine((v) => isSafeImageUrl(v), { message: 'Training image must be a valid http(s) or relative path URL' }),
});

export const aboutPageInputSchema = z.object({
  aboutHeading: z.string().trim().min(2).max(180),
  aboutContent: z.string().trim().min(20).max(10_000),
  aboutImageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine((v) => v === '' || isSafeImageUrl(v), { message: 'About image must be a valid http(s) or relative path URL' }),
});

export const aboutTeamMemberSchema = z.object({
  name: z.string().trim().min(2).max(100),
  role: z.string().trim().min(2).max(100),
  bio: z.string().trim().max(1200).optional().default(''),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine((v) => v === '' || isSafeImageUrl(v), { message: 'Member image must be a valid http(s) or relative path URL' }),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isPublished: z.boolean().default(true),
});

export const jobCircularSchema = z.object({
  title: z.string().trim().min(2).max(180),
  category: z.enum(['Govt', 'Non-Govt']),
  description: z.string().trim().max(2000).optional().default(''),
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine((v) => isSafeImageUrl(v), { message: 'Circular image must be a valid http(s) or relative path URL' }),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isPublished: z.boolean().default(true),
});

export const imageUploadSchema = z.object({
  target: z.enum(['services', 'training', 'service', 'topic', 'about', 'logo', 'jobs']),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  dataBase64: z.string().min(8).max(12_000_000),
});

export const adminSetupSchema = z.object({
  email: z.string().trim().email('Enter a valid administrator email').max(160),
  password: z
    .string()
    .min(8, 'Administrator password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email().max(160).optional(),
  password: z.string().min(1, 'Password is required').max(128),
});

export const ADMIN_ROLES = ['Super Admin', 'Admin', 'Editor', 'Moderator'] as const;

export const adminCreateSchema = z.object({
  email: z.string().trim().email('Valid administrator email is required').max(160),
  role: z.enum(ADMIN_ROLES).default('Admin'),
  password: z
    .string()
    .min(8, 'Administrator password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const adminUpdateSchema = z.object({
  email: z.string().trim().email('Valid administrator email is required').max(160),
  role: z.enum(ADMIN_ROLES),
  password: z
    .string()
    .max(128, 'Password is too long')
    .refine((val) => val.length === 0 || val.length >= 8, {
      message: 'New password must be at least 8 characters',
    })
    .optional(),
});

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,59}$/;

export const toolInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => SLUG_PATTERN.test(v), {
      message: 'Slug must be 2–60 lowercase letters, numbers, or hyphens',
    }),
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(140),
  category: z.string().trim().min(2, 'Category is required').max(80),
  sectionName: z.string().trim().max(80).optional().default('All Tools'),
  description: z.string().trim().max(500).optional().default(''),
  icon: z.string().trim().min(1).max(40).optional().default('wrench'),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a valid 6-digit hex color')
    .optional()
    .default('#4f46e5'),
  badge: z.string().trim().max(30).optional().default(''),
  toolType: z.enum(['builtin', 'external']).default('builtin'),
  externalUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('')
    .refine((v) => v === '' || isSafeImageUrl(v), {
      message: 'External URL must be a valid http(s) or relative path URL',
    }),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
}).refine((tool) => tool.toolType !== 'external' || tool.externalUrl.trim() !== '', {
  message: 'External tools require a URL',
  path: ['externalUrl'],
});

export const toolAccessLoginSchema = z.object({
  username: z.string().trim().min(1, 'ইউজারনেম দিন').max(100),
  password: z.string().min(1, 'পাসওয়ার্ড দিন').max(128),
});

export const toolAccessUserCreateSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, 'ইউজারনেম কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(100, 'ইউজারনেম সর্বোচ্চ ১০০ অক্ষরের হতে পারবে'),
  password: z
    .string()
    .min(4, 'পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে')
    .max(128, 'পাসওয়ার্ড অনেক বড়'),
  isActive: z.boolean().optional().default(true),
  notes: z.string().trim().max(255).optional().default(''),
});

export const toolAccessUserUpdateSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, 'ইউজারনেম কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(100, 'ইউজারনেম সর্বোচ্চ ১০০ অক্ষরের হতে পারবে'),
  password: z
    .string()
    .max(128, 'পাসওয়ার্ড অনেক বড়')
    .refine((val) => val.length === 0 || val.length >= 4, {
      message: 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে',
    })
    .optional(),
  isActive: z.boolean().default(true),
  notes: z.string().trim().max(255).optional().default(''),
});

export const onlineServiceInputSchema = z.object({
  title: z.string().trim().min(2, 'শিরোনাম কমপক্ষে ২ অক্ষরের হতে হবে').max(160),
  category: z.string().trim().min(2, 'ক্যাটাগরি দিন').max(80),
  url: z
    .string()
    .trim()
    .min(8, 'সঠিক ওয়েবসাইট লিঙ্ক দিন')
    .max(500)
    .refine((v) => /^https?:\/\//i.test(v), {
      message: 'লিংকটি অবশ্যই http:// অথবা https:// দিয়ে শুরু হতে হবে',
    }),
  description: z.string().trim().max(400).optional().default(''),
  icon: z.string().trim().min(1).max(40).optional().default('globe'),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a valid 6-digit hex color')
    .optional()
    .default('#0f766e'),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  isPublished: z.boolean().default(true),
});

export type ServiceInput = z.infer<typeof serviceInputSchema>;
export type TopicInput = z.infer<typeof topicInputSchema>;
export type CertificateInput = z.infer<typeof certificateInputSchema>;
export type SettingsInput = z.infer<typeof settingsInputSchema>;
export type AboutPageInput = z.infer<typeof aboutPageInputSchema>;
export type AboutTeamMemberInput = z.infer<typeof aboutTeamMemberSchema>;
export type JobCircularInput = z.infer<typeof jobCircularSchema>;
export type ToolInput = z.infer<typeof toolInputSchema>;
export type OnlineServiceInput = z.infer<typeof onlineServiceInputSchema>;
export type ToolAccessUserCreateInput = z.infer<typeof toolAccessUserCreateSchema>;
export type ToolAccessUserUpdateInput = z.infer<typeof toolAccessUserUpdateSchema>;
export type AdminCreateInput = z.infer<typeof adminCreateSchema>;
export type AdminUpdateInput = z.infer<typeof adminUpdateSchema>;
