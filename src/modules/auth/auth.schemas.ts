import { z } from 'zod';

/**
 * Strong password policy:
 * - 12 to 128 characters
 * - At least one lowercase letter, uppercase letter, digit, and symbol
 */
export const strongPasswordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters long')
  .max(128, 'Password must be at most 128 characters long')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/\d/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

export const signUpSchema = z.object({
  email: z.email(),
  password: strongPasswordSchema,
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, 'Phone must be in E.164 format'),
});
export type SignUpDto = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});
export type SignInDto = z.infer<typeof signInSchema>;

export const verifyPhoneSchema = z.object({
  phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/),
  code: z.string().trim().regex(/^\d{6}$/),
});
export type VerifyPhoneDto = z.infer<typeof verifyPhoneSchema>;

export const tokenRequestSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
  code: z.string().trim().min(6).max(32).optional(),
});
export type TokenRequestDto = z.infer<typeof tokenRequestSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});
export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;

export const emailSchema = z.object({
  email: z.email(),
});
export type EmailDto = z.infer<typeof emailSchema>;

export const verifyEmailSchema = z.object({
  token: z.string().min(1),
});
export type VerifyEmailDto = z.infer<typeof verifyEmailSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: strongPasswordSchema,
});
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;

export const mfaCodeSchema = z.object({
  code: z.string().trim().min(6).max(16),
});
export type MfaCodeDto = z.infer<typeof mfaCodeSchema>;

export const mfaVerifySchema = z
  .object({
    code: z.string().trim().min(6).max(16).optional(),
    recoveryCode: z.string().trim().min(6).max(64).optional(),
  })
  .refine((data) => Boolean(data.code || data.recoveryCode), {
    message: 'Either code or recoveryCode must be provided',
  });
export type MfaVerifyDto = z.infer<typeof mfaVerifySchema>;
