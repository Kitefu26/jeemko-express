import { ExecutionContext, ForbiddenException } from '@nestjs/common';

import { UserRole } from '../../users/entities/user.entity.js';
import { AdminGuard } from './admin.guard.js';

describe('AdminGuard', () => {
  const guard = new AdminGuard();

  const context = (role: UserRole) =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
    }) as ExecutionContext;

  it('allows an ADMIN', () => {
    expect(guard.canActivate(context(UserRole.ADMIN))).toBe(true);
  });

  it.each([UserRole.CLIENT, UserRole.DRIVER])('rejects a %s', (role) => {
    expect(() => guard.canActivate(context(role))).toThrow(ForbiddenException);
  });
});
