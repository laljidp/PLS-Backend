import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
} from '@nestjs/common';
import {
  PasswordResetService,
  Public,
  SignInService,
} from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { UsersRepository } from '../../users/users.repository.js';
import { PhoneOtpService } from '../services/phone-otp.service.js';
import {
  emailSchema,
  resetPasswordSchema,
  verifyPhoneSchema,
  type EmailDto,
  type ResetPasswordDto,
  type VerifyPhoneDto,
} from '../auth.schemas.js';

@Controller('auth')
export class AccountRecoveryController {
  constructor(
    private readonly passwordResetService: PasswordResetService,
    private readonly phoneOtpService: PhoneOtpService,
    private readonly usersRepository: UsersRepository,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('phone/otp')
  @HttpCode(202)
  async resendPhoneOtp(@Body({ schema: verifyPhoneSchema.pick({ phone: true }) }) body: { phone: string }) {
    const user = await this.usersRepository.findByPhone(body.phone);
    if (user && !user.phoneVerified) {
      await this.phoneOtpService.send(user.id, body.phone);
    }
    return { accepted: true, message: 'If the phone number needs verification, a code has been sent.' };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('phone/verify')
  @HttpCode(200)
  async verifyPhone(@Body({ schema: verifyPhoneSchema }) body: VerifyPhoneDto) {
    const verified = await this.phoneOtpService.verify(body.phone, body.code);
    if (!verified) {
      throw new BadRequestException('Invalid or expired phone verification code');
    }
    const user = await this.usersRepository.findByPhone(body.phone);
    if (!user) throw new BadRequestException('Phone number is not available');
    const { session } = await this.signInService.signIn(user.id, { method: 'password' });
    return { verified: true, user: session.mfa === 'pending' ? undefined : user, mfaRequired: session.mfa === 'pending' };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('password/forgot')
  @HttpCode(202)
  forgotPassword(@Body({ schema: emailSchema }) body: EmailDto) {
    this.passwordResetService.request(body.email);
    return {
      message: 'If an account with that email exists, a reset link has been sent.',
    };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('password/reset')
  @HttpCode(200)
  async resetPassword(
    @Body({ schema: resetPasswordSchema }) body: ResetPasswordDto,
  ) {
    const result = await this.passwordResetService.reset(
      body.token,
      body.password,
    );
    if (!result) {
      throw new BadRequestException('Invalid or expired password reset token');
    }
    return { reset: true };
  }
}
