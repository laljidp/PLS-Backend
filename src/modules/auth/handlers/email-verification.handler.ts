import { Injectable, Logger } from '@nestjs/common';
import {
  AuthenticationRegistry,
  EmailVerificationHandler,
  type EmailVerificationLink,
} from '@nestjs/authentication';
import { UsersRepository } from '../../users/users.repository.js';

@Injectable()
export class AuthEmailVerificationHandler extends EmailVerificationHandler {
  private readonly logger = new Logger(AuthEmailVerificationHandler.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('emailVerification', this);
  }

  async send(link: EmailVerificationLink): Promise<void> {
    // Wire your SMTP / @nestjs/mail transport here in production.
    this.logger.log(
      `[Email Verification] To=${link.email} expires=${link.expiresAt.toISOString()} url=${link.url}`,
    );
  }

  markVerified(userId: string, email: string): Promise<boolean> {
    return this.usersRepository.markEmailVerified(userId, email);
  }
}
