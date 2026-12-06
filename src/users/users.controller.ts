import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Auth } from '../common/decorators/auth.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import type { PaginatedPayload } from '../common/interceptors/transform-response.interceptor.js';
import type { AuthenticatedUser } from '../common/interfaces/request-with-context.interface.js';
import { ParsePositiveIntPipe } from '../common/pipes/parse-positive-int.pipe.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { QueryUsersDto } from './dto/query-users.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import type { SafeUser } from './entities/user.entity.js';
import {
  ApiCreateUserDocs,
  ApiFindAllUsersDocs,
  ApiFindOneUserDocs,
  ApiRemoveUserDocs,
  ApiUpdateUserDocs,
  ApiUsersController,
} from './swagger/users.swagger.js';
import { UsersService } from './users.service.js';

@ApiUsersController()
@Controller('users')
export class UsersController {
  constructor(
    @Inject(UsersService) private readonly usersService: UsersService,
  ) {}

  @Auth(UserRole.ADMIN)
  @Get()
  @ApiFindAllUsersDocs()
  findAll(@Query() query: QueryUsersDto): PaginatedPayload<SafeUser> {
    return this.usersService.findAll(query);
  }

  @Auth()
  @Get(':id')
  @ApiFindOneUserDocs()
  findOne(
    @Param('id', ParsePositiveIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): SafeUser {
    this.assertCanAccessUser(currentUser, id);
    return this.usersService.findOne(id);
  }

  @Auth(UserRole.ADMIN)
  @Post()
  @ApiCreateUserDocs()
  create(@Body() createUserDto: CreateUserDto): Promise<SafeUser> {
    return this.usersService.create(createUserDto);
  }

  @Auth()
  @Patch(':id')
  @ApiUpdateUserDocs()
  update(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): SafeUser {
    this.assertCanAccessUser(currentUser, id);

    // Prevent non-admin users from escalating privileges or altering account status.
    if (
      currentUser.role !== UserRole.ADMIN &&
      (updateUserDto.role !== undefined || updateUserDto.isActive !== undefined)
    ) {
      throw new ForbiddenException(
        'Only administrators can change role or active status',
      );
    }

    return this.usersService.update(id, updateUserDto);
  }

  @Auth(UserRole.ADMIN)
  @Delete(':id')
  @ApiRemoveUserDocs()
  remove(
    @Param('id', ParsePositiveIntPipe) id: number,
  ): { deleted: true; user: SafeUser } {
    return this.usersService.remove(id);
  }

  private assertCanAccessUser(
    currentUser: AuthenticatedUser,
    targetUserId: number,
  ): void {
    if (
      currentUser.role !== UserRole.ADMIN &&
      currentUser.sub !== targetUserId
    ) {
      throw new ForbiddenException('You can only access your own user record');
    }
  }
}
