import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';

/**
 * Ensures all registered Mongoose schemas have their MongoDB collections
 * created and indexes synchronized on application startup.
 */
@Injectable()
export class CollectionsInitializer implements OnModuleInit {
  private readonly logger = new Logger(CollectionsInitializer.name);

  constructor(@InjectConnection() private readonly connection: Connection) {}

  async onModuleInit(): Promise<void> {
    const models = Object.values(this.connection.models);
    if (models.length === 0) {
      return;
    }

    const ensured: string[] = [];
    for (const model of models) {
      try {
        await model.createCollection();
      } catch (err: unknown) {
        const code = (err as { code?: number; codeName?: string })?.code;
        const codeName = (err as { codeName?: string })?.codeName;
        // Code 48 / NamespaceExists means the collection already exists.
        if (code !== 48 && codeName !== 'NamespaceExists') {
          throw err;
        }
      }
      await model.syncIndexes();
      ensured.push(model.collection.collectionName);
    }

    this.logger.log(`Ensured ${ensured.length} MongoDB collections & indexes: ${ensured.join(', ')}`);
  }
}
