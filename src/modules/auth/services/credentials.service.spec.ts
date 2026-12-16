import { ConflictException } from '@nestjs/common';
import type { PasswordHasher } from '@nestjs/authentication';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../users/user.interface.js';
import type { UsersRepository } from '../../users/users.repository.js';
import { CredentialsService } from './credentials.service.js';

const mockUser: AuthUser = {
  id: '507f1f77bcf86cd799439011',
  email: 'alice@example.com',
  firstName: 'Alice',
  lastName: 'Doe',
  phone: '+14155550123',
  emailVerified: false,
  phoneVerified: true,
  isActive: true,
  roles: ['customer'],
  addresses: [],
};

describe('CredentialsService', () => {
  let service: CredentialsService;
  let usersRepository: {
    findByEmail: ReturnType<typeof vi.fn>;
    findByPhone: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    findCredentials: ReturnType<typeof vi.fn>;
    updatePasswordHash: ReturnType<typeof vi.fn>;
    updateLastLogin: ReturnType<typeof vi.fn>;
  };
  let passwordHasher: {
    hash: ReturnType<typeof vi.fn>;
    verify: ReturnType<typeof vi.fn>;
    needsRehash: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    usersRepository = {
      findByEmail: vi.fn(),
      findByPhone: vi.fn(),
      create: vi.fn(),
      findCredentials: vi.fn(),
      updatePasswordHash: vi.fn(),
      updateLastLogin: vi.fn(),
    };
    passwordHasher = {
      hash: vi.fn(),
      verify: vi.fn(),
      needsRehash: vi.fn().mockReturnValue(false),
    };
    service = new CredentialsService(
      usersRepository as unknown as UsersRepository,
      passwordHasher as unknown as PasswordHasher,
    );
  });

  it('registers a new user with a hashed password', async () => {
    usersRepository.findByEmail.mockResolvedValue(null);
    usersRepository.findByPhone.mockResolvedValue(null);
    passwordHasher.hash.mockResolvedValue('$scrypt$hashed');
    usersRepository.create.mockResolvedValue(mockUser);

    const created = await service.register({
      email: 'alice@example.com',
      password: 'StrongPassword!123',
      firstName: 'Alice',
      lastName: 'Doe',
      phone: '+14155550123',
    });

    expect(created).toEqual(mockUser);
    expect(passwordHasher.hash).toHaveBeenCalledWith('StrongPassword!123');
    expect(usersRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'alice@example.com',
        phone: '+14155550123',
        passwordHash: '$scrypt$hashed',
      }),
    );
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    usersRepository.findByEmail.mockResolvedValue(mockUser);

    await expect(
      service.register({
        email: 'alice@example.com',
        phone: '+14155550123',
        password: 'StrongPassword!123',
        firstName: 'Alice',
        lastName: 'Doe',
      }),
    ).rejects.toThrow(ConflictException);
    expect(passwordHasher.hash).not.toHaveBeenCalled();
  });

  it('verifies valid credentials and upgrades outdated hashes', async () => {
    usersRepository.findCredentials.mockResolvedValue({
      user: mockUser,
      passwordHash: '$scrypt$old',
    });
    passwordHasher.verify.mockResolvedValue(true);
    passwordHasher.needsRehash.mockReturnValue(true);
    passwordHasher.hash.mockResolvedValue('$scrypt$new');

    const verified = await service.verify(
      'alice@example.com',
      'StrongPassword!123',
    );

    expect(verified).toEqual(mockUser);
    expect(usersRepository.updatePasswordHash).toHaveBeenCalledWith(
      mockUser.id,
      '$scrypt$new',
    );
    expect(usersRepository.updateLastLogin).toHaveBeenCalledWith(mockUser.id);
  });

  it('returns null when password verification fails', async () => {
    usersRepository.findCredentials.mockResolvedValue(null);
    passwordHasher.verify.mockResolvedValue(false);

    const verified = await service.verify('missing@example.com', 'wrong');

    expect(verified).toBeNull();
    expect(passwordHasher.verify).toHaveBeenCalledWith('wrong', undefined);
    expect(usersRepository.updateLastLogin).not.toHaveBeenCalled();
  });
});
