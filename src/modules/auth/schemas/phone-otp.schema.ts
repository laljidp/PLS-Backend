import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

@Schema({ collection: 'auth_phone_otps', timestamps: false })
export class AuthPhoneOtp {
  @Prop({ required: true, unique: true })
  phone: string;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  codeHash: string;

  @Prop({ required: true })
  expiresAt: Date;

  @Prop({ default: 0 })
  attempts: number;
}

export const AuthPhoneOtpSchema = SchemaFactory.createForClass(AuthPhoneOtp);
AuthPhoneOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export type AuthPhoneOtpDocument = HydratedDocument<AuthPhoneOtp>;
