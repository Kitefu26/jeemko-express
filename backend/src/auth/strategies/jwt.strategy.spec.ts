import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';

import { AuthService } from '../auth.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { UserRole } from '../../users/entities/user.entity.js';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  const authService = {
    findActiveUser: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        { provide: AuthService, useValue: authService },
        {
          provide: ConfigService,
          useValue: { getOrThrow: vi.fn().mockReturnValue('access-secret') },
        },
      ],
    }).compile();

    strategy = module.get(JwtStrategy);
  });

  it('reloads the active user from PostgreSQL for protected requests', async () => {
    const user = { id: 'user-id', role: UserRole.CLIENT };
    authService.findActiveUser.mockResolvedValue(user);

    await expect(
      strategy.validate({
        sub: 'user-id',
        phone: '+221770000000',
        role: UserRole.CLIENT,
      }),
    ).resolves.toBe(user);
    expect(authService.findActiveUser).toHaveBeenCalledWith('user-id');
  });
});
