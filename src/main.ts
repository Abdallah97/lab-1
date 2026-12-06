import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupSwagger } from './config/swagger.config.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();

  const swaggerMounted = setupSwagger(app);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port') ?? 3000;

  await app.listen(port);

  const logger = new Logger('Bootstrap');
  logger.log(`Application listening on http://localhost:${port}`);
  if (swaggerMounted) {
    logger.log(`Swagger UI available at http://localhost:${port}/docs`);
  }
}

await bootstrap();
