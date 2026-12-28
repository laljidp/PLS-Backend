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
    if (!found || !this.canUsePassword(found.user.roles)) {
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

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    const user = await this.usersRepository.findById(userId);
    if (!user || !this.canUsePassword(user.roles)) return;
    await this.usersRepository.updatePasswordHash(userId, passwordHash);
  }

  private canUsePassword(roles: string[]): boolean {
    return roles.includes('staff') || roles.includes('admin');
  }
}
