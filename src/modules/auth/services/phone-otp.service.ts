import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { Model } from 'mongoose';
import { UsersRepository } from '../../users/users.repository.js';
import { AuthPhoneOtp, type AuthPhoneOtpDocument } from '../schemas/phone-otp.schema.js';

const OTP_TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;

@Injectable()
export class PhoneOtpService {
  private readonly logger = new Logger(PhoneOtpService.name);

  constructor(
    @InjectModel(AuthPhoneOtp.name)
    private readonly otpModel: Model<AuthPhoneOtpDocument>,
    private readonly usersRepository: UsersRepository,
    private readonly config: ConfigService,
  ) {}

  async send(userId: string, phone: string): Promise<Date> {
    const user = await this.usersRepository.findByPhone(phone);
    if (!user || user.id !== userId) {
      throw new BadRequestException('Phone number is not available for verification');
    }
    if (user.phoneVerified) throw new BadRequestException('Phone number is already verified');

    return this.issue(phone, userId);
  }

  /** Sends a sign-in code only to verified accounts; the endpoint stays generic for unknown numbers. */
  async sendForSignIn(phone: string): Promise<void> {
    const user = await this.usersRepository.findByPhone(phone);
    if (user?.phoneVerified && user.isActive && this.isCustomer(user.roles)) {
      await this.issue(phone, user.id);
    }
  }

  async verify(phone: string, code: string): Promise<boolean> {
    const userId = await this.consume(phone, code);
    const verified = await this.usersRepository.markPhoneVerified(userId, phone);
    return verified;
  }

  async verifyForSignIn(phone: string, code: string) {
    const userId = await this.consume(phone, code);
    const user = await this.usersRepository.findByPhone(phone);
    if (!user || user.id !== userId || !user.phoneVerified || !user.isActive || !this.isCustomer(user.roles)) {
      throw new BadRequestException('Invalid or expired phone verification code');
    }
    await this.usersRepository.updateLastLogin(user.id);
    return user;
  }

  private isCustomer(roles: string[]): boolean {
    return roles.includes('customer') && !roles.includes('staff') && !roles.includes('admin');
  }

  private async issue(phone: string, userId: string): Promise<Date> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);
    await this.otpModel.findOneAndUpdate(
      { phone },
      { userId, codeHash: this.hash(code), expiresAt, attempts: 0 },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec();
    await this.deliver(phone, code);
    return expiresAt;
  }

  private async consume(phone: string, code: string): Promise<string> {
    const record = await this.otpModel.findOne({ phone }).exec();
    if (!record || record.expiresAt.getTime() <= Date.now() || record.attempts >= MAX_ATTEMPTS) {
      throw new BadRequestException('Invalid or expired phone verification code');
    }
    const expected = Buffer.from(record.codeHash, 'hex');
    const actual = Buffer.from(this.hash(code), 'hex');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      await this.otpModel.updateOne({ _id: record._id }, { $inc: { attempts: 1 } }).exec();
      throw new BadRequestException('Invalid or expired phone verification code');
    }
    await this.otpModel.deleteOne({ _id: record._id }).exec();
    return record.userId;
  }

  private hash(code: string): string {
    const secret = this.config.getOrThrow<string>('auth.jwtSecret');
    return createHmac('sha256', secret).update(code).digest('hex');
  }

  private async deliver(phone: string, code: string): Promise<void> {
    const accountSid = this.config.get<string>('sms.twilioAccountSid');
    const authToken = this.config.get<string>('sms.twilioAuthToken');
    const from = this.config.get<string>('sms.twilioFrom');
    if (!accountSid || !authToken || !from) {
    if (this.config.get<string>('app.environment') === 'production') {
        throw new Error('Twilio SMS configuration is required in production');
      }
      this.logger.warn(`Development OTP for ${phone}: ${code}`);
      return;
    }

    const body = new URLSearchParams({
      To: phone,
      From: from,
      Body: `Your PLS verification code is ${code}. It expires in 5 minutes.`,
    });
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    if (!response.ok) {
      this.logger.error(`Twilio rejected OTP delivery (${response.status})`);
      throw new Error('Could not send verification SMS');
    }
  }
}
