import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, Schema as MongooseSchema, type Types } from 'mongoose';

@Schema({ _id: true })
export class CartItem {
  _id?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true, uppercase: true, trim: true })
  sku: string;

  @Prop({ required: true, trim: true })
  size: string;

  @Prop({ required: true, trim: true })
  colorName: string;

  @Prop({ required: true, min: 1, max: 50 })
  quantity: number;

  /** Snapshot of unit price in cents at time item was added/refreshed. */
  @Prop({ required: true, min: 0 })
  unitPriceSnapshot: number;

  @Prop({ type: Date, default: () => new Date() })
  addedAt: Date;
}

export const CartItemSchema = SchemaFactory.createForClass(CartItem);

@Schema({ collection: 'carts', timestamps: true })
export class Cart {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, unique: true })
  userId: Types.ObjectId;

  @Prop({ type: [CartItemSchema], default: [] })
  items: CartItem[];

  @Prop({ trim: true, uppercase: true })
  couponCode?: string;

  @Prop({ required: true, uppercase: true, default: 'USD', minlength: 3, maxlength: 3 })
  currency: string;
}

export const CartSchema = SchemaFactory.createForClass(Cart);

export type CartDocument = HydratedDocument<Cart>;
