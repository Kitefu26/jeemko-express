import type { Request } from 'express';

import type { UserRole } from '../../users/entities/user.entity.js';

export interface AuthenticatedUser {
  id: string;
  phone: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}
