import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, Schema as MongooseSchema, type Types } from 'mongoose';
import type { ClothingGender } from '../../categories/schemas/category.schema.js';

export type ClothingSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | '3XL' | 'ONE_SIZE';
export type FitType = 'slim' | 'regular' | 'relaxed' | 'oversized' | 'tailored';
export type ProductStatus = 'draft' | 'published' | 'archived';

@Schema({ _id: false })
export class ProductImage {
  @Prop({ required: true, trim: true })
  url: string;

  @Prop({ trim: true, maxlength: 200 })
  alt?: string;

  @Prop({ default: false })
  isPrimary: boolean;
}

export const ProductImageSchema = SchemaFactory.createForClass(ProductImage);

@Schema({ _id: true })
export class ProductVariant {
  _id?: Types.ObjectId;

  @Prop({ required: true, uppercase: true, trim: true, maxlength: 64 })
  sku: string;

  @Prop({
    required: true,
    type: String,
    enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'ONE_SIZE'],
  })
  size: ClothingSize;

  @Prop({ required: true, trim: true, maxlength: 60 })
  colorName: string;

  @Prop({ required: true, trim: true, match: /^#[0-9A-Fa-f]{6}$/ })
  colorHex: string;

  /** Optional variant-specific price in smallest currency unit (e.g. cents). */
  @Prop({ type: Number, min: 0 })
  priceOverride?: number;

  @Prop({ required: true, min: 0, default: 0 })
  stock: number;

  @Prop({ required: true, min: 0, default: 0 })
  reservedStock: number;

  @Prop({ type: [ProductImageSchema], default: [] })
  images: ProductImage[];

  @Prop({ default: true })
  isActive: boolean;
}

export const ProductVariantSchema = SchemaFactory.createForClass(ProductVariant);

@Schema({ collection: 'products', timestamps: true })
export class Product {
  @Prop({ required: true, trim: true, maxlength: 180 })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, maxlength: 200 })
  slug: string;

  @Prop({ required: true, trim: true, maxlength: 5000 })
  description: string;

  @Prop({ required: true, trim: true, maxlength: 100 })
  brand: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Category', required: true })
  categoryId: Types.ObjectId;

  @Prop({ type: String, enum: ['men', 'women', 'unisex', 'kids'], required: true })
  gender: ClothingGender;

  @Prop({ type: [String], default: [] })
  tags: string[];

  /** Price in smallest currency unit (cents) to avoid floating-point drift. */
  @Prop({ required: true, min: 0 })
  basePrice: number;

  @Prop({ type: Number, min: 0 })
  compareAtPrice?: number;

  @Prop({ required: true, uppercase: true, default: 'USD', minlength: 3, maxlength: 3 })
  currency: string;

  @Prop({ trim: true, maxlength: 200 })
  material?: string;

  @Prop({ type: [String], default: [] })
  careInstructions: string[];

  @Prop({ type: String, enum: ['slim', 'regular', 'relaxed', 'oversized', 'tailored'], default: 'regular' })
  fitType: FitType;

  @Prop({ type: [ProductVariantSchema], default: [] })
  variants: ProductVariant[];

  @Prop({ type: [ProductImageSchema], default: [] })
  images: ProductImage[];

  @Prop({ default: 0, min: 0, max: 5 })
  averageRating: number;

  @Prop({ default: 0, min: 0 })
  reviewCount: number;

  @Prop({ type: String, enum: ['draft', 'published', 'archived'], default: 'draft' })
  status: ProductStatus;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.index({ status: 1, categoryId: 1, gender: 1 });
ProductSchema.index({ status: 1, basePrice: 1 });
ProductSchema.index({ 'variants.sku': 1 }, { unique: true, sparse: true });
ProductSchema.index({ name: 'text', brand: 'text', description: 'text', tags: 'text' });

export type ProductDocument = HydratedDocument<Product>;
