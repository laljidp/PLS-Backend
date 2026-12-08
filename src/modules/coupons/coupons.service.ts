import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Coupon,
  type CouponDocument,
  type DiscountType,
} from './schemas/coupon.schema.js';

export interface CreateCouponInput {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  perUserLimit?: number;
  applicableCategoryIds?: string[];
  startsAt: Date;
  expiresAt: Date;
  isActive?: boolean;
}

@Injectable()
export class CouponsService {
  constructor(
    @InjectModel(Coupon.name)
    private readonly couponModel: Model<CouponDocument>,
  ) {}

  async create(input: CreateCouponInput) {
    if (input.discountType === 'percentage' && input.discountValue > 100) {
      throw new BadRequestException('Percentage discount cannot exceed 100');
    }
    return this.couponModel.create({
      ...input,
      applicableCategoryIds: (input.applicableCategoryIds ?? []).map(
        (id) => new Types.ObjectId(id),
      ),
    });
  }

  async findAll() {
    return this.couponModel.find().sort({ createdAt: -1 }).lean().exec();
  }

  async validateAndCalculateDiscount(
    code: string,
    subtotal: number,
  ): Promise<{ coupon: CouponDocument; discountAmount: number }> {
    const now = new Date();
    const coupon = await this.couponModel
      .findOne({
        code: code.trim().toUpperCase(),
        isActive: true,
        startsAt: { $lte: now },
        expiresAt: { $gt: now },
      })
      .exec();

    if (!coupon) {
      throw new NotFoundException('Coupon is invalid or expired');
    }
    if (
      coupon.usageLimit !== undefined &&
      coupon.usedCount >= coupon.usageLimit
    ) {
      throw new BadRequestException('Coupon usage limit reached');
    }
    if (subtotal < coupon.minOrderAmount) {
      throw new BadRequestException(
        `Minimum order amount for this coupon is ${coupon.minOrderAmount}`,
      );
    }

    let discountAmount =
      coupon.discountType === 'percentage'
        ? Math.floor((subtotal * coupon.discountValue) / 100)
        : coupon.discountValue;

    if (coupon.maxDiscountAmount !== undefined) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
    discountAmount = Math.min(discountAmount, subtotal);

    return { coupon, discountAmount };
  }

  async incrementUsage(code: string): Promise<void> {
    await this.couponModel
      .updateOne(
        { code: code.trim().toUpperCase() },
        { $inc: { usedCount: 1 } },
      )
      .exec();
  }
}
