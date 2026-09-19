import { ExecutionContext, ForbiddenException } from '@nestjs/common';

import { UserRole } from '../../users/entities/user.entity.js';
import { ClientGuard } from './client.guard.js';

describe('ClientGuard', () => {
  const guard = new ClientGuard();

  function contextFor(role: UserRole): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user: { role } }),
      }),
    } as ExecutionContext;
  }

  it('allows clients', () => {
    expect(guard.canActivate(contextFor(UserRole.CLIENT))).toBe(true);
  });

  it('rejects non-client roles', () => {
    expect(() => guard.canActivate(contextFor(UserRole.DRIVER))).toThrow(
      ForbiddenException,
    );
  });
});
