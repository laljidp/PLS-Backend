import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductsModule } from '../products/products.module.js';
import { CartsController } from './carts.controller.js';
import { CartsService } from './carts.service.js';
import { Cart, CartSchema } from './schemas/cart.schema.js';

@Module({
  imports: [
    ProductsModule,
    MongooseModule.forFeature([{ name: Cart.name, schema: CartSchema }]),
  ],
  controllers: [CartsController],
  providers: [CartsService],
  exports: [MongooseModule, CartsService],
})
export class CartsModule {}
