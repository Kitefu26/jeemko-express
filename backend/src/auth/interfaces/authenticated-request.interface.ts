import type { Request } from 'express';

import type { UserRole, UserStatus } from '../../users/entities/user.entity.js';

export interface AuthenticatedUser {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}
