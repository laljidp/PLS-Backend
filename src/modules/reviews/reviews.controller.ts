import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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
import { ReviewPolicy } from './review.policy.js';
import { ReviewsService } from './reviews.service.js';

const createReviewSchema = z.object({
  productId: objectIdSchema,
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(140).optional(),
  comment: z.string().trim().min(1).max(2000),
  fitFeedback: z.enum(['runs_small', 'true_to_size', 'runs_large']).optional(),
  sizePurchased: z.string().trim().max(20).optional(),
  images: z.array(z.url()).max(5).optional(),
});

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('product/:productId')
  findByProduct(
    @Param('productId', { schema: objectIdSchema }) productId: string,
    @Query({ schema: paginationQuerySchema })
    query: z.infer<typeof paginationQuerySchema>,
  ) {
    return this.reviewsService.findByProduct(productId, query.page, query.limit);
  }

  @Can(ReviewPolicy, 'create')
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createReviewSchema })
    body: z.infer<typeof createReviewSchema>,
  ) {
    return this.reviewsService.create(user, body);
  }

  @Can(ReviewPolicy, 'create')
  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: objectIdSchema }) id: string,
  ) {
    return this.reviewsService.remove(user, id);
  }
}
