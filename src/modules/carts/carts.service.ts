import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, type ProductDocument } from '../products/schemas/product.schema.js';
import { Cart, type CartDocument } from './schemas/cart.schema.js';

@Injectable()
export class CartsService {
  constructor(
    @InjectModel(Cart.name) private readonly cartModel: Model<CartDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
  ) {}

  async getOrCreateCart(userId: string): Promise<CartDocument> {
    const userObjectId = new Types.ObjectId(userId);
    let cart = await this.cartModel.findOne({ userId: userObjectId }).exec();
    if (!cart) {
      cart = await this.cartModel.create({
        userId: userObjectId,
        items: [],
        currency: 'USD',
      });
    }
    return cart;
  }

  async addItem(
    userId: string,
    input: { productId: string; sku: string; quantity: number },
  ): Promise<CartDocument> {
    const product = await this.productModel
      .findOne({ _id: input.productId, status: 'published' })
      .lean()
      .exec();
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const normalizedSku = input.sku.trim().toUpperCase();
    const variant = product.variants.find(
      (v) => v.sku === normalizedSku && v.isActive,
    );
    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    const availableStock = variant.stock - variant.reservedStock;
    const cart = await this.getOrCreateCart(userId);
    const existingItem = cart.items.find(
      (item) =>
        item.productId.toString() === input.productId &&
        item.sku === normalizedSku,
    );

    const targetQty = (existingItem?.quantity ?? 0) + input.quantity;
    if (targetQty > availableStock) {
      throw new BadRequestException(
        `Insufficient stock for SKU ${normalizedSku} (available: ${availableStock})`,
      );
    }

    const unitPrice = variant.priceOverride ?? product.basePrice;
    if (existingItem) {
      existingItem.quantity = targetQty;
      existingItem.unitPriceSnapshot = unitPrice;
    } else {
      cart.items.push({
        productId: new Types.ObjectId(input.productId),
        sku: normalizedSku,
        size: variant.size,
        colorName: variant.colorName,
        quantity: input.quantity,
        unitPriceSnapshot: unitPrice,
        addedAt: new Date(),
      });
    }

    await cart.save();
    return cart;
  }

  async updateItemQuantity(
    userId: string,
    sku: string,
    quantity: number,
  ): Promise<CartDocument> {
    const normalizedSku = sku.trim().toUpperCase();
    const cart = await this.getOrCreateCart(userId);

    if (quantity === 0) {
      cart.items = cart.items.filter((item) => item.sku !== normalizedSku);
      await cart.save();
      return cart;
    }

    const item = cart.items.find((entry) => entry.sku === normalizedSku);
    if (!item) {
      throw new NotFoundException('Item not in cart');
    }

    const product = await this.productModel
      .findOne({ _id: item.productId, status: 'published' })
      .lean()
      .exec();
    const variant = product?.variants.find(
      (v) => v.sku === normalizedSku && v.isActive,
    );
    if (!variant || variant.stock - variant.reservedStock < quantity) {
      throw new BadRequestException('Insufficient stock for requested quantity');
    }

    item.quantity = quantity;
    item.unitPriceSnapshot = variant.priceOverride ?? product!.basePrice;
    await cart.save();
    return cart;
  }

  async removeItem(userId: string, sku: string): Promise<CartDocument> {
    const normalizedSku = sku.trim().toUpperCase();
    const cart = await this.getOrCreateCart(userId);
    cart.items = cart.items.filter((item) => item.sku !== normalizedSku);
    await cart.save();
    return cart;
  }

  async clearCart(userId: string): Promise<void> {
    await this.cartModel
      .updateOne(
        { userId: new Types.ObjectId(userId) },
        { $set: { items: [], couponCode: undefined } },
      )
      .exec();
  }
}
