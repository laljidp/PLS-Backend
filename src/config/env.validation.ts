import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8000),
  MONGO_DB_URL: z.string().min(1, 'MONGO_DB_URL is required'),
  MONGO_DB_NAME: z.string().min(1).default('pls_clothing'),
  APP_URL: z.url().default('http://localhost:8000'),
  TRUSTED_ORIGINS: z.string().optional().default(''),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_ISSUER: z.string().min(1).default('pls-clothing-api'),
  JWT_AUDIENCE: z.string().min(1).default('pls-clothing-clients'),
  TOTP_ENCRYPTION_KEY: z.string().min(32, 'TOTP_ENCRYPTION_KEY must be at least 32 characters'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Environment validation failed: ${formatted}`);
  }
  return result.data;
}
