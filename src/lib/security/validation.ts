import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  role: z
    .enum(['engineer', 'contractor', 'project_manager', 'architect', 'homeowner'])
    .default('engineer'),
  company: z.string().trim().max(120).optional().default(''),
  location: z.string().trim().max(120).optional().default('Kochi, Kerala'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

export const projectSchema = z.object({
  name: z.string().trim().min(2, 'Project name is required').max(140),
  location: z.string().trim().min(2, 'Location is required').max(120),
  buildingType: z.string().trim().min(2).max(80),
  status: z.enum(['PLANNING', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED']).default('PLANNING'),
  budgetInr: z.number().min(0).max(1e11),
  spentInr: z.number().min(0).max(1e11).optional().default(0),
  progressPercent: z.number().int().min(0).max(100).optional().default(0),
  builtUpAreaSqft: z.number().min(0).max(1e7).optional().default(2400),
  floors: z.number().int().min(1).max(120).optional().default(2),
  startDate: z.string().optional().default(''),
  targetEndDate: z.string().optional().default(''),
  description: z.string().max(1500).optional().default(''),
});

export const taskSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  phase: z.string().trim().max(80).default('Execution'),
  status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).default('TODO'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  assigneeName: z.string().trim().max(100).optional().default(''),
  dueDate: z.string().optional().default(''),
  isMilestone: z.boolean().optional().default(false),
});

export const expenseSchema = z.object({
  projectId: z.string().min(1),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(2).max(240),
  amountInr: z.number().positive('Amount must be positive').max(1e10),
  vendorName: z.string().trim().max(120).optional().default(''),
  expenseDate: z.string().min(4),
});

export const quotationSchema = z.object({
  materialCode: z.string().min(1),
  supplierName: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  quotedPrice: z.number().positive('Quoted price must be positive').max(1e8),
  unit: z.string().trim().min(1).max(40),
  notes: z.string().max(400).optional().default(''),
});

export const supplierSchema = z.object({
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  categories: z.string().trim().min(2).max(200),
  phone: z.string().trim().max(40).optional().default(''),
  email: z.string().trim().email().or(z.literal('')).optional().default(''),
  rating: z.number().min(1).max(5).optional().default(4.5),
  reliabilityScore: z.number().int().min(1).max(100).optional().default(90),
});

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageBuffer(
  buffer: Buffer,
  mimeType: string
): { valid: boolean; ext: string; error?: string } {
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    return { valid: false, ext: '', error: 'Unsupported file type. Only JPEG, PNG, and WEBP images are allowed.' };
  }
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    return { valid: false, ext: '', error: 'File size must be between 1 byte and 5 MB.' };
  }

  // Magic byte verification
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (mimeType === 'image/jpeg' && !isJpeg) {
    return { valid: false, ext: '', error: 'File content does not match JPEG signature.' };
  }
  if (mimeType === 'image/png' && !isPng) {
    return { valid: false, ext: '', error: 'File content does not match PNG signature.' };
  }
  if (mimeType === 'image/webp' && !isWebp) {
    return { valid: false, ext: '', error: 'File content does not match WEBP signature.' };
  }

  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  return { valid: true, ext };
}
