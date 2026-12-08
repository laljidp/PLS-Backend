import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, Schema as MongooseSchema } from 'mongoose';

@Schema({ collection: 'auth_refresh_tokens', timestamps: false })
export class AuthRefreshToken {
  @Prop({ required: true, unique: true })
  id: string;

  @Prop({ required: true })
  familyId: string;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true, type: Date })
  createdAt: Date;

  @Prop({ required: true, type: Date })
  expiresAt: Date;

  @Prop({ required: true, type: Date })
  familyExpiresAt: Date;

  @Prop({ type: Date, default: null })
  usedAt?: Date | null;

  @Prop({ default: false })
  revoked: boolean;

  @Prop({ type: MongooseSchema.Types.Mixed })
  claims?: Record<string, unknown>;
}

export const AuthRefreshTokenSchema = SchemaFactory.createForClass(AuthRefreshToken);

AuthRefreshTokenSchema.index({ familyId: 1 });
AuthRefreshTokenSchema.index({ userId: 1 });
AuthRefreshTokenSchema.index({ familyExpiresAt: 1 }, { expireAfterSeconds: 0 });

export type AuthRefreshTokenDocument = HydratedDocument<AuthRefreshToken>;
