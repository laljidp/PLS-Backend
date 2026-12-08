import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import { objectIdSchema } from '../../common/dto/pagination-query.dto.js';
import { CartsService } from './carts.service.js';

const addToCartSchema = z.object({
  productId: objectIdSchema,
  sku: z.string().trim().min(2).max(64),
  quantity: z.number().int().min(1).max(50).default(1),
});

const updateQuantitySchema = z.object({
  quantity: z.number().int().min(0).max(50),
});

@Can.Anyone()
@Controller('cart')
export class CartsController {
  constructor(private readonly cartsService: CartsService) {}

  @Get()
  getCart(@CurrentUser('id') userId: string) {
    return this.cartsService.getOrCreateCart(userId);
  }

  @Post('items')
  addItem(
    @CurrentUser('id') userId: string,
    @Body({ schema: addToCartSchema }) body: z.infer<typeof addToCartSchema>,
  ) {
    return this.cartsService.addItem(userId, body);
  }

  @Patch('items/:sku')
  updateQuantity(
    @CurrentUser('id') userId: string,
    @Param('sku') sku: string,
    @Body({ schema: updateQuantitySchema })
    body: z.infer<typeof updateQuantitySchema>,
  ) {
    return this.cartsService.updateItemQuantity(userId, sku, body.quantity);
  }

  @Delete('items/:sku')
  removeItem(@CurrentUser('id') userId: string, @Param('sku') sku: string) {
    return this.cartsService.removeItem(userId, sku);
  }
}
