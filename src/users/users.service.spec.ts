import { ConflictException, NotFoundException } from '@nestjs/common';
import { UserRole } from '../common/enums/user-role.enum.js';
import {
  QueryUsersDto,
  SortOrder,
  UserSortField,
} from './dto/query-users.dto.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(() => {
    service = new UsersService();
  });

  it('strips passwordHash from returned users', () => {
    const query = new QueryUsersDto();
    const result = service.findAll(query);

    expect(result.items.length).toBe(3);
    for (const user of result.items) {
      expect('passwordHash' in user).toBe(false);
    }
  });

  it('filters by search term, role, and isActive=false', () => {
    const query = Object.assign(new QueryUsersDto(), {
      search: 'smith',
      role: UserRole.MEMBER,
      isActive: false,
    });

    const result = service.findAll(query);

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.email).toBe('bob@example.com');
    expect(result.meta.total).toBe(1);
  });

  it('sorts and paginates deterministically', () => {
    const query = Object.assign(new QueryUsersDto(), {
      sortBy: UserSortField.NAME,
      sortOrder: SortOrder.DESC,
      page: 2,
      limit: 2,
    });

    const result = service.findAll(query);

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.name).toBe('Alice Johnson');
    expect(result.meta).toEqual({
      total: 3,
      page: 2,
      limit: 2,
      totalPages: 2,
      hasNextPage: false,
      hasPrevPage: true,
    });
  });

  it('creates a user with normalized email and rejects duplicate emails', async () => {
    const created = await service.create({
      name: 'Charlie Brown',
      email: '  CHARLIE@Example.com ',
      password: 'Password123!',
    });

    expect(created.email).toBe('charlie@example.com');
    expect(created.role).toBe(UserRole.MEMBER);

    await expect(
      service.create({
        name: 'Duplicate',
        email: 'charlie@example.com',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('updates and removes an existing user, and throws NotFoundException when missing', () => {
    const updated = service.update(2, { name: 'Alice Updated' });
    expect(updated.name).toBe('Alice Updated');

    expect(() => service.update(2, { email: 'admin@example.com' })).toThrow(
      ConflictException,
    );

    const removed = service.remove(2);
    expect(removed.deleted).toBe(true);
    expect(removed.user.id).toBe(2);

    expect(() => service.findOne(2)).toThrow(NotFoundException);
  });
});
