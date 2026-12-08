import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, Schema as MongooseSchema, type Types } from 'mongoose';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type PaymentMethod = 'card' | 'upi' | 'cod' | 'wallet';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

@Schema({ _id: false })
export class OrderItemSnapshot {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true })
  productName: string;

  @Prop({ required: true })
  productSlug: string;

  @Prop({ required: true, uppercase: true })
  sku: string;

  @Prop({ required: true })
  size: string;

  @Prop({ required: true })
  colorName: string;

  @Prop()
  imageUrl?: string;

  @Prop({ required: true, min: 1 })
  quantity: number;

  @Prop({ required: true, min: 0 })
  unitPrice: number;

  @Prop({ required: true, min: 0 })
  lineTotal: number;
}

export const OrderItemSnapshotSchema = SchemaFactory.createForClass(OrderItemSnapshot);

@Schema({ _id: false })
export class ShippingAddressSnapshot {
  @Prop({ required: true })
  fullName: string;

  @Prop({ required: true })
  line1: string;

  @Prop()
  line2?: string;

  @Prop({ required: true })
  city: string;

  @Prop({ required: true })
  state: string;

  @Prop({ required: true })
  postalCode: string;

  @Prop({ required: true, uppercase: true })
  country: string;

  @Prop({ required: true })
  phone: string;
}

export const ShippingAddressSnapshotSchema = SchemaFactory.createForClass(ShippingAddressSnapshot);

@Schema({ _id: false })
export class OrderPricing {
  @Prop({ required: true, min: 0 })
  subtotal: number;

  @Prop({ required: true, min: 0, default: 0 })
  discountTotal: number;

  @Prop({ required: true, min: 0, default: 0 })
  shippingFee: number;

  @Prop({ required: true, min: 0, default: 0 })
  taxTotal: number;

  @Prop({ required: true, min: 0 })
  grandTotal: number;

  @Prop({ required: true, uppercase: true, default: 'USD' })
  currency: string;

  @Prop({ uppercase: true })
  couponCode?: string;
}

export const OrderPricingSchema = SchemaFactory.createForClass(OrderPricing);

@Schema({ _id: false })
export class OrderPayment {
  @Prop({ type: String, enum: ['card', 'upi', 'cod', 'wallet'], required: true })
  method: PaymentMethod;

  @Prop({ type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' })
  status: PaymentStatus;

  @Prop()
  transactionId?: string;

  @Prop({ type: Date })
  paidAt?: Date;
}

export const OrderPaymentSchema = SchemaFactory.createForClass(OrderPayment);

@Schema({ _id: false })
export class OrderStatusHistoryEntry {
  @Prop({
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
    required: true,
  })
  status: OrderStatus;

  @Prop()
  note?: string;

  @Prop({ type: Date, default: () => new Date() })
  changedAt: Date;
}

export const OrderStatusHistoryEntrySchema = SchemaFactory.createForClass(OrderStatusHistoryEntry);

@Schema({ collection: 'orders', timestamps: true })
export class Order {
  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  orderNumber: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: [OrderItemSnapshotSchema], required: true })
  items: OrderItemSnapshot[];

  @Prop({ type: ShippingAddressSnapshotSchema, required: true })
  shippingAddress: ShippingAddressSnapshot;

  @Prop({ type: OrderPricingSchema, required: true })
  pricing: OrderPricing;

  @Prop({ type: OrderPaymentSchema, required: true })
  payment: OrderPayment;

  @Prop({
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
    default: 'pending',
  })
  status: OrderStatus;

  @Prop()
  trackingNumber?: string;

  @Prop()
  carrier?: string;

  @Prop({ type: [OrderStatusHistoryEntrySchema], default: [] })
  statusHistory: OrderStatusHistoryEntry[];
}

export const OrderSchema = SchemaFactory.createForClass(Order);

OrderSchema.index({ userId: 1, createdAt: -1 });
OrderSchema.index({ status: 1, createdAt: -1 });

export type OrderDocument = HydratedDocument<Order>;
