import type { Request } from 'express';
import { UserRole } from '../enums/user-role.enum.js';

export interface AuthenticatedUser {
  sub: number;
  email: string;
  role: UserRole;
}

export interface RequestWithContext extends Request {
  requestId?: string;
  user?: AuthenticatedUser;
}
