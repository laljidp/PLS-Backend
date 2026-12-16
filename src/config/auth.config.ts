import { registerAs } from '@nestjs/config';

export const authConfig = registerAs('auth', () => ({
  jwtSecret: process.env.JWT_SECRET!,
  jwtIssuer: process.env.JWT_ISSUER ?? 'pls-clothing-api',
  jwtAudience: process.env.JWT_AUDIENCE ?? 'pls-clothing-clients',
  totpEncryptionKey: process.env.TOTP_ENCRYPTION_KEY!,
  appUrl: process.env.APP_URL ?? 'http://localhost:8000',
}));

export const smsConfig = registerAs('sms', () => ({
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
  twilioFrom: process.env.TWILIO_FROM_NUMBER,
}));
