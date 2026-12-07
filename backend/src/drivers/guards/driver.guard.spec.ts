import { ExecutionContext, ForbiddenException } from '@nestjs/common';

import { UserRole } from '../../users/entities/user.entity.js';
import { DriverGuard } from './driver.guard.js';

describe('DriverGuard', () => {
  const guard = new DriverGuard();

  function contextFor(role: UserRole): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user: { role } }),
      }),
    } as ExecutionContext;
  }

  it('allows drivers', () => {
    expect(guard.canActivate(contextFor(UserRole.DRIVER))).toBe(true);
  });

  it('rejects clients', () => {
    expect(() => guard.canActivate(contextFor(UserRole.CLIENT))).toThrow(
      ForbiddenException,
    );
  });
});
