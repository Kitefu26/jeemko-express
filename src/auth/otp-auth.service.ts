import {
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import {
  createHmac,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import { IsNull, MoreThan, Repository } from 'typeorm';

import { UserRole, UserStatus } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { validateDevelopmentOtpCode } from '../config/environment.js';
import { AuthService } from './auth.service.js';
import type { CompleteOtpRegistrationDto } from './dto/complete-otp-registration.dto.js';
import { OtpChallenge } from './entities/otp-challenge.entity.js';
import {
  OTP_DELIVERY_PROVIDER,
  OtpDeliveryError,
  type OtpDeliveryProvider,
} from './otp-delivery.provider.js';

const OTP_EXPIRES_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_PHONE_REQUESTS = 5;
const MAX_IP_REQUESTS = 20;
const MAX_ATTEMPTS = 5;
const REGISTRATION_PURPOSE = 'OTP_REGISTRATION';

interface RegistrationTokenPayload {
  phone: string;
  purpose: string;
  jti: string;
}

@Injectable()
export class OtpAuthService {
  private readonly developmentCode: string | undefined;

  constructor(
    @InjectRepository(OtpChallenge)
    private readonly challengesRepository: Repository<OtpChallenge>,
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(OTP_DELIVERY_PROVIDER)
    private readonly deliveryProvider: OtpDeliveryProvider,
  ) {
    this.developmentCode = validateDevelopmentOtpCode(
      configService.get<string>('OTP_DEVELOPMENT_CODE'),
      process.env.NODE_ENV === 'production'
        ? 'production'
        : (configService.get<string>('NODE_ENV') ?? 'development'),
      configService.get<string>('OTP_DELIVERY_PROVIDER') ?? 'development',
      configService.get<string>('DB_HOST') ?? 'localhost',
    );
  }

  async requestOtp(phone: string, ip: string) {
    const now = new Date();
    const latest = await this.challengesRepository.findOne({
      where: { phone },
      order: { createdAt: 'DESC' },
    });
    if (latest && latest.resendAvailableAt > now) {
      throw new HttpException(
        'Veuillez réessayer plus tard',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const windowStart = new Date(now.getTime() - RATE_WINDOW_MS);
    const requestedIpHash = this.hmac(`ip:${ip}`);
    const [phoneRequests, ipRequests] = await Promise.all([
      this.challengesRepository.count({
        where: { phone, createdAt: MoreThan(windowStart) },
      }),
      this.challengesRepository.count({
        where: { requestedIpHash, createdAt: MoreThan(windowStart) },
      }),
    ]);
    if (phoneRequests >= MAX_PHONE_REQUESTS || ipRequests >= MAX_IP_REQUESTS) {
      throw new HttpException(
        'Veuillez réessayer plus tard',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.challengesRepository.update(
      { phone, consumedAt: IsNull(), invalidatedAt: IsNull() },
      { invalidatedAt: now },
    );
    const id = randomUUID();
    const code =
      this.developmentCode ??
      randomInt(0, 1_000_000).toString().padStart(6, '0');
    const challenge = this.challengesRepository.create({
      id,
      phone,
      codeHash: this.codeHash(id, phone, code),
      expiresAt: new Date(now.getTime() + OTP_EXPIRES_MS),
      resendAvailableAt: new Date(now.getTime() + OTP_RESEND_MS),
      attemptCount: 0,
      consumedAt: null,
      invalidatedAt: null,
      requestedIpHash,
    });
    await this.challengesRepository.save(challenge);
    try {
      await this.deliveryProvider.sendCode(phone, code);
    } catch (error) {
      if (error instanceof OtpDeliveryError) {
        throw new ServiceUnavailableException(
          'Envoi du code temporairement indisponible',
        );
      }
      throw error;
    }
    return {
      message: 'Code envoyé.',
      expiresInSeconds: 300,
      resendAfterSeconds: 60,
    };
  }

  async verifyOtp(phone: string, code: string) {
    const challenge = await this.challengesRepository.findOne({
      where: { phone },
      order: { createdAt: 'DESC' },
    });
    const now = new Date();
    if (
      !challenge ||
      challenge.consumedAt ||
      challenge.invalidatedAt ||
      challenge.expiresAt <= now ||
      challenge.attemptCount >= MAX_ATTEMPTS
    ) {
      throw new UnauthorizedException('Code invalide ou expiré');
    }

    if (!this.matchesCode(challenge, code)) {
      challenge.attemptCount += 1;
      if (challenge.attemptCount >= MAX_ATTEMPTS) challenge.invalidatedAt = now;
      await this.challengesRepository.save(challenge);
      throw new UnauthorizedException('Code invalide ou expiré');
    }

    challenge.consumedAt = now;
    await this.challengesRepository.save(challenge);
    const user = await this.usersService.findByPhone(phone);
    if (!user) {
      return {
        needsProfile: true,
        registrationToken: await this.jwtService.signAsync(
          { phone, purpose: REGISTRATION_PURPOSE, jti: randomUUID() },
          {
            secret: this.configService.getOrThrow<string>(
              'OTP_REGISTRATION_TOKEN_SECRET',
            ),
            expiresIn: '10m',
          },
        ),
      };
    }

    await this.usersService.markPhoneVerified(user, now);
    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException('Authentification OTP non autorisée');
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Compte suspendu ou désactivé');
    }
    return {
      needsProfile: false,
      ...(await this.authService.createSession(user)),
    };
  }

  async completeRegistration(dto: CompleteOtpRegistrationDto) {
    let payload: RegistrationTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<RegistrationTokenPayload>(
        dto.registrationToken,
        {
          secret: this.configService.getOrThrow<string>(
            'OTP_REGISTRATION_TOKEN_SECRET',
          ),
        },
      );
    } catch {
      throw new UnauthorizedException('Jeton d’inscription invalide ou expiré');
    }
    if (
      payload.purpose !== REGISTRATION_PURPOSE ||
      !payload.phone ||
      !payload.jti
    ) {
      throw new UnauthorizedException('Jeton d’inscription invalide ou expiré');
    }
    if (await this.usersService.findByPhone(payload.phone)) {
      throw new ConflictException('Ce numéro est déjà utilisé');
    }
    if (dto.email && (await this.usersService.findByEmail(dto.email))) {
      throw new ConflictException('Cet email est déjà utilisé');
    }
    const user = await this.usersService.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: payload.phone,
      email: dto.email,
      passwordHash: null,
      phoneVerifiedAt: new Date(),
    });
    return this.authService.createSession(user);
  }

  private codeHash(id: string, phone: string, code: string): string {
    return this.hmac(`otp:${id}:${phone}:${code}`);
  }

  private matchesCode(challenge: OtpChallenge, code: string): boolean {
    const expected = Buffer.from(challenge.codeHash, 'hex');
    const candidate = Buffer.from(
      this.codeHash(challenge.id, challenge.phone, code),
      'hex',
    );
    return (
      expected.length === candidate.length &&
      timingSafeEqual(expected, candidate)
    );
  }

  private hmac(value: string): string {
    return createHmac(
      'sha256',
      this.configService.getOrThrow<string>('OTP_HASH_SECRET'),
    )
      .update(value)
      .digest('hex');
  }
}
