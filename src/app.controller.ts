import { Controller, Get, Inject } from '@nestjs/common';
import { AppService } from './app.service.js';
import {
  ApiHealthController,
  ApiHealthDocs,
  ApiRootDocs,
} from './app.swagger.js';
import { Public } from './common/decorators/public.decorator.js';

@ApiHealthController()
@Controller()
export class AppController {
  constructor(@Inject(AppService) private readonly appService: AppService) {}

  @Public()
  @Get()
  @ApiRootDocs()
  getHello(): string {
    return this.appService.getHello();
  }

  @Public()
  @Get('health')
  @ApiHealthDocs()
  getHealth(): { status: 'ok'; uptimeSeconds: number } {
    return this.appService.getHealth();
  }
}
