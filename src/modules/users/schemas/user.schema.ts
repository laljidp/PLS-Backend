import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, Types } from 'mongoose';
import type { UserRole } from '../user.interface.js';

@Schema({ _id: true })
export class UserAddress {
  _id?: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 50 })
  label: string; // e.g. 'Home', 'Work'

  @Prop({ required: true, trim: true, maxlength: 120 })
  fullName: string;

  @Prop({ required: true, trim: true, maxlength: 200 })
  line1: string;

  @Prop({ trim: true, maxlength: 200 })
  line2?: string;

  @Prop({ required: true, trim: true, maxlength: 100 })
  city: string;

  @Prop({ required: true, trim: true, maxlength: 100 })
  state: string;

  @Prop({ required: true, trim: true, maxlength: 20 })
  postalCode: string;

  @Prop({ required: true, trim: true, uppercase: true, minlength: 2, maxlength: 2 })
  country: string; // ISO 3166-1 alpha-2

  @Prop({ required: true, trim: true, maxlength: 30 })
  phone: string;

  @Prop({ default: false })
  isDefault: boolean;
}

export const UserAddressSchema = SchemaFactory.createForClass(UserAddress);

@Schema({ _id: false })
export class UserPreferences {
  @Prop({ trim: true })
  preferredSize?: string;

  @Prop({ default: false })
  newsletterOptIn: boolean;
}

export const UserPreferencesSchema = SchemaFactory.createForClass(UserPreferences);

@Schema({ collection: 'users', timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  // Kept out of default queries; only fetched explicitly during credential verification.
  @Prop({ type: String, default: null, select: false })
  passwordHash: string | null;

  @Prop({ required: true, trim: true, maxlength: 80 })
  firstName: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  lastName: string;

  @Prop({ trim: true, maxlength: 30, unique: true, sparse: true })
  phone?: string;

  @Prop({ default: false })
  phoneVerified: boolean;

  @Prop({
    type: [String],
    enum: ['customer', 'staff', 'admin'],
    default: ['customer'],
  })
  roles: UserRole[];

  @Prop({ default: false })
  emailVerified: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: [UserAddressSchema], default: [] })
  addresses: UserAddress[];

  @Prop({ type: UserPreferencesSchema, default: () => ({ newsletterOptIn: false }) })
  preferences: UserPreferences;

  @Prop({ type: Date })
  lastLoginAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ roles: 1 });
UserSchema.index({ isActive: 1 });

export type UserDocument = HydratedDocument<User>;
