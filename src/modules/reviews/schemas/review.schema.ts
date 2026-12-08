import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, Schema as MongooseSchema, type Types } from 'mongoose';

export type FitFeedback = 'runs_small' | 'true_to_size' | 'runs_large';

@Schema({ collection: 'reviews', timestamps: true })
export class Review {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Order' })
  orderId?: Types.ObjectId;

  @Prop({ required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ trim: true, maxlength: 140 })
  title?: string;

  @Prop({ required: true, trim: true, maxlength: 2000 })
  comment: string;

  @Prop({ type: String, enum: ['runs_small', 'true_to_size', 'runs_large'] })
  fitFeedback?: FitFeedback;

  @Prop({ trim: true })
  sizePurchased?: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ default: false })
  isVerifiedPurchase: boolean;

  @Prop({ default: true })
  isVisible: boolean;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);

ReviewSchema.index({ productId: 1, userId: 1 }, { unique: true });
ReviewSchema.index({ productId: 1, isVisible: 1, createdAt: -1 });

export type ReviewDocument = HydratedDocument<Review>;
