import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import { objectIdSchema } from '../../common/dto/pagination-query.dto.js';
import { WishlistsService } from './wishlists.service.js';

const addWishlistItemSchema = z.object({
  productId: objectIdSchema,
  preferredSize: z.string().trim().max(20).optional(),
});

@Can.Anyone()
@Controller('wishlist')
export class WishlistsController {
  constructor(private readonly wishlistsService: WishlistsService) {}

  @Get()
  getWishlist(@CurrentUser('id') userId: string) {
    return this.wishlistsService.getOrCreate(userId);
  }

  @Post('items')
  addItem(
    @CurrentUser('id') userId: string,
    @Body({ schema: addWishlistItemSchema })
    body: z.infer<typeof addWishlistItemSchema>,
  ) {
    return this.wishlistsService.addItem(
      userId,
      body.productId,
      body.preferredSize,
    );
  }

  @Delete('items/:productId')
  removeItem(
    @CurrentUser('id') userId: string,
    @Param('productId', { schema: objectIdSchema }) productId: string,
  ) {
    return this.wishlistsService.removeItem(userId, productId);
  }
}
