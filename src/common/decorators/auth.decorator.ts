import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '../enums/user-role.enum.js';
import { Roles } from './roles.decorator.js';

/**
 * Enforces JWT authentication (and optional role checks) while keeping Swagger security metadata in sync.
 */
export function Auth(...roles: UserRole[]): MethodDecorator & ClassDecorator {
  const decorators: Array<MethodDecorator | ClassDecorator> = [
    ApiBearerAuth('bearer'),
    ApiUnauthorizedResponse({
      description: 'Missing, invalid, or expired Bearer token',
    }),
  ];

  if (roles.length > 0) {
    decorators.push(
      Roles(...roles),
      ApiForbiddenResponse({
        description: `Requires one of roles: ${roles.join(', ')}`,
      }),
    );
  }

  return applyDecorators(...decorators);
}
