import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  Authenticate,
  CurrentUser,
  EmailVerificationService,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import { objectIdSchema } from '../../common/dto/pagination-query.dto.js';
import type { AuthUser } from './user.interface.js';
import { UserPolicy } from './user.policy.js';
import { UsersRepository } from './users.repository.js';

const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  phone: z.string().trim().min(6).max(30).optional(),
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(50),
  fullName: z.string().trim().min(1).max(120),
  line1: z.string().trim().min(1).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  postalCode: z.string().trim().min(2).max(20),
  country: z.string().trim().length(2).toUpperCase(),
  phone: z.string().trim().min(6).max(30),
  isDefault: z.boolean().optional(),
});

const changeEmailSchema = z.object({
  email: z.email(),
});

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  @Can(UserPolicy, 'viewSelf')
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Can(UserPolicy, 'updateSelf')
  @Patch('me')
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body({ schema: updateProfileSchema }) body: z.infer<typeof updateProfileSchema>,
  ) {
    const updated = await this.usersRepository.updateProfile(userId, body);
    if (!updated) {
      throw new NotFoundException('User not found');
    }
    return updated;
  }

  @Can(UserPolicy, 'updateSelf')
  @Post('me/addresses')
  async addAddress(
    @CurrentUser('id') userId: string,
    @Body({ schema: addressSchema }) body: z.infer<typeof addressSchema>,
  ) {
    const updated = await this.usersRepository.addAddress(userId, body);
    if (!updated) {
      throw new NotFoundException('User not found');
    }
    return updated.addresses;
  }

  @Can(UserPolicy, 'updateSelf')
  @Delete('me/addresses/:addressId')
  async removeAddress(
    @CurrentUser('id') userId: string,
    @Param('addressId', { schema: objectIdSchema }) addressId: string,
  ) {
    const updated = await this.usersRepository.removeAddress(userId, addressId);
    if (!updated) {
      throw new NotFoundException('User not found');
    }
    return updated.addresses;
  }

  /** Step-up MFA required to change account recovery email. */
  @Can(UserPolicy, 'updateSelf')
  @Authenticate({ mfa: true })
  @Patch('me/email')
  async changeEmail(
    @CurrentUser('id') userId: string,
    @Body({ schema: changeEmailSchema }) body: z.infer<typeof changeEmailSchema>,
  ) {
    if (await this.usersRepository.findByEmail(body.email)) {
      throw new ConflictException('Email already registered');
    }
    const updated = await this.usersRepository.updateEmail(userId, body.email);
    if (!updated) {
      throw new NotFoundException('User not found');
    }
    await this.emailVerificationService.send({
      id: updated.id,
      email: updated.email,
    });
    return updated;
  }
}
