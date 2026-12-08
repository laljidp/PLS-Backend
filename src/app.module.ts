import { Module, UnprocessableEntityException } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { ThrottlerGuard, ThrottlerModule, seconds } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { MongoExceptionFilter } from './common/filters/mongo-exception.filter.js';
import { appConfig } from './config/app.config.js';
import { authConfig } from './config/auth.config.js';
import { databaseConfig } from './config/database.config.js';
import { validateEnv } from './config/env.validation.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CartsModule } from './modules/carts/carts.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { CouponsModule } from './modules/coupons/coupons.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { ReviewsModule } from './modules/reviews/reviews.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { WishlistsModule } from './modules/wishlists/wishlists.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, authConfig],
      validate: validateEnv,
      expandVariables: true,
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: seconds(60),
        limit: 100,
      },
    ]),
    DatabaseModule,
    // AuthenticationModule MUST be registered before AuthorizationModule
    // so AuthenticationGuard sets request.user prior to AuthorizationGuard.
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const appUrl = configService.getOrThrow<string>('auth.appUrl');
        const trustedOrigins =
          configService.get<string[]>('app.trustedOrigins') ?? [];

        return {
          session: {
            absoluteTtl: '14d',
            idleTtl: '3d',
            trustedOrigins,
            metadata: (req) => ({
              userAgent: req.headers['user-agent'],
              ip: req.ip,
            }),
          },
          accessToken: {
            key: configService.getOrThrow<string>('auth.jwtSecret'),
            issuer: configService.getOrThrow<string>('auth.jwtIssuer'),
            audience: configService.getOrThrow<string>('auth.jwtAudience'),
            ttl: '15m',
          },
          refreshToken: {
            ttl: '30d',
          },
          mfa: {
            issuer: 'PLS Clothing',
            pendingTtl: '10m',
            encryption: {
              keys: [configService.getOrThrow<string>('auth.totpEncryptionKey')],
            },
          },
          emailVerification: {
            url: `${appUrl}/auth/verify-email`,
            ttl: '24h',
          },
          passwordReset: {
            url: `${appUrl}/auth/reset-password`,
            ttl: '1h',
          },
        };
      },
    }),
    AuthorizationModule.forRoot(),
    UsersModule,
    AuthModule,
    CategoriesModule,
    ProductsModule,
    CouponsModule,
    CartsModule,
    WishlistsModule,
    OrdersModule,
    ReviewsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_FILTER,
      useClass: MongoExceptionFilter,
    },
    {
      provide: APP_PIPE,
      useValue: new StandardSchemaValidationPipe({
        exceptionFactory: (issues) =>
          new UnprocessableEntityException({
            message: 'Validation failed',
            errors: issues.map((issue) => ({
              path: issue.path
                ?.map((segment) =>
                  typeof segment === 'object' ? segment.key : segment,
                )
                .join('.'),
              message: issue.message,
            })),
          }),
      }),
    },
  ],
})
export class AppModule { }
