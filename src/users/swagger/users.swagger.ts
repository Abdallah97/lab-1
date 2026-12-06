import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

const ApiUserIdParam = (example: number) =>
  ApiParam({ name: 'id', type: Number, example });

const ApiInvalidIdResponse = () =>
  ApiBadRequestResponse({
    description: 'Validation failed or invalid positive integer ID',
  });

const ApiUserNotFoundResponse = () =>
  ApiNotFoundResponse({ description: 'User not found' });

export const ApiUsersController = () => ApiTags('Users');

export const ApiFindAllUsersDocs = () =>
  applyDecorators(
    ApiOperation({
      summary: 'List, search, filter, sort, and paginate users (Admin only)',
    }),
    ApiResponse({ status: 200, description: 'Paginated user list returned' }),
  );

export const ApiFindOneUserDocs = () =>
  applyDecorators(
    ApiOperation({ summary: 'Get user by ID (Admin or own user)' }),
    ApiUserIdParam(1),
    ApiResponse({ status: 200, description: 'User returned' }),
    ApiInvalidIdResponse(),
    ApiForbiddenResponse({
      description: 'You can only access your own user record',
    }),
    ApiUserNotFoundResponse(),
  );

export const ApiCreateUserDocs = () =>
  applyDecorators(
    ApiOperation({ summary: 'Create a new user (Admin only)' }),
    ApiResponse({ status: 201, description: 'User created' }),
    ApiBadRequestResponse({ description: 'Validation error' }),
    ApiConflictResponse({ description: 'Email already registered' }),
  );

export const ApiUpdateUserDocs = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Partially update a user (Admin, or own profile without role/status)',
    }),
    ApiUserIdParam(2),
    ApiResponse({ status: 200, description: 'User updated' }),
    ApiInvalidIdResponse(),
    ApiForbiddenResponse({
      description: 'Forbidden (cannot access other user or change role/status)',
    }),
    ApiUserNotFoundResponse(),
    ApiConflictResponse({ description: 'Email already registered' }),
  );

export const ApiRemoveUserDocs = () =>
  applyDecorators(
    ApiOperation({ summary: 'Delete a user (Admin only)' }),
    ApiUserIdParam(3),
    ApiResponse({ status: 200, description: 'User deleted' }),
    ApiInvalidIdResponse(),
    ApiUserNotFoundResponse(),
  );
