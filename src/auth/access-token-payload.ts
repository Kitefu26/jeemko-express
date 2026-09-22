import { UnauthorizedException } from '@nestjs/common';

import type { AuthenticatedUser } from './interfaces/authenticated-request.interface.js';
import { UserRole } from '../users/entities/user.entity.js';

export interface AccessTokenPayload {
  sub: string;
  phone: string;
  role: string;
  iat?: number;
  exp?: number;
}

export function toAuthenticatedUser(
  payload: AccessTokenPayload,
): AuthenticatedUser {
  if (
    typeof payload.sub !== 'string' ||
    typeof payload.phone !== 'string' ||
    !Object.values(UserRole).includes(payload.role as UserRole)
  ) {
    throw new UnauthorizedException('Access token invalide ou expiré');
  }

  return {
    id: payload.sub,
    phone: payload.phone,
    role: payload.role as UserRole,
  };
}
