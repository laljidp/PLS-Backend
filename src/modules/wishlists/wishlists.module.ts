import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductsModule } from '../products/products.module.js';
import { Wishlist, WishlistSchema } from './schemas/wishlist.schema.js';
import { WishlistsController } from './wishlists.controller.js';
import { WishlistsService } from './wishlists.service.js';

@Module({
  imports: [
    ProductsModule,
    MongooseModule.forFeature([{ name: Wishlist.name, schema: WishlistSchema }]),
  ],
  controllers: [WishlistsController],
  providers: [WishlistsService],
  exports: [MongooseModule, WishlistsService],
})
export class WishlistsModule {}
