import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, type UserAddress, type UserDocument } from './schemas/user.schema.js';
import type { AuthUser, UserAddressView } from './user.interface.js';

export const normalizeEmail = (email: string): string =>
  email.trim().normalize('NFC').toLowerCase();

function toAddressView(addr: UserAddress): UserAddressView {
  return {
    id: addr._id ? addr._id.toString() : '',
    label: addr.label,
    fullName: addr.fullName,
    line1: addr.line1,
    line2: addr.line2,
    city: addr.city,
    state: addr.state,
    postalCode: addr.postalCode,
    country: addr.country,
    phone: addr.phone,
    isDefault: addr.isDefault,
  };
}

function toAuthUser(doc: UserDocument): AuthUser {
  return {
    id: doc._id.toString(),
    email: doc.email,
    firstName: doc.firstName,
    lastName: doc.lastName,
    phone: doc.phone,
    phoneVerified: doc.phoneVerified ?? false,
    emailVerified: doc.emailVerified,
    isActive: doc.isActive,
    roles: [...doc.roles],
    addresses: (doc.addresses ?? []).map(toAddressView),
  };
}

export interface CreateUserInput {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  phoneVerified?: boolean;
  passwordHash: string | null;
  emailVerified?: boolean;
}

export interface AddAddressInput {
  label: string;
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault?: boolean;
}

@Injectable()
export class UsersRepository {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async create(input: CreateUserInput): Promise<AuthUser> {
    const created = await this.userModel.create({
      email: normalizeEmail(input.email),
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      phone: input.phone?.trim(),
      phoneVerified: input.phoneVerified ?? false,
      passwordHash: input.passwordHash,
      emailVerified: input.emailVerified ?? false,
      roles: ['customer'],
      isActive: true,
    });
    return toAuthUser(created);
  }

  async findById(id: string): Promise<AuthUser | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    const doc = await this.userModel.findOne({ _id: id, isActive: true }).exec();
    return doc ? toAuthUser(doc) : null;
  }

  async findByEmail(email: string): Promise<AuthUser | null> {
    const doc = await this.userModel
      .findOne({ email: normalizeEmail(email) })
      .exec();
    return doc ? toAuthUser(doc) : null;
  }

  async findByPhone(phone: string): Promise<AuthUser | null> {
    const doc = await this.userModel.findOne({ phone }).exec();
    return doc ? toAuthUser(doc) : null;
  }

  async markPhoneVerified(id: string, phone: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) return false;
    const res = await this.userModel
      .updateOne({ _id: id, phone }, { $set: { phoneVerified: true } })
      .exec();
    return res.matchedCount === 1;
  }

  /** Used exclusively for credential verification during sign-in & password reset. */
  async findCredentials(
    email: string,
  ): Promise<{ user: AuthUser; passwordHash: string | null } | null> {
    const doc = await this.userModel
      .findOne({ email: normalizeEmail(email), isActive: true })
      .select('+passwordHash')
      .exec();
    if (!doc) {
      return null;
    }
    return {
      user: toAuthUser(doc),
      passwordHash: doc.passwordHash ?? null,
    };
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.userModel
      .updateOne({ _id: id }, { $set: { passwordHash } })
      .exec();
  }

  async markEmailVerified(id: string, email: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) {
      return false;
    }
    const res = await this.userModel
      .updateOne(
        { _id: id, email: normalizeEmail(email) },
        { $set: { emailVerified: true } },
      )
      .exec();
    return res.matchedCount === 1;
  }

  async updateEmail(id: string, email: string): Promise<AuthUser | null> {
    const doc = await this.userModel
      .findByIdAndUpdate(
        id,
        { $set: { email: normalizeEmail(email), emailVerified: false } },
        { new: true },
      )
      .exec();
    return doc ? toAuthUser(doc) : null;
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.userModel
      .updateOne({ _id: id }, { $set: { lastLoginAt: new Date() } })
      .exec();
  }

  async updateProfile(
    id: string,
    input: { firstName?: string; lastName?: string; phone?: string },
  ): Promise<AuthUser | null> {
    const update: Record<string, unknown> = {};
    if (input.firstName !== undefined) update.firstName = input.firstName.trim();
    if (input.lastName !== undefined) update.lastName = input.lastName.trim();
    if (input.phone !== undefined) {
      update.phone = input.phone.trim();
      update.phoneVerified = false;
    }

    const doc = await this.userModel
      .findByIdAndUpdate(id, { $set: update }, { new: true })
      .exec();
    return doc ? toAuthUser(doc) : null;
  }

  async addAddress(id: string, address: AddAddressInput): Promise<AuthUser | null> {
    if (address.isDefault) {
      await this.userModel
        .updateOne({ _id: id }, { $set: { 'addresses.$[].isDefault': false } })
        .exec();
    }
    const doc = await this.userModel
      .findByIdAndUpdate(
        id,
        { $push: { addresses: { ...address, isDefault: address.isDefault ?? false } } },
        { new: true },
      )
      .exec();
    return doc ? toAuthUser(doc) : null;
  }

  async removeAddress(id: string, addressId: string): Promise<AuthUser | null> {
    if (!Types.ObjectId.isValid(addressId)) {
      return this.findById(id);
    }
    const doc = await this.userModel
      .findByIdAndUpdate(
        id,
        { $pull: { addresses: { _id: new Types.ObjectId(addressId) } } },
        { new: true },
      )
      .exec();
    return doc ? toAuthUser(doc) : null;
  }
}
