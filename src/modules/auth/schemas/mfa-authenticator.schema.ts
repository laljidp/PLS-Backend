import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

@Schema({ collection: 'auth_mfa_authenticators', timestamps: false })
export class MfaAuthenticator {
  @Prop({ required: true, unique: true })
  userId: string;

  @Prop({ required: true })
  secret: string;

  @Prop({ required: true, default: false })
  confirmed: boolean;

  @Prop({ type: String })
  pendingSecret?: string;

  @Prop({ type: Number })
  lastUsedStep?: number;
}

export const MfaAuthenticatorSchema = SchemaFactory.createForClass(MfaAuthenticator);

export type MfaAuthenticatorDocument = HydratedDocument<MfaAuthenticator>;
