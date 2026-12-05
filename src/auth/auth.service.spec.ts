import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '../common/enums/user-role.enum.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: UsersService;
  let jwtService: JwtService;

  beforeEach(() => {
    usersService = new UsersService();
    jwtService = new JwtService({
      secret: 'unit-test-secret-key-minimum-length',
      signOptions: { expiresIn: '1h' },
    });
    authService = new AuthService(usersService, jwtService);
  });

  it('registers a member account and returns a verifiable JWT', async () => {
    const response = await authService.register({
      name: 'New User',
      email: 'newuser@example.com',
      password: 'Password123!',
    });

    expect(response.user.role).toBe(UserRole.MEMBER);
    expect('passwordHash' in response.user).toBe(false);

    const decoded = await jwtService.verifyAsync<{
      sub: number;
      email: string;
      role: UserRole;
    }>(response.accessToken);
    expect(decoded.email).toBe('newuser@example.com');
    expect(decoded.role).toBe(UserRole.MEMBER);
  });

  it('authenticates active users and rejects bad passwords or inactive accounts', async () => {
    const login = await authService.login({
      email: 'admin@example.com',
      password: 'Admin123!',
    });
    expect(login.user.role).toBe(UserRole.ADMIN);

    await expect(
      authService.login({
        email: 'admin@example.com',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      authService.login({
        email: 'bob@example.com',
        password: 'Member123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
