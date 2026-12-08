import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, type ProductDocument } from '../products/schemas/product.schema.js';
import { Wishlist, type WishlistDocument } from './schemas/wishlist.schema.js';

@Injectable()
export class WishlistsService {
  constructor(
    @InjectModel(Wishlist.name)
    private readonly wishlistModel: Model<WishlistDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
  ) {}

  async getOrCreate(userId: string): Promise<WishlistDocument> {
    const userObjectId = new Types.ObjectId(userId);
    let wishlist = await this.wishlistModel
      .findOne({ userId: userObjectId })
      .populate('items.productId')
      .exec();
    if (!wishlist) {
      wishlist = await this.wishlistModel.create({
        userId: userObjectId,
        items: [],
      });
    }
    return wishlist;
  }

  async addItem(
    userId: string,
    productId: string,
    preferredSize?: string,
  ): Promise<WishlistDocument> {
    const exists = await this.productModel.exists({
      _id: productId,
      status: 'published',
    });
    if (!exists) {
      throw new NotFoundException('Product not found');
    }

    const userObjectId = new Types.ObjectId(userId);
    const productObjectId = new Types.ObjectId(productId);

    await this.wishlistModel
      .updateOne(
        { userId: userObjectId },
        { $setOnInsert: { userId: userObjectId, items: [] } },
        { upsert: true },
      )
      .exec();

    await this.wishlistModel
      .updateOne(
        { userId: userObjectId, 'items.productId': { $ne: productObjectId } },
        {
          $push: {
            items: {
              productId: productObjectId,
              preferredSize,
              addedAt: new Date(),
            },
          },
        },
      )
      .exec();

    return this.getOrCreate(userId);
  }

  async removeItem(userId: string, productId: string): Promise<WishlistDocument> {
    await this.wishlistModel
      .updateOne(
        { userId: new Types.ObjectId(userId) },
        { $pull: { items: { productId: new Types.ObjectId(productId) } } },
      )
      .exec();
    return this.getOrCreate(userId);
  }
}
