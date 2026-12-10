import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import { PasswordUtil } from './password.util.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { UserRole, UserStatus } from '../users/entities/user.entity.js';

describe('AuthService', () => {
  let service: AuthService;
  const jwtService = {
    verifyAsync: vi.fn(),
  };
  const configService = {
    getOrThrow: vi.fn().mockReturnValue('access-secret'),
  };
  const usersService = {
    findById: vi.fn(),
    findByPhone: vi.fn(),
    replacePasswordHash: vi.fn(),
  };
  const passwordUtil = {
    hash: vi.fn(),
    verify: vi.fn(),
    isLegacyDevelopmentHash: vi.fn(),
  };
  const activeUser = {
    id: '30000000-0000-4000-8000-000000000001',
    firstName: 'Awa',
    lastName: 'Diallo',
    phone: '+221770000000',
    email: 'awa@example.sn',
    passwordHash: 'dev$abcdef1234567890abcdef1234567890abcdef1234567890abcdef12345678',
    role: UserRole.CLIENT,
    status: UserStatus.ACTIVE,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    configService.getOrThrow.mockReturnValue('access-secret');
    usersService.findById.mockResolvedValue(activeUser);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: getRepositoryToken(RefreshToken), useValue: {} },
        { provide: PasswordUtil, useValue: passwordUtil },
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
      firstName: 'Awa',
      lastName: 'Diallo',
      phone: '+221770000000',
      email: 'awa@example.sn',
      role: UserRole.CLIENT,
      status: UserStatus.ACTIVE,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    expect(jwtService.verifyAsync).toHaveBeenCalledWith('access-token', {
      secret: 'access-secret',
    });
    expect(usersService.findById).toHaveBeenCalledWith(activeUser.id);
  });

  it.each([UserStatus.SUSPENDED, UserStatus.DISABLED])(
    'rejects a valid access token when the account is %s',
    async (status) => {
      jwtService.verifyAsync.mockResolvedValue({
        sub: activeUser.id,
        phone: activeUser.phone,
        role: activeUser.role,
      });
      usersService.findById.mockResolvedValue({ ...activeUser, status });

      await expect(service.verifyAccessToken('access-token')).rejects.toThrow(
        'Compte suspendu ou désactivé',
      );
    },
  );

  it('returns the complete active profile used by /auth/me', async () => {
    await expect(service.findActiveUser(activeUser.id)).resolves.toEqual({
      id: activeUser.id,
      firstName: activeUser.firstName,
      lastName: activeUser.lastName,
      phone: activeUser.phone,
      email: activeUser.email,
      role: activeUser.role,
      status: activeUser.status,
      createdAt: activeUser.createdAt,
    });
  });

  it('rejects password login generically for an OTP-only account', async () => {
    usersService.findByPhone.mockResolvedValue({
      ...activeUser,
      passwordHash: null,
    });

    await expect(
      service.login({ phone: activeUser.phone, password: 'irrelevant' }),
    ).rejects.toThrow('Identifiants incorrects');
  });

  it('upgrades a verified legacy password before creating a session', async () => {
    usersService.findByPhone.mockResolvedValue(activeUser);
    passwordUtil.verify.mockResolvedValueOnce(true);
    passwordUtil.isLegacyDevelopmentHash.mockReturnValueOnce(true);
    passwordUtil.hash.mockResolvedValueOnce('replacement-hash');
    const createSession = vi.spyOn(service, 'createSession').mockResolvedValue({
      user: await service.findActiveUser(activeUser.id),
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    await service.login({ phone: activeUser.phone, password: 'legacy-password' });

    expect(usersService.replacePasswordHash).toHaveBeenCalledWith(
      activeUser.id,
      activeUser.passwordHash,
      'replacement-hash',
    );
    expect(usersService.replacePasswordHash).toHaveBeenCalledBefore(createSession);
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
