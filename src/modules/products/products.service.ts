import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { AuthorizationService } from '@nestjs/authorization';
import { Model, Types } from 'mongoose';
import type { AuthUser } from '../users/user.interface.js';
import { ProductPolicy } from './product.policy.js';
import {
  Product,
  type FitType,
  type ProductDocument,
  type ProductImage,
  type ProductStatus,
  type ProductVariant,
} from './schemas/product.schema.js';
import type { ClothingGender } from '../categories/schemas/category.schema.js';

export interface ListProductsQuery {
  page: number;
  limit: number;
  gender?: ClothingGender;
  categoryId?: string;
  size?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface CreateProductInput {
  name: string;
  slug: string;
  description: string;
  brand: string;
  categoryId: string;
  gender: ClothingGender;
  tags?: string[];
  basePrice: number;
  compareAtPrice?: number;
  currency?: string;
  material?: string;
  careInstructions?: string[];
  fitType?: FitType;
  variants?: Omit<ProductVariant, '_id' | 'reservedStock'>[];
  images?: ProductImage[];
  status?: ProductStatus;
}

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    private readonly authorizationService: AuthorizationService,
  ) {}

  async findAll(user: AuthUser | null, query: ListProductsQuery) {
    const canViewDrafts = await this.authorizationService.can(
      ProductPolicy,
      'viewDrafts',
      user,
    );

    const filter: Record<string, unknown> = {};
    if (!canViewDrafts) {
      filter.status = 'published';
    }
    if (query.gender) {
      filter.gender = query.gender;
    }
    if (query.categoryId) {
      filter.categoryId = new Types.ObjectId(query.categoryId);
    }
    if (query.size) {
      filter['variants'] = {
        $elemMatch: { size: query.size, isActive: true, stock: { $gt: 0 } },
      };
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};
      if (query.minPrice !== undefined) priceFilter.$gte = query.minPrice;
      if (query.maxPrice !== undefined) priceFilter.$lte = query.maxPrice;
      filter.basePrice = priceFilter;
    }
    if (query.search) {
      filter.$text = { $search: query.search };
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.productModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean()
        .exec(),
      this.productModel.countDocuments(filter).exec(),
    ]);

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async findBySlug(user: AuthUser | null, slug: string) {
    const product = await this.productModel
      .findOne({ slug: slug.toLowerCase() })
      .lean()
      .exec();
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    await this.authorizationService.authorize(ProductPolicy, 'view', user, product);
    return product;
  }

  async create(input: CreateProductInput) {
    return this.productModel.create({
      ...input,
      categoryId: new Types.ObjectId(input.categoryId),
    });
  }

  async update(id: string, input: Partial<CreateProductInput>) {
    const update: Record<string, unknown> = { ...input };
    if (input.categoryId) {
      update.categoryId = new Types.ObjectId(input.categoryId);
    }
    const updated = await this.productModel
      .findByIdAndUpdate(id, { $set: update }, { new: true })
      .lean()
      .exec();
    if (!updated) {
      throw new NotFoundException('Product not found');
    }
    return updated;
  }

  async remove(id: string) {
    const deleted = await this.productModel.findByIdAndDelete(id).lean().exec();
    if (!deleted) {
      throw new NotFoundException('Product not found');
    }
    return { deleted: true };
  }
}
