import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, Schema as MongooseSchema, type Types } from 'mongoose';

export type DiscountType = 'percentage' | 'fixed_amount';

@Schema({ collection: 'coupons', timestamps: true })
export class Coupon {
  @Prop({ required: true, unique: true, uppercase: true, trim: true, maxlength: 40 })
  code: string;

  @Prop({ trim: true, maxlength: 300 })
  description?: string;

  @Prop({ type: String, enum: ['percentage', 'fixed_amount'], required: true })
  discountType: DiscountType;

  /** Percentage (1-100) or fixed amount in smallest currency unit (cents). */
  @Prop({ required: true, min: 1 })
  discountValue: number;

  @Prop({ default: 0, min: 0 })
  minOrderAmount: number;

  @Prop({ type: Number, min: 0 })
  maxDiscountAmount?: number;

  @Prop({ type: Number, min: 1 })
  usageLimit?: number;

  @Prop({ default: 0, min: 0 })
  usedCount: number;

  @Prop({ default: 1, min: 1 })
  perUserLimit: number;

  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Category' }], default: [] })
  applicableCategoryIds: Types.ObjectId[];

  @Prop({ type: Date, required: true })
  startsAt: Date;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ default: true })
  isActive: boolean;
}

export const CouponSchema = SchemaFactory.createForClass(Coupon);

CouponSchema.index({ isActive: 1, startsAt: 1, expiresAt: 1 });

export type CouponDocument = HydratedDocument<Coupon>;
