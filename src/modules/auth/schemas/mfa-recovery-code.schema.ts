import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

@Schema({ collection: 'auth_mfa_recovery_codes', timestamps: false })
export class MfaRecoveryCode {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  codeHash: string;
}

export const MfaRecoveryCodeSchema = SchemaFactory.createForClass(MfaRecoveryCode);

MfaRecoveryCodeSchema.index({ userId: 1, codeHash: 1 }, { unique: true });

export type MfaRecoveryCodeDocument = HydratedDocument<MfaRecoveryCode>;
