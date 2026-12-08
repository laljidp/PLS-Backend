import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  const trustedOrigins =
    configService.get<string[]>('app.trustedOrigins') ?? [];

  app.useSecurityHeaders();
  app.enableCsrfProtection({ trustedOrigins });
  app.enableCors({
    origin: trustedOrigins.length > 0 ? trustedOrigins : true,
    credentials: true,
  });
  app.enableShutdownHooks();

  const port = configService.get<number>('app.port') ?? 8000;
  await app.listen(port);
}
await bootstrap();
