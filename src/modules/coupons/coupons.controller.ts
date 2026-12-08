import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import { objectIdSchema } from '../../common/dto/pagination-query.dto.js';
import { CouponPolicy } from './coupon.policy.js';
import { CouponsService } from './coupons.service.js';

const createCouponSchema = z.object({
  code: z.string().trim().min(2).max(40).toUpperCase(),
  description: z.string().trim().max(300).optional(),
  discountType: z.enum(['percentage', 'fixed_amount']),
  discountValue: z.number().int().min(1),
  minOrderAmount: z.number().int().min(0).optional(),
  maxDiscountAmount: z.number().int().min(0).optional(),
  usageLimit: z.number().int().min(1).optional(),
  perUserLimit: z.number().int().min(1).optional(),
  applicableCategoryIds: z.array(objectIdSchema).optional(),
  startsAt: z.coerce.date(),
  expiresAt: z.coerce.date(),
  isActive: z.boolean().optional(),
});

const validateCouponSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotal: z.number().int().min(0),
});

@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Can(CouponPolicy, 'manage')
  @Get()
  findAll() {
    return this.couponsService.findAll();
  }

  @Can(CouponPolicy, 'manage')
  @Post()
  create(
    @Body({ schema: createCouponSchema })
    body: z.infer<typeof createCouponSchema>,
  ) {
    return this.couponsService.create(body);
  }

  @Can(CouponPolicy, 'validate')
  @Post('validate')
  @HttpCode(200)
  async validate(
    @Body({ schema: validateCouponSchema })
    body: z.infer<typeof validateCouponSchema>,
  ) {
    const { coupon, discountAmount } =
      await this.couponsService.validateAndCalculateDiscount(
        body.code,
        body.subtotal,
      );
    return {
      code: coupon.code,
      discountType: coupon.discountType,
      discountAmount,
    };
  }
}
