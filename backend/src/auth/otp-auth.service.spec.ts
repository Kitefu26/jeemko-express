import { HttpException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import type { Repository } from 'typeorm';

import {
  UserRole,
  UserStatus,
  type User,
} from '../users/entities/user.entity.js';
import type { UsersService } from '../users/users.service.js';
import type { AuthService } from './auth.service.js';
import { OtpChallenge } from './entities/otp-challenge.entity.js';
import { OtpAuthService } from './otp-auth.service.js';
import {
  OtpDeliveryError,
  OtpDeliveryFailure,
  type OtpDeliveryProvider,
} from './otp-delivery.provider.js';

const phone = '+221770000001';

describe('OtpAuthService', () => {
  let fixture: OtpFixture;

  beforeEach(() => {
    fixture = new OtpFixture();
  });

  it('creates a six-digit OTP, stores only HMACs and returns a generic response', async () => {
    const response = await fixture.service.requestOtp(phone, '127.0.0.1');
    const challenge = fixture.saved[0];

    expect(fixture.sentCode).toMatch(/^\d{6}$/);
    expect(challenge.codeHash).toMatch(/^[a-f0-9]{64}$/);
    expect(challenge.codeHash).not.toContain(fixture.sentCode);
    expect(challenge.requestedIpHash).toMatch(/^[a-f0-9]{64}$/);
    expect(challenge.requestedIpHash).not.toContain('127.0.0.1');
    expect(
      challenge.expiresAt.getTime() - challenge.createdAt.getTime(),
    ).toBeGreaterThanOrEqual(299_000);
    expect(
      challenge.resendAvailableAt.getTime() - challenge.createdAt.getTime(),
    ).toBeGreaterThanOrEqual(59_000);
    expect(response).toEqual({
      message: 'Code envoyé.',
      expiresInSeconds: 300,
      resendAfterSeconds: 60,
    });
    expect(JSON.stringify(response)).not.toContain(fixture.sentCode);
    expect(fixture.repository.update).toHaveBeenCalledOnce();
  });

  it('returns a generic unavailable error when the SMS provider fails', async () => {
    fixture.rejectNextDelivery(
      new OtpDeliveryError(OtpDeliveryFailure.AUTHENTICATION),
    );

    await expect(
      fixture.service.requestOtp(phone, '127.0.0.1'),
    ).rejects.toMatchObject({
      status: 503,
      message: 'Envoi du code temporairement indisponible',
    });
  });

  it('uses the explicitly configured local code with normal challenge verification', async () => {
    const local = new OtpFixture([0, 0], {
      NODE_ENV: 'development',
      OTP_DELIVERY_PROVIDER: 'development',
      OTP_DEVELOPMENT_CODE: '654321',
      DB_HOST: 'localhost',
    });
    const response = await local.service.requestOtp(phone, '127.0.0.1');
    expect(local.sentCode).toBe('654321');
    expect(JSON.stringify(response)).not.toContain('654321');
    expect(local.saved[0].codeHash).not.toBe('654321');
    await expect(
      local.service.verifyOtp(phone, '123456'),
    ).rejects.toMatchObject({
      status: 401,
    });
    expect(local.latest?.attemptCount).toBe(1);
    await expect(
      local.service.verifyOtp(phone, '654321'),
    ).resolves.toMatchObject({
      needsProfile: true,
    });
    await expect(
      local.service.verifyOtp(phone, '654321'),
    ).rejects.toMatchObject({
      status: 401,
    });
  });

  it('rejects a fixed development code in a production service configuration', () => {
    expect(
      () =>
        new OtpFixture([0, 0], {
          NODE_ENV: 'production',
          OTP_DEVELOPMENT_CODE: '654321',
        }),
    ).toThrow(/réservé/);
  });

  it('enforces cooldown and phone/IP rate limits with HTTP 429', async () => {
    await fixture.service.requestOtp(phone, '127.0.0.1');
    await expect(
      fixture.service.requestOtp(phone, '127.0.0.1'),
    ).rejects.toMatchObject({
      status: 429,
    });

    const phoneLimited = new OtpFixture([5, 0]);
    await expect(
      phoneLimited.service.requestOtp(phone, 'ip-a'),
    ).rejects.toBeInstanceOf(HttpException);
    const ipLimited = new OtpFixture([0, 20]);
    await expect(
      ipLimited.service.requestOtp(phone, 'ip-b'),
    ).rejects.toMatchObject({
      status: 429,
    });
  });

  it('consumes a correct OTP and creates an existing CLIENT session', async () => {
    await fixture.service.requestOtp(phone, 'ip');
    fixture.user = fixture.makeUser(UserRole.CLIENT, UserStatus.ACTIVE);

    const response = await fixture.service.verifyOtp(phone, fixture.sentCode);

    expect(response).toMatchObject({
      needsProfile: false,
      accessToken: 'access',
    });
    expect(fixture.latest?.consumedAt).toBeInstanceOf(Date);
    expect(fixture.usersService.markPhoneVerified).toHaveBeenCalledOnce();
    expect(fixture.authService.createSession).toHaveBeenCalledWith(
      fixture.user,
    );
  });

  it('keeps an existing DRIVER role and never self-promotes a new phone', async () => {
    await fixture.service.requestOtp(phone, 'ip');
    fixture.user = fixture.makeUser(UserRole.DRIVER, UserStatus.ACTIVE);
    await fixture.service.verifyOtp(phone, fixture.sentCode);
    expect(fixture.authService.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ role: UserRole.DRIVER }),
    );

    const newcomer = new OtpFixture();
    await newcomer.service.requestOtp(phone, 'ip');
    const response = await newcomer.service.verifyOtp(phone, newcomer.sentCode);
    expect(response).toEqual({
      needsProfile: true,
      registrationToken: 'registration-token',
    });
    expect(newcomer.usersService.create).not.toHaveBeenCalled();
  });

  it.each([UserStatus.SUSPENDED, UserStatus.DISABLED])(
    'rejects a correct OTP for a %s account without a session',
    async (status) => {
      await fixture.service.requestOtp(phone, 'ip');
      fixture.user = fixture.makeUser(UserRole.CLIENT, status);
      await expect(
        fixture.service.verifyOtp(phone, fixture.sentCode),
      ).rejects.toThrow('Compte suspendu ou désactivé');
      expect(fixture.authService.createSession).not.toHaveBeenCalled();
    },
  );

  it('refuses OTP authentication for ADMIN', async () => {
    await fixture.service.requestOtp(phone, 'ip');
    fixture.user = fixture.makeUser(UserRole.ADMIN, UserStatus.ACTIVE);
    await expect(
      fixture.service.verifyOtp(phone, fixture.sentCode),
    ).rejects.toThrow('Authentification OTP non autorisée');
    expect(fixture.authService.createSession).not.toHaveBeenCalled();
  });

  it('increments failures and invalidates the challenge at five attempts', async () => {
    await fixture.service.requestOtp(phone, 'ip');
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await expect(fixture.service.verifyOtp(phone, '000000')).rejects.toThrow(
        'Code invalide ou expiré',
      );
      expect(fixture.latest?.attemptCount).toBe(attempt);
    }
    expect(fixture.latest?.invalidatedAt).toBeInstanceOf(Date);
    await expect(
      fixture.service.verifyOtp(phone, fixture.sentCode),
    ).rejects.toThrow('Code invalide ou expiré');
  });

  it.each(['expired', 'consumed', 'invalidated'] as const)(
    'rejects an %s challenge',
    async (state) => {
      await fixture.service.requestOtp(phone, 'ip');
      const challenge = fixture.latest!;
      if (state === 'expired') challenge.expiresAt = new Date(0);
      if (state === 'consumed') challenge.consumedAt = new Date();
      if (state === 'invalidated') challenge.invalidatedAt = new Date();
      await expect(
        fixture.service.verifyOtp(phone, fixture.sentCode),
      ).rejects.toThrow('Code invalide ou expiré');
    },
  );

  it('invalidates an older code when a replacement is issued', async () => {
    await fixture.service.requestOtp(phone, 'ip');
    const old = fixture.latest!;
    old.resendAvailableAt = new Date(0);
    old.createdAt = new Date(Date.now() - 61_000);
    const oldCode = fixture.sentCode;
    await fixture.service.requestOtp(phone, 'ip');
    expect(old.invalidatedAt).toBeInstanceOf(Date);
    await expect(fixture.service.verifyOtp(phone, oldCode)).rejects.toThrow(
      'Code invalide ou expiré',
    );
  });

  it('completes registration as an ACTIVE CLIENT without password', async () => {
    fixture.jwtPayload = {
      phone,
      purpose: 'OTP_REGISTRATION',
      jti: 'registration-jti',
    };
    const response = await fixture.service.completeRegistration({
      registrationToken: 'registration-token',
      firstName: 'Awa',
      lastName: 'Diallo',
    });

    expect(fixture.usersService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        phone,
        passwordHash: null,
        phoneVerifiedAt: expect.any(Date),
      }),
    );
    expect(fixture.createdUser.role).toBe(UserRole.CLIENT);
    expect(fixture.createdUser.status).toBe(UserStatus.ACTIVE);
    expect(response).toMatchObject({ accessToken: 'access' });
  });

  it('rejects duplicate, expired and wrong-purpose registration tokens', async () => {
    fixture.jwtPayload = { phone, purpose: 'OTHER', jti: 'jti' };
    await expect(
      fixture.service.completeRegistration({
        registrationToken: 'wrong-purpose',
        firstName: 'A',
        lastName: 'B',
      }),
    ).rejects.toThrow('Jeton d’inscription invalide ou expiré');

    fixture.jwtService.verifyAsync.mockRejectedValueOnce(new Error('expired'));
    await expect(
      fixture.service.completeRegistration({
        registrationToken: 'expired',
        firstName: 'A',
        lastName: 'B',
      }),
    ).rejects.toThrow('Jeton d’inscription invalide ou expiré');

    fixture.jwtPayload = { phone, purpose: 'OTP_REGISTRATION', jti: 'jti' };
    fixture.user = fixture.makeUser(UserRole.CLIENT, UserStatus.ACTIVE);
    await expect(
      fixture.service.completeRegistration({
        registrationToken: 'replay',
        firstName: 'A',
        lastName: 'B',
      }),
    ).rejects.toThrow('Ce numéro est déjà utilisé');
  });
});

