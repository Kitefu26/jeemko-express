import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface.js';
import { UserRole } from '../../users/entities/user.entity.js';

@Injectable()
export class DriverGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (request.user.role !== UserRole.DRIVER) {
      throw new ForbiddenException('Cette route est réservée aux livreurs');
    }

    return true;
  }
}
