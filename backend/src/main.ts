import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { ConfiguredIoAdapter } from './config/configured-io.adapter.js';
import { parseCorsOrigins, parseTrustProxy } from './config/environment.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  const corsOrigins = parseCorsOrigins(
    configService.getOrThrow<string>('CORS_ORIGINS'),
  );
  const trustProxy = parseTrustProxy(
    configService.getOrThrow<string>('TRUST_PROXY'),
  );

  app.enableCors({ origin: corsOrigins, credentials: true });
  app.useWebSocketAdapter(new ConfiguredIoAdapter(app, corsOrigins));
  if (trustProxy !== false) app.set('trust proxy', trustProxy);
  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = configService.getOrThrow<number>('PORT');
  await app.listen(port, '0.0.0.0');
  Logger.log(`API prête sur le port ${port}`, 'Bootstrap');
}

void bootstrap().catch((error: unknown) => {
  Logger.error(
    'Échec du démarrage de l’API',
    error instanceof Error ? error.stack : undefined,
    'Bootstrap',
  );
  process.exitCode = 1;
});
