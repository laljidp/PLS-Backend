import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  CurrentSession,
  CurrentUser,
  Public,
  SessionService,
  SignInService,
  type SessionRecord,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import {
  signInSchema,
  signUpSchema,
  type SignInDto,
  type SignUpDto,
} from '../auth.schemas.js';
import { CredentialsService } from '../services/credentials.service.js';
import { PhoneOtpService } from '../services/phone-otp.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly signInService: SignInService,
    private readonly sessionService: SessionService,
    private readonly phoneOtpService: PhoneOtpService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('sign-up')
  async signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
    const user = await this.credentialsService.register(body);
    const expiresAt = await this.phoneOtpService.send(user.id, user.phone!);
    return { phoneVerificationRequired: true, phone: user.phone, expiresAt };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body({ schema: signInSchema }) body: SignInDto) {
    const user = await this.credentialsService.verify(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const { session } = await this.signInService.signIn(user.id, {
      method: 'password',
    });
    return {
      user: session.mfa === 'pending' ? undefined : user,
      mfaRequired: session.mfa === 'pending',
    };
  }

  @Can.Anyone()
  @Post('sign-out')
  @HttpCode(200)
  async signOut() {
    await this.signInService.signOut();
    return { signedOut: true };
  }

  @Can.Anyone()
  @Post('sign-out-everywhere')
  @HttpCode(200)
  async signOutEverywhere(@CurrentUser('id') userId: string) {
    await this.signInService.signOutEverywhere(userId);
    return { signedOutEverywhere: true };
  }

  @Can.Anyone()
  @Get('sessions')
  async listSessions(
    @CurrentUser('id') userId: string,
    @CurrentSession() currentSession?: SessionRecord,
  ) {
    const sessions = await this.sessionService.list(userId);
    return sessions.map((session) => ({
      id: session.id,
      createdAt: session.createdAt,
      lastActiveAt: session.lastActiveAt,
      expiresAt: session.expiresAt,
      mfa: session.mfa,
      metadata: session.metadata,
      current: currentSession?.id === session.id,
    }));
  }

  @Can.Anyone()
  @Delete('sessions/:id')
  async revokeSession(
    @CurrentUser('id') userId: string,
    @Param('id') sessionId: string,
  ) {
    const revoked = await this.sessionService.revoke(sessionId, { userId });
    if (!revoked) {
      throw new NotFoundException('Session not found');
    }
    return { revoked: true };
  }
}
