import { ConflictException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import type { AuthUser } from '../../users/user.interface.js';
import { UsersRepository } from '../../users/users.repository.js';
import type { SignUpDto } from '../auth.schemas.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register(input: SignUpDto): Promise<AuthUser> {
    const existing = await this.usersRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    const existingPhone = await this.usersRepository.findByPhone(input.phone);
    if (existingPhone) {
      throw new ConflictException('Phone number already registered');
    }
    const passwordHash = await this.passwordHasher.hash(input.password);
    return this.usersRepository.create({
      email: input.email,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
      passwordHash,
    });
  }

  /**
   * Verifies email + password in constant-ish time (dummy scrypt hash when
   * account is missing) and transparently upgrades legacy hash costs.
   */
  async verify(email: string, password: string): Promise<AuthUser | null> {
    const found = await this.usersRepository.findCredentials(email);
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found?.passwordHash) {
      return null;
    }
    if (!found.user.phoneVerified) {
      return null;
    }

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      const upgraded = await this.passwordHasher.hash(password);
      await this.usersRepository.updatePasswordHash(found.user.id, upgraded);
    }

    await this.usersRepository.updateLastLogin(found.user.id);
    return found.user;
  }
}
