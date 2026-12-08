import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

/**
 * Tracks revoked refresh-token families independently of token documents so
 * even a successor saved during a concurrent race stays revoked.
 */
@Schema({ collection: 'auth_revoked_families', timestamps: false })
export class RevokedTokenFamily {
  @Prop({ required: true, unique: true })
  familyId: string;

  @Prop({ required: true, type: Date })
  revokedAt: Date;

  @Prop({ type: Date, required: true })
  expiresAt: Date;
}

export const RevokedTokenFamilySchema = SchemaFactory.createForClass(RevokedTokenFamily);

RevokedTokenFamilySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type RevokedTokenFamilyDocument = HydratedDocument<RevokedTokenFamily>;
