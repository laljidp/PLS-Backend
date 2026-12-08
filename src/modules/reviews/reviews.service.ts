import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { AuthorizationService } from '@nestjs/authorization';
import { Model, Types } from 'mongoose';
import { Order, type OrderDocument } from '../orders/schemas/order.schema.js';
import { Product, type ProductDocument } from '../products/schemas/product.schema.js';
import type { AuthUser } from '../users/user.interface.js';
import { ReviewPolicy } from './review.policy.js';
import {
  Review,
  type FitFeedback,
  type ReviewDocument,
} from './schemas/review.schema.js';

export interface CreateReviewInput {
  productId: string;
  rating: number;
  title?: string;
  comment: string;
  fitFeedback?: FitFeedback;
  sizePurchased?: string;
  images?: string[];
}

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name)
    private readonly reviewModel: Model<ReviewDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    private readonly authorizationService: AuthorizationService,
  ) {}

  async findByProduct(productId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const filter = {
      productId: new Types.ObjectId(productId),
      isVisible: true,
    };
    const [items, total] = await Promise.all([
      this.reviewModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.reviewModel.countDocuments(filter).exec(),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async create(user: AuthUser, input: CreateReviewInput) {
    const productExists = await this.productModel.exists({
      _id: input.productId,
      status: 'published',
    });
    if (!productExists) {
      throw new NotFoundException('Product not found');
    }

    const verifiedOrder = await this.orderModel
      .findOne({
        userId: new Types.ObjectId(user.id),
        status: 'delivered',
        'items.productId': new Types.ObjectId(input.productId),
      })
      .select('_id')
      .lean()
      .exec();

    const review = await this.reviewModel.create({
      productId: new Types.ObjectId(input.productId),
      userId: new Types.ObjectId(user.id),
      orderId: verifiedOrder?._id,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
      fitFeedback: input.fitFeedback,
      sizePurchased: input.sizePurchased,
      images: input.images ?? [],
      isVerifiedPurchase: Boolean(verifiedOrder),
    });

    await this.recalculateProductRating(input.productId);
    return review;
  }

  async remove(user: AuthUser, reviewId: string) {
    const review = await this.reviewModel.findById(reviewId).exec();
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    await this.authorizationService.authorize(
      ReviewPolicy,
      'delete',
      user,
      review,
    );
    const productId = review.productId.toString();
    await review.deleteOne();
    await this.recalculateProductRating(productId);
    return { deleted: true };
  }

  private async recalculateProductRating(productId: string): Promise<void> {
    const stats = await this.reviewModel
      .aggregate<{ avg: number; count: number }>([
        {
          $match: {
            productId: new Types.ObjectId(productId),
            isVisible: true,
          },
        },
        {
          $group: {
            _id: null,
            avg: { $avg: '$rating' },
            count: { $sum: 1 },
          },
        },
      ])
      .exec();

    const avg = stats[0]?.avg ? Math.round(stats[0].avg * 10) / 10 : 0;
    const count = stats[0]?.count ?? 0;

    await this.productModel
      .updateOne(
        { _id: productId },
        { $set: { averageRating: avg, reviewCount: count } },
      )
      .exec();
  }
}
