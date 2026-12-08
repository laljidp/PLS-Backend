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
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import { objectIdSchema } from '../../common/dto/pagination-query.dto.js';
import { CategoriesService } from './categories.service.js';
import { CategoryPolicy } from './category.policy.js';

const genderEnum = z.enum(['men', 'women', 'unisex', 'kids']);

const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(500).optional(),
  imageUrl: z.url().optional(),
  parentId: objectIdSchema.nullable().optional(),
  gender: genderEnum.optional(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

const updateCategorySchema = createCategorySchema.partial();

const querySchema = z.object({
  gender: genderEnum.optional(),
});

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  findAll(@Query({ schema: querySchema }) query: z.infer<typeof querySchema>) {
    return this.categoriesService.findAll(query.gender);
  }

  @Public()
  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.categoriesService.findBySlug(slug);
  }

  @Can(CategoryPolicy, 'manage')
  @Post()
  create(
    @Body({ schema: createCategorySchema })
    body: z.infer<typeof createCategorySchema>,
  ) {
    return this.categoriesService.create(body);
  }

  @Can(CategoryPolicy, 'manage')
  @Patch(':id')
  update(
    @Param('id', { schema: objectIdSchema }) id: string,
    @Body({ schema: updateCategorySchema })
    body: z.infer<typeof updateCategorySchema>,
  ) {
    return this.categoriesService.update(id, body);
  }

  @Can(CategoryPolicy, 'manage')
  @Delete(':id')
  remove(@Param('id', { schema: objectIdSchema }) id: string) {
    return this.categoriesService.remove(id);
  }
}
