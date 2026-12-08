import {
  Body,
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import {
  refreshTokenSchema,
  tokenRequestSchema,
  type RefreshTokenDto,
  type TokenRequestDto,
} from '../auth.schemas.js';
import { CredentialsService } from '../services/credentials.service.js';

@Public()
@Controller('auth/token')
export class TokensController {
  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly tokenService: TokenService,
  ) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  @HttpCode(200)
  async issue(@Body({ schema: tokenRequestSchema }) body: TokenRequestDto) {
    const user = await this.credentialsService.verify(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.tokenService.issue(user.id, {
      method: 'password',
      claims: { amr: ['pwd'] },
      secondFactor: body.code ? { code: body.code } : undefined,
    });
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body({ schema: refreshTokenSchema }) body: RefreshTokenDto) {
    return this.tokenService.refresh(body.refreshToken);
  }

  @Post('revoke')
  @HttpCode(200)
  async revoke(@Body({ schema: refreshTokenSchema }) body: RefreshTokenDto) {
    const revoked = await this.tokenService.revoke(body.refreshToken);
    return { revoked };
  }
}