class OtpFixture {
  constructor(
    private readonly counts: number[] = [0, 0],
    configuration: Record<string, string> = {},
  ) {
    this.configService.get.mockImplementation(
      (key: string) => configuration[key],
    );
    this.service = new OtpAuthService(
      this.repository as unknown as Repository<OtpChallenge>,
      this.usersService as unknown as UsersService,
      this.authService as unknown as AuthService,
      this.jwtService as unknown as JwtService,
      this.configService as unknown as ConfigService,
      this.deliveryProvider,
    );
  }

  latest: OtpChallenge | null = null;
  saved: OtpChallenge[] = [];
  sentCode = '';
  user: User | null = null;
  jwtPayload: unknown = null;
  createdUser = this.makeUser(UserRole.CLIENT, UserStatus.ACTIVE, null);

  repository = {
    findOne: vi.fn(async () => this.latest),
    count: vi.fn(async () => this.counts.shift() ?? 0),
    update: vi.fn(async () => {
      if (
        this.latest &&
        !this.latest.consumedAt &&
        !this.latest.invalidatedAt
      ) {
        this.latest.invalidatedAt = new Date();
      }
      return { affected: this.latest ? 1 : 0 };
    }),
    create: vi.fn((data: Partial<OtpChallenge>) => ({
      ...data,
      createdAt: new Date(),
    })),
    save: vi.fn(async (challenge: OtpChallenge) => {
      this.latest = challenge;
      if (!this.saved.includes(challenge)) this.saved.push(challenge);
      return challenge;
    }),
  };

