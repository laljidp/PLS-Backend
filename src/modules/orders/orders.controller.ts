import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import {
  objectIdSchema,
  paginationQuerySchema,
} from '../../common/dto/pagination-query.dto.js';
import type { AuthUser } from '../users/user.interface.js';
import { OrderPolicy } from './order.policy.js';
import { OrdersService } from './orders.service.js';

const placeOrderSchema = z.object({
  shippingAddress: z.object({
    fullName: z.string().trim().min(1).max(120),
    line1: z.string().trim().min(1).max(200),
    line2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(1).max(100),
    state: z.string().trim().min(1).max(100),
    postalCode: z.string().trim().min(2).max(20),
    country: z.string().trim().length(2).toUpperCase(),
    phone: z.string().trim().min(6).max(30),
  }),
  paymentMethod: z.enum(['card', 'upi', 'cod', 'wallet']),
  couponCode: z.string().trim().max(40).optional(),
});

const cancelOrderSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ]),
  trackingNumber: z.string().trim().max(100).optional(),
  carrier: z.string().trim().max(80).optional(),
  note: z.string().trim().max(300).optional(),
});

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Authenticate({ verifiedEmail: true })
  @Can(OrderPolicy, 'place')
  @Post()
  placeOrder(
    @CurrentUser() user: AuthUser,
    @Body({ schema: placeOrderSchema }) body: z.infer<typeof placeOrderSchema>,
  ) {
    return this.ordersService.placeOrder(user, body);
  }

  @Can(OrderPolicy, 'listMine')
  @Get()
  findMine(@CurrentUser('id') userId: string) {
    return this.ordersService.findMine(userId);
  }

  @Can(OrderPolicy, 'listAll')
  @Get('admin/all')
  findAll(
    @Query({ schema: paginationQuerySchema })
    query: z.infer<typeof paginationQuerySchema>,
  ) {
    return this.ordersService.findAll(query.page, query.limit);
  }

  @Can(OrderPolicy, 'listMine')
  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: objectIdSchema }) id: string,
  ) {
    return this.ordersService.findById(user, id);
  }

  @Can(OrderPolicy, 'listMine')
  @Post(':id/cancel')
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: objectIdSchema }) id: string,
    @Body({ schema: cancelOrderSchema }) body: z.infer<typeof cancelOrderSchema>,
  ) {
    return this.ordersService.cancelOrder(user, id, body.reason);
  }

  @Can(OrderPolicy, 'updateStatus')
  @Patch(':id/status')
  updateStatus(
    @Param('id', { schema: objectIdSchema }) id: string,
    @Body({ schema: updateStatusSchema })
    body: z.infer<typeof updateStatusSchema>,
  ) {
    return this.ordersService.updateStatus(id, body.status, {
      trackingNumber: body.trackingNumber,
      carrier: body.carrier,
      note: body.note,
    });
  }
}
