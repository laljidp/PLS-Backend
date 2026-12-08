import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { AuthUser } from '../../users/user.interface.js';
import { UsersRepository } from '../../users/users.repository.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly usersRepository: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: 'pls-clothing' });
    registry.registerProvider(this, { order: 1 });
  }

  validate({ sub }: JwtClaims): Promise<AuthUser | null> {
    return sub ? this.usersRepository.findById(sub) : Promise.resolve(null);
  }
}
