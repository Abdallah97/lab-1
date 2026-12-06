import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import { Auth } from '../common/decorators/auth.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/request-with-context.interface.js';
import type { SafeUser } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { AuthResponse, AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import {
  ApiAuthController,
  ApiLoginDocs,
  ApiProfileDocs,
  ApiRegisterDocs,
} from './swagger/auth.swagger.js';

@ApiAuthController()
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(UsersService) private readonly usersService: UsersService,
  ) {}

  @Public()
  @Post('register')
  @ApiRegisterDocs()
  register(@Body() registerDto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(registerDto);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiLoginDocs()
  login(@Body() loginDto: LoginDto): Promise<AuthResponse> {
    return this.authService.login(loginDto);
  }

  @Auth()
  @Get('profile')
  @ApiProfileDocs()
  getProfile(@CurrentUser() currentUser: AuthenticatedUser): SafeUser {
    return this.usersService.findOne(currentUser.sub);
  }
}
