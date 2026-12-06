import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

export const ApiHealthController = () => ApiTags('Health');

export const ApiRootDocs = () =>
  applyDecorators(
    ApiOperation({ summary: 'Root welcome message' }),
    ApiResponse({ status: 200, description: 'Returns welcome text' }),
  );

export const ApiHealthDocs = () =>
  applyDecorators(
    ApiOperation({ summary: 'Service health check' }),
    ApiResponse({ status: 200, description: 'Returns uptime and status' }),
  );
