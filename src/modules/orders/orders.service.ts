import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { AuthorizationService } from '@nestjs/authorization';
import { Model, Types } from 'mongoose';
import { CartsService } from '../carts/carts.service.js';
import { CouponsService } from '../coupons/coupons.service.js';
import { Product, type ProductDocument } from '../products/schemas/product.schema.js';
import type { AuthUser } from '../users/user.interface.js';
import { OrderPolicy } from './order.policy.js';
import {
  Order,
  type OrderDocument,
  type OrderItemSnapshot,
  type OrderStatus,
  type PaymentMethod,
  type ShippingAddressSnapshot,
} from './schemas/order.schema.js';

export interface PlaceOrderInput {
  shippingAddress: ShippingAddressSnapshot;
  paymentMethod: PaymentMethod;
  couponCode?: string;
}

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    private readonly cartsService: CartsService,
    private readonly couponsService: CouponsService,
    private readonly authorizationService: AuthorizationService,
  ) {}

  async placeOrder(user: AuthUser, input: PlaceOrderInput): Promise<OrderDocument> {
    const cart = await this.cartsService.getOrCreateCart(user.id);
    if (cart.items.length === 0) {
      throw new BadRequestException('Cannot place an order with an empty cart');
    }

    const snapshots: OrderItemSnapshot[] = [];
    const decremented: { productId: Types.ObjectId; sku: string; quantity: number }[] = [];

    try {
      for (const item of cart.items) {
        const product = await this.productModel
          .findOne({ _id: item.productId, status: 'published' })
          .lean()
          .exec();
        if (!product) {
          throw new BadRequestException(`Product unavailable for SKU ${item.sku}`);
        }

        const variant = product.variants.find(
          (v) => v.sku === item.sku && v.isActive,
        );
        if (!variant) {
          throw new BadRequestException(`Variant unavailable for SKU ${item.sku}`);
        }

        // Atomically claim stock so concurrent checkouts cannot oversell.
        const stockUpdate = await this.productModel
          .updateOne(
            {
              _id: product._id,
              variants: {
                $elemMatch: {
                  sku: item.sku,
                  isActive: true,
                  stock: { $gte: item.quantity },
                },
              },
            },
            { $inc: { 'variants.$.stock': -item.quantity } },
          )
          .exec();

        if (stockUpdate.modifiedCount !== 1) {
          throw new BadRequestException(
            `Insufficient stock for ${product.name} (${item.sku})`,
          );
        }

        decremented.push({
          productId: product._id,
          sku: item.sku,
          quantity: item.quantity,
        });

        const unitPrice = variant.priceOverride ?? product.basePrice;
        const primaryImage =
          variant.images.find((img) => img.isPrimary)?.url ??
          variant.images[0]?.url ??
          product.images.find((img) => img.isPrimary)?.url ??
          product.images[0]?.url;

        snapshots.push({
          productId: product._id,
          productName: product.name,
          productSlug: product.slug,
          sku: item.sku,
          size: variant.size,
          colorName: variant.colorName,
          imageUrl: primaryImage,
          quantity: item.quantity,
          unitPrice,
          lineTotal: unitPrice * item.quantity,
        });
      }

      const subtotal = snapshots.reduce((sum, item) => sum + item.lineTotal, 0);
      let discountTotal = 0;
      let appliedCouponCode: string | undefined;

      if (input.couponCode) {
        const { coupon, discountAmount } =
          await this.couponsService.validateAndCalculateDiscount(
            input.couponCode,
            subtotal,
          );
        discountTotal = discountAmount;
        appliedCouponCode = coupon.code;
        await this.couponsService.incrementUsage(coupon.code);
      }

      const shippingFee = subtotal - discountTotal >= 10000 ? 0 : 799;
      const taxTotal = Math.round((subtotal - discountTotal) * 0.08);
      const grandTotal = subtotal - discountTotal + shippingFee + taxTotal;

      const orderNumber = `ORD-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;

      const order = await this.orderModel.create({
        orderNumber,
        userId: new Types.ObjectId(user.id),
        items: snapshots,
        shippingAddress: input.shippingAddress,
        pricing: {
          subtotal,
          discountTotal,
          shippingFee,
          taxTotal,
          grandTotal,
          currency: cart.currency,
          couponCode: appliedCouponCode,
        },
        payment: {
          method: input.paymentMethod,
          status: 'pending',
        },
        status: 'pending',
        statusHistory: [
          {
            status: 'pending',
            note: 'Order placed',
            changedAt: new Date(),
          },
        ],
      });

      await this.cartsService.clearCart(user.id);
      return order;
    } catch (error) {
      // Compensate any stock decremented before the failure.
      for (const entry of decremented) {
        await this.productModel
          .updateOne(
            { _id: entry.productId, 'variants.sku': entry.sku },
            { $inc: { 'variants.$.stock': entry.quantity } },
          )
          .exec();
      }
      throw error;
    }
  }

  async findMine(userId: string) {
    return this.orderModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
  }

  async findAll(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.orderModel
        .find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.orderModel.countDocuments().exec(),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(user: AuthUser, id: string) {
    const order = await this.orderModel.findById(id).lean().exec();
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    await this.authorizationService.authorize(OrderPolicy, 'view', user, order);
    return order;
  }

  async cancelOrder(user: AuthUser, id: string, reason?: string) {
    const order = await this.orderModel.findById(id).exec();
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    await this.authorizationService.authorize(OrderPolicy, 'cancel', user, order);

    order.status = 'cancelled';
    order.statusHistory.push({
      status: 'cancelled',
      note: reason ?? 'Cancelled by user',
      changedAt: new Date(),
    });
    await order.save();

    // Restore inventory on cancellation.
    for (const item of order.items) {
      await this.productModel
        .updateOne(
          { _id: item.productId, 'variants.sku': item.sku },
          { $inc: { 'variants.$.stock': item.quantity } },
        )
        .exec();
    }

    return order;
  }

  async updateStatus(
    id: string,
    status: OrderStatus,
    options?: { trackingNumber?: string; carrier?: string; note?: string },
  ) {
    const order = await this.orderModel.findById(id).exec();
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    order.status = status;
    if (options?.trackingNumber) order.trackingNumber = options.trackingNumber;
    if (options?.carrier) order.carrier = options.carrier;
    order.statusHistory.push({
      status,
      note: options?.note,
      changedAt: new Date(),
    });
    await order.save();
    return order;
  }
}
