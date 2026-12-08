import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import {
  objectIdSchema,
  paginationQuerySchema,
} from '../../common/dto/pagination-query.dto.js';
import type { AuthUser } from '../users/user.interface.js';
import { ProductPolicy } from './product.policy.js';
import { ProductsService } from './products.service.js';

const imageSchema = z.object({
  url: z.url(),
  alt: z.string().trim().max(200).optional(),
  isPrimary: z.boolean().default(false),
});

const variantSchema = z.object({
  sku: z.string().trim().min(2).max(64).toUpperCase(),
  size: z.enum(['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'ONE_SIZE']),
  colorName: z.string().trim().min(1).max(60),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  priceOverride: z.number().int().min(0).optional(),
  stock: z.number().int().min(0).default(0),
  images: z.array(imageSchema).default([]),
  isActive: z.boolean().default(true),
});

const createProductSchema = z.object({
  name: z.string().trim().min(1).max(180),
  slug: z.string().trim().min(1).max(200).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().min(1).max(5000),
  brand: z.string().trim().min(1).max(100),
  categoryId: objectIdSchema,
  gender: z.enum(['men', 'women', 'unisex', 'kids']),
  tags: z.array(z.string().trim().min(1).max(40)).optional(),
  basePrice: z.number().int().min(0),
  compareAtPrice: z.number().int().min(0).optional(),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  material: z.string().trim().max(200).optional(),
  careInstructions: z.array(z.string().trim().max(200)).optional(),
  fitType: z.enum(['slim', 'regular', 'relaxed', 'oversized', 'tailored']).optional(),
  variants: z.array(variantSchema).optional(),
  images: z.array(imageSchema).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
});

const updateProductSchema = createProductSchema.partial();

const listProductsQuerySchema = paginationQuerySchema.extend({
  gender: z.enum(['men', 'women', 'unisex', 'kids']).optional(),
  categoryId: objectIdSchema.optional(),
  size: z.enum(['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'ONE_SIZE']).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
});

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Public()
  @Get()
  findAll(
    @CurrentUser() user: AuthUser | null,
    @Query({ schema: listProductsQuerySchema })
    query: z.infer<typeof listProductsQuerySchema>,
  ) {
    return this.productsService.findAll(user ?? null, query);
  }

  @Public()
  @Get(':slug')
  findOne(
    @CurrentUser() user: AuthUser | null,
    @Param('slug') slug: string,
  ) {
    return this.productsService.findBySlug(user ?? null, slug);
  }

  @Can(ProductPolicy, 'manage')
  @Post()
  create(
    @Body({ schema: createProductSchema })
    body: z.infer<typeof createProductSchema>,
  ) {
    return this.productsService.create(body);
  }

  @Can(ProductPolicy, 'manage')
  @Patch(':id')
  update(
    @Param('id', { schema: objectIdSchema }) id: string,
    @Body({ schema: updateProductSchema })
    body: z.infer<typeof updateProductSchema>,
  ) {
    return this.productsService.update(id, body);
  }

  @Can(ProductPolicy, 'manage')
  @Delete(':id')
  remove(@Param('id', { schema: objectIdSchema }) id: string) {
    return this.productsService.remove(id);
  }
}
