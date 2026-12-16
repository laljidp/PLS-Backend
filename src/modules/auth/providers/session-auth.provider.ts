import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import type { AuthUser } from '../../users/user.interface.js';
import { UsersRepository } from '../../users/users.repository.js';

@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<AuthUser> {
  constructor(
    private readonly usersRepository: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 0 });
  }

  async validate(session: SessionRecord): Promise<AuthUser | null> {
    const user = await this.usersRepository.findById(session.userId);
    return user?.phoneVerified ? user : null;
  }
}
