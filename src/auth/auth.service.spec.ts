import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { UserRole } from '../users/entities/user.entity.js';

describe('AuthService', () => {
  let service: AuthService;
  const jwtService = {
    verifyAsync: vi.fn(),
  };
  const configService = {
    getOrThrow: vi.fn().mockReturnValue('access-secret'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    configService.getOrThrow.mockReturnValue('access-secret');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: {} },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: getRepositoryToken(RefreshToken), useValue: {} },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('verifies an access token with the existing JWT contract', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: '30000000-0000-4000-8000-000000000001',
      phone: '+221770000000',
      role: UserRole.CLIENT,
    });

    await expect(service.verifyAccessToken('access-token')).resolves.toEqual({
      id: '30000000-0000-4000-8000-000000000001',
      phone: '+221770000000',
      role: UserRole.CLIENT,
    });
    expect(jwtService.verifyAsync).toHaveBeenCalledWith('access-token', {
      secret: 'access-secret',
    });
  });

  it.each(['', 'invalid', 'expired'])(
    'rejects a missing, invalid or expired access token (%s)',
    async (token) => {
      jwtService.verifyAsync.mockRejectedValue(new Error('invalid token'));

      await expect(service.verifyAccessToken(token)).rejects.toThrow(
        'Access token invalide ou expiré',
      );
    },
  );
});
