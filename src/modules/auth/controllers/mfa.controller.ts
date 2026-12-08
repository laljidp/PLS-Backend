import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  Authenticate,
  CurrentUser,
  MfaService,
  Public,
  SignInService,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import type { AuthUser } from '../../users/user.interface.js';
import {
  mfaCodeSchema,
  mfaVerifySchema,
  type MfaCodeDto,
  type MfaVerifyDto,
} from '../auth.schemas.js';

@Controller('auth/mfa')
export class MfaController {
  constructor(
    private readonly mfaService: MfaService,
    private readonly signInService: SignInService,
  ) {}

  @Can.Anyone()
  @Post('enroll')
  enroll(@CurrentUser() user: AuthUser) {
    return this.mfaService.enroll(user.id, user.email);
  }

  @Can.Anyone()
  @Authenticate({ mfa: true })
  @Post('replace')
  replace(@CurrentUser() user: AuthUser) {
    return this.mfaService.enroll(user.id, user.email, { replace: true });
  }

  @Can.Anyone()
  @Post('confirm')
  @HttpCode(200)
  async confirm(
    @CurrentUser('id') userId: string,
    @Body({ schema: mfaCodeSchema }) body: MfaCodeDto,
  ) {
    const confirmed = await this.signInService.confirmMfa(userId, body.code);
    if (!confirmed) {
      throw new UnauthorizedException('Invalid verification code');
    }
    const recoveryCodes = await this.mfaService.generateRecoveryCodes(userId);
    return { confirmed: true, recoveryCodes };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('verify')
  @HttpCode(200)
  async verify(@Body({ schema: mfaVerifySchema }) body: MfaVerifyDto) {
    const issued = await this.signInService.completeMfa({
      code: body.code,
      recoveryCode: body.recoveryCode,
    });
    if (!issued) {
      throw new UnauthorizedException('Invalid code');
    }
    return { mfa: issued.session.mfa };
  }

  @Can.Anyone()
  @Authenticate({ mfa: true })
  @Post('recovery-codes')
  async regenerateRecoveryCodes(@CurrentUser('id') userId: string) {
    const recoveryCodes = await this.mfaService.generateRecoveryCodes(userId);
    return { recoveryCodes };
  }

  @Can.Anyone()
  @Authenticate({ mfa: true })
  @Delete()
  async disable(@CurrentUser('id') userId: string) {
    await this.mfaService.disable(userId);
    return { disabled: true };
  }
}
