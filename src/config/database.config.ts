import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  uri: process.env.MONGO_DB_URL!,
  dbName: process.env.MONGO_DB_NAME ?? 'pls_clothing',
}));
