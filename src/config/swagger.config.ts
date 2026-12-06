import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * Mounts Swagger UI at /docs and OpenAPI JSON at /docs-json when enabled by config.
 */
export function setupSwagger(app: INestApplication): boolean {
  const configService = app.get(ConfigService);
  const swaggerEnabled = configService.get<boolean>('swaggerEnabled') ?? false;

  if (!swaggerEnabled) {
    return false;
  }

  const config = new DocumentBuilder()
    .setTitle('User Management API')
    .setDescription(
      'NestJS Hands-On API with JWT authentication, RBAC, validation, filtering, pagination, and uniform response envelopes.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'Paste accessToken returned by POST /auth/login or POST /auth/register',
      },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  return true;
}
