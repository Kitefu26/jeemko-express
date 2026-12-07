import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { UserRole } from '../../users/entities/user.entity.js';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface.js';

@Injectable()
export class ClientGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (request.user.role !== UserRole.CLIENT) {
      throw new ForbiddenException('Cette route est réservée aux clients');
    }

    return true;
  }
}
