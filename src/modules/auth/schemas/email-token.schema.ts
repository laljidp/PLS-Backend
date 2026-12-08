import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { EmailTokenPurpose } from '@nestjs/authentication';
import type { HydratedDocument } from 'mongoose';

@Schema({ collection: 'auth_email_tokens', timestamps: false })
export class AuthEmailToken {
  @Prop({ required: true, unique: true })
  id: string;

  @Prop({ required: true, type: String, enum: ['password-reset', 'email-verification'] })
  purpose: EmailTokenPurpose;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  email: string;

  @Prop({ type: String })
  fingerprint?: string;

  @Prop({ required: true, type: Date })
  createdAt: Date;

  @Prop({ required: true, type: Date })
  expiresAt: Date;
}

export const AuthEmailTokenSchema = SchemaFactory.createForClass(AuthEmailToken);

AuthEmailTokenSchema.index({ userId: 1, purpose: 1 });
AuthEmailTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type AuthEmailTokenDocument = HydratedDocument<AuthEmailToken>;
