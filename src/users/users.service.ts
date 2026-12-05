import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { UserRole } from '../common/enums/user-role.enum.js';
import type { PaginatedPayload } from '../common/interceptors/transform-response.interceptor.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import {
  QueryUsersDto,
  SortOrder,
  UserSortField,
} from './dto/query-users.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import type { SafeUser, User } from './entities/user.entity.js';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

@Injectable()
export class UsersService {
  private readonly saltRounds = process.env.NODE_ENV === 'test' ? 4 : 10;

  private readonly users: User[] = [
    {
      id: 1,
      name: 'System Admin',
      email: 'admin@example.com',
      passwordHash: bcrypt.hashSync('Admin123!', this.saltRounds),
      role: UserRole.ADMIN,
      isActive: true,
      createdAt: '2026-01-05T08:00:00.000Z',
      updatedAt: '2026-01-05T08:00:00.000Z',
    },
    {
      id: 2,
      name: 'Alice Johnson',
      email: 'alice@example.com',
      passwordHash: bcrypt.hashSync('Member123!', this.saltRounds),
      role: UserRole.MEMBER,
      isActive: true,
      createdAt: '2026-01-10T09:00:00.000Z',
      updatedAt: '2026-01-10T09:00:00.000Z',
    },
    {
      id: 3,
      name: 'Bob Smith',
      email: 'bob@example.com',
      passwordHash: bcrypt.hashSync('Member123!', this.saltRounds),
      role: UserRole.MEMBER,
      isActive: false,
      createdAt: '2026-01-12T14:30:00.000Z',
      updatedAt: '2026-01-12T14:30:00.000Z',
    },
  ];

  private nextId = 4;

  /**
   * Returns a filtered, sorted, and paginated slice of safe user projections.
   */
  findAll(query: QueryUsersDto): PaginatedPayload<SafeUser> {
    const filtered = this.filterUsers(query);
    const sorted = this.sortUsers(
      filtered,
      query.sortBy ?? UserSortField.ID,
      query.sortOrder ?? SortOrder.ASC,
    );

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const total = sorted.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;

    const items = sorted
      .slice(offset, offset + limit)
      .map((user) => this.toSafeUser(user));

    const meta: Record<string, unknown> & PaginationMeta = {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };

    return { items, meta };
  }

  /**
   * Finds a single user by id or throws NotFoundException.
   */
  findOne(id: number): SafeUser {
    return this.toSafeUser(this.findUserRecordOrThrow(id));
  }

  /**
   * Internal lookup used by AuthService during login verification (includes passwordHash).
   */
  findByEmail(email: string): User | undefined {
    const normalized = email.trim().toLowerCase();
    return this.users.find((user) => user.email === normalized);
  }

  /**
   * Creates a new user after enforcing unique email and hashing the password.
   */
  async create(dto: CreateUserDto): Promise<SafeUser> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    this.ensureEmailAvailable(normalizedEmail);

    const now = new Date().toISOString();
    const passwordHash = await bcrypt.hash(dto.password, this.saltRounds);

    const user: User = {
      id: this.nextId++,
      name: dto.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: dto.role ?? UserRole.MEMBER,
      isActive: dto.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };

    this.users.push(user);
    return this.toSafeUser(user);
  }

  /**
   * Partially updates an existing user while guarding email uniqueness.
   */
  update(id: number, dto: UpdateUserDto): SafeUser {
    const user = this.findUserRecordOrThrow(id);

    if (dto.email !== undefined) {
      const normalizedEmail = dto.email.trim().toLowerCase();
      if (normalizedEmail !== user.email) {
        this.ensureEmailAvailable(normalizedEmail, id);
      }
      user.email = normalizedEmail;
    }

    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;
    user.updatedAt = new Date().toISOString();

    return this.toSafeUser(user);
  }

  /**
   * Deletes an existing user and returns the removed safe projection.
   */
  remove(id: number): { deleted: true; user: SafeUser } {
    const index = this.users.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new NotFoundException(`User #${id} not found`);
    }

    const [deleted] = this.users.splice(index, 1);
    return {
      deleted: true,
      user: this.toSafeUser(deleted),
    };
  }

  toSafeUser(user: User): SafeUser {
    const { passwordHash: _omitted, ...safeUser } = user;
    return safeUser;
  }

  private findUserRecordOrThrow(id: number): User {
    const user = this.users.find((item) => item.id === id);
    if (!user) {
      throw new NotFoundException(`User #${id} not found`);
    }
    return user;
  }

  private ensureEmailAvailable(email: string, excludeUserId?: number): void {
    const conflict = this.users.find(
      (item) => item.email === email && item.id !== excludeUserId,
    );
    if (conflict) {
      throw new ConflictException(`Email "${email}" is already registered`);
    }
  }

  private filterUsers(query: QueryUsersDto): User[] {
    const searchTerm = query.search?.trim().toLowerCase();

    return this.users.filter((user) => {
      if (query.role !== undefined && user.role !== query.role) {
        return false;
      }
      if (query.isActive !== undefined && user.isActive !== query.isActive) {
        return false;
      }
      if (searchTerm) {
        const matchesName = user.name.toLowerCase().includes(searchTerm);
        const matchesEmail = user.email.toLowerCase().includes(searchTerm);
        if (!matchesName && !matchesEmail) {
          return false;
        }
      }
      return true;
    });
  }

  private sortUsers(
    users: User[],
    sortBy: UserSortField,
    sortOrder: SortOrder,
  ): User[] {
    const direction = sortOrder === SortOrder.DESC ? -1 : 1;

    return [...users].sort((a, b) => {
      let comparison = 0;

      if (sortBy === UserSortField.ID) {
        comparison = a.id - b.id;
      } else {
        comparison = a[sortBy].localeCompare(b[sortBy]);
      }

      if (comparison !== 0) {
        return comparison * direction;
      }

      return (a.id - b.id) * direction;
    });
  }
}
