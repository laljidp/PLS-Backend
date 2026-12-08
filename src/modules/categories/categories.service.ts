import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Category,
  type CategoryDocument,
  type ClothingGender,
} from './schemas/category.schema.js';

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  parentId?: string | null;
  gender?: ClothingGender;
  sortOrder?: number;
  isActive?: boolean;
}

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name)
    private readonly categoryModel: Model<CategoryDocument>,
  ) {}

  async findAll(gender?: ClothingGender) {
    const filter: Record<string, unknown> = { isActive: true };
    if (gender) {
      filter.gender = gender;
    }
    return this.categoryModel
      .find(filter)
      .sort({ sortOrder: 1, name: 1 })
      .lean()
      .exec();
  }

  async findBySlug(slug: string) {
    const category = await this.categoryModel
      .findOne({ slug: slug.toLowerCase(), isActive: true })
      .lean()
      .exec();
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  async create(input: CreateCategoryInput) {
    return this.categoryModel.create({
      ...input,
      parentId: input.parentId ? new Types.ObjectId(input.parentId) : null,
    });
  }

  async update(id: string, input: Partial<CreateCategoryInput>) {
    const update: Record<string, unknown> = { ...input };
    if (input.parentId !== undefined) {
      update.parentId = input.parentId ? new Types.ObjectId(input.parentId) : null;
    }
    const updated = await this.categoryModel
      .findByIdAndUpdate(id, { $set: update }, { new: true })
      .lean()
      .exec();
    if (!updated) {
      throw new NotFoundException('Category not found');
    }
    return updated;
  }

  async remove(id: string) {
    const deleted = await this.categoryModel.findByIdAndDelete(id).lean().exec();
    if (!deleted) {
      throw new NotFoundException('Category not found');
    }
    return { deleted: true };
  }
}
