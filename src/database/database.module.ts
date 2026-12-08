import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { CollectionsInitializer } from './collections.initializer.js';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('MongooseModule');
        return {
          uri: configService.getOrThrow<string>('database.uri'),
          dbName: configService.getOrThrow<string>('database.dbName'),
          autoCreate: true,
          autoIndex: true,
          onConnectionCreate: (connection: Connection) => {
            connection.on('connected', () => logger.log('Connected to MongoDB'));
            connection.on('disconnected', () => logger.warn('Disconnected from MongoDB'));
            connection.on('error', (error: unknown) =>
              logger.error('MongoDB connection error', error instanceof Error ? error.stack : String(error)),
            );
            return connection;
          },
        };
      },
    }),
  ],
  providers: [CollectionsInitializer],
  exports: [MongooseModule],
})
export class DatabaseModule {}
