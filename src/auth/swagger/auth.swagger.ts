import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

export const ApiAuthController = () => ApiTags('Auth');

export const ApiRegisterDocs = () =>
  applyDecorators(
    ApiOperation({ summary: 'Register a new member account' }),
    ApiResponse({ status: 201, description: 'Account created and JWT issued' }),
    ApiResponse({ status: 400, description: 'Validation error' }),
    ApiResponse({ status: 409, description: 'Email already registered' }),
  );

export const ApiLoginDocs = () =>
  applyDecorators(
    ApiOperation({ summary: 'Authenticate with email and password' }),
    ApiResponse({ status: 200, description: 'JWT access token returned' }),
    ApiResponse({
      status: 401,
      description: 'Invalid credentials or inactive account',
    }),
  );

export const ApiProfileDocs = () =>
  applyDecorators(
    ApiOperation({ summary: 'Get authenticated user profile' }),
    ApiResponse({ status: 200, description: 'Current user profile returned' }),
  );
