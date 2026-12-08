import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { MfaState } from '@nestjs/authentication';
import { type HydratedDocument, Schema as MongooseSchema } from 'mongoose';

@Schema({ collection: 'auth_sessions', timestamps: false })
export class AuthSession {
  @Prop({ required: true, unique: true })
  id: string;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true, type: Date })
  createdAt: Date;

  @Prop({ required: true, type: Date })
  expiresAt: Date;

  @Prop({ required: true, type: Date })
  lastActiveAt: Date;

  @Prop({ type: String, enum: ['pending', 'verified'] })
  mfa?: MfaState;

  @Prop({ type: MongooseSchema.Types.Mixed })
  metadata?: Record<string, unknown>;
}

export const AuthSessionSchema = SchemaFactory.createForClass(AuthSession);

AuthSessionSchema.index({ userId: 1 });
AuthSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type AuthSessionDocument = HydratedDocument<AuthSession>;
