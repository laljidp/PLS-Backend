import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

@Schema({ collection: 'auth_mfa_failures', timestamps: false })
export class MfaFailure {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true, type: Date })
  failedAt: Date;
}

export const MfaFailureSchema = SchemaFactory.createForClass(MfaFailure);

MfaFailureSchema.index({ userId: 1, failedAt: 1 });

export type MfaFailureDocument = HydratedDocument<MfaFailure>;
