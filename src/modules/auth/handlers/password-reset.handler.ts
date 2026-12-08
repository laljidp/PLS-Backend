import { Injectable, Logger } from '@nestjs/common';
import {
  AuthenticationRegistry,
  PasswordResetHandler,
  type PasswordResetAccount,
  type PasswordResetLink,
} from '@nestjs/authentication';
import { UsersRepository } from '../../users/users.repository.js';

@Injectable()
export class AuthPasswordResetHandler extends PasswordResetHandler {
  private readonly logger = new Logger(AuthPasswordResetHandler.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  async findUser(email: string): Promise<PasswordResetAccount | null> {
    const found = await this.usersRepository.findCredentials(email);
    if (!found) {
      return null;
    }
    return {
      id: found.user.id,
      email: found.user.email,
      passwordHash: found.passwordHash,
    };
  }

  async send(link: PasswordResetLink): Promise<void> {
    // Wire your SMTP / @nestjs/mail transport here in production.
    this.logger.log(
      `[Password Reset] To=${link.email} expires=${link.expiresAt.toISOString()} url=${link.url}`,
    );
  }

  updatePassword(userId: string, passwordHash: string): Promise<void> {
    return this.usersRepository.updatePasswordHash(userId, passwordHash);
  }
}