  deliveryProvider: OtpDeliveryProvider = {
    sendCode: vi.fn(async (_phone: string, code: string) => {
      this.sentCode = code;
    }),
  };

  usersService = {
    findByPhone: vi.fn(async () => this.user),
    findByEmail: vi.fn(async () => null),
    markPhoneVerified: vi.fn(async (user: User, date: Date) => {
      user.phoneVerifiedAt ??= date;
      return user;
    }),
    create: vi.fn(async (data: Partial<User>) => {
      Object.assign(this.createdUser, data, {
        role: UserRole.CLIENT,
        status: UserStatus.ACTIVE,
      });
      return this.createdUser;
    }),
  };

  authService = {
    createSession: vi.fn(async (user: User) => ({
      user,
      accessToken: 'access',
      refreshToken: 'refresh',
    })),
  };

  jwtService = {
    signAsync: vi.fn(async () => 'registration-token'),
    verifyAsync: vi.fn(async () => this.jwtPayload),
  };

  configService = {
    get: vi.fn((_key: string): string | undefined => undefined),
    getOrThrow: vi.fn((key: string) =>
      key === 'OTP_HASH_SECRET'
        ? 'unit-test-hmac-secret'
        : 'registration-secret',
    ),
  };

  service: OtpAuthService;

  rejectNextDelivery(error: Error): void {
    this.deliveryProvider.sendCode = vi.fn(() => Promise.reject(error));
  }

  makeUser(
    role: UserRole,
    status: UserStatus,
    passwordHash: string | null = 'hash',
  ): User {
    return {
      id: '30000000-0000-4000-8000-000000000001',
      firstName: 'Awa',
      lastName: 'Diallo',
      phone,
      email: null,
      passwordHash,
      phoneVerifiedAt: null,
      role,
      status,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
}
