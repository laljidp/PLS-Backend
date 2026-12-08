import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
} from '@nestjs/common';
import {
  CurrentUser,
  EmailVerificationService,
  PasswordResetService,
  Public,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import type { AuthUser } from '../../users/user.interface.js';
import {
  emailSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  type EmailDto,
  type ResetPasswordDto,
  type VerifyEmailDto,
} from '../auth.schemas.js';

@Controller('auth')
export class AccountRecoveryController {
  constructor(
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  @Can.Anyone()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('email/verification')
  @HttpCode(202)
  async resendVerification(@CurrentUser() user: AuthUser) {
    if (user.emailVerified) {
      return { alreadyVerified: true };
    }
    const { expiresAt } = await this.emailVerificationService.send({
      id: user.id,
      email: user.email,
    });
    return { sent: true, expiresAt };
  }

  @Public()
  @Post('email/verify')
  @HttpCode(200)
  async verifyEmail(@Body({ schema: verifyEmailSchema }) body: VerifyEmailDto) {
    const verified = await this.emailVerificationService.verify(body.token);
    if (!verified) {
      throw new BadRequestException('Invalid or expired verification token');
    }
    return { verified: true, email: verified.email };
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
