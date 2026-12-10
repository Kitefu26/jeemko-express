import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';

import { RefreshToken } from './entities/refresh-token.entity.js';
import { UsersService } from '../users/users.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import {
  type AccessTokenPayload,
  toAuthenticatedUser,
} from './access-token-payload.js';
import type { AuthenticatedUser } from './interfaces/authenticated-request.interface.js';
import { type User, UserStatus } from '../users/entities/user.entity.js';
import { PasswordUtil } from './password.util.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly passwordUtil: PasswordUtil,

    @InjectRepository(RefreshToken)
    private readonly refreshTokensRepository: Repository<RefreshToken>,
  ) {}

  async verifyAccessToken(token: string): Promise<AuthenticatedUser> {
    if (!token) {
      throw new UnauthorizedException('Access token invalide ou expiré');
    }

    let userId: string;

    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(
        token,
        {
          secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        },
      );

      userId = toAuthenticatedUser(payload).id;
    } catch {
      throw new UnauthorizedException('Access token invalide ou expiré');
    }

    return this.findActiveUser(userId);
  }

  async register(dto: RegisterDto) {
    const existingPhone = await this.usersService.findByPhone(dto.phone);

    if (existingPhone) {
      throw new ConflictException('Un utilisateur avec ce numéro existe déjà');
    }

    if (dto.email) {
      const existingEmail = await this.usersService.findByEmail(dto.email);

      if (existingEmail) {
        throw new ConflictException(
          'Un utilisateur avec cet email existe déjà',
        );
      }
    }

    const passwordHash = await this.passwordUtil.hash(dto.password);

    const user = await this.usersService.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone,
      email: dto.email,
      passwordHash,
    });

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      email: user.email,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    };
  }

  async login(dto: LoginDto) {
    // 1. Rechercher l'utilisateur avec son numéro de téléphone
    const user = await this.usersService.findByPhone(dto.phone);

    if (!user) {
      throw new UnauthorizedException('Identifiants incorrects');
    }

    // 2. Vérifier le mot de passe
    const passwordHash = user.passwordHash;
    if (!passwordHash || !(await this.passwordUtil.verify(passwordHash, dto.password))) {
      throw new UnauthorizedException('Identifiants incorrects');
    }

    this.assertActive(user);

    if (this.passwordUtil.isLegacyDevelopmentHash(passwordHash)) {
      await this.usersService.replacePasswordHash(
        user.id,
        passwordHash,
        await this.passwordUtil.hash(dto.password),
      );
    }

    return this.createSession(user);
  }

  async createSession(user: User) {
    this.assertActive(user);
    const tokens = await this.generateTokens(user);
    const refreshTokenHash = await this.passwordUtil.hash(tokens.refreshToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    const refreshTokenEntity = this.refreshTokensRepository.create({
      userId: user.id,
      tokenHash: refreshTokenHash,
      expiresAt,
      revokedAt: null,
    });
    await this.refreshTokensRepository.save(refreshTokenEntity);
    return {
      user: this.toAuthenticatedUser(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  private async generateTokens(user: {
    id: string;
    phone: string;
    role: string;
  }) {
    const payload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
    };

    const accessSecret =
      this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');

    const refreshSecret =
      this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: accessSecret,
      expiresIn: '15m',
    });

    const refreshToken = await this.jwtService.signAsync(
      { ...payload, jti: randomUUID() },
      {
        secret: refreshSecret,
        expiresIn: '7d',
      },
    );

    return {
      accessToken,
      refreshToken,
    };
  }

  async refresh(refreshToken: string) {
    let payload: {
      sub: string;
      phone: string;
      role: string;
      iat?: number;
      exp?: number;
    };

    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token invalide ou expiré');
    }

    const storedTokens = await this.refreshTokensRepository.find({
      where: {
        userId: payload.sub,
        revokedAt: IsNull(),
      },
    });

    let currentToken: RefreshToken | null = null;

    for (const token of storedTokens) {
      if (token.expiresAt <= new Date()) {
        continue;
      }

      const matches = await this.passwordUtil.verify(token.tokenHash, refreshToken);

      if (matches) {
        currentToken = token;
        break;
      }
    }

    if (!currentToken) {
      throw new ForbiddenException('Refresh token révoqué ou inconnu');
    }

    const user = await this.usersService.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }

    this.assertActive(user);

    // Rotation : l'ancien refresh token devient inutilisable seulement
    // après avoir confirmé que le compte est toujours autorisé.
    currentToken.revokedAt = new Date();

    await this.refreshTokensRepository.save(currentToken);

    const tokens = await this.generateTokens({
      id: user.id,
      phone: user.phone,
      role: user.role,
    });

    const refreshTokenHash = await this.passwordUtil.hash(tokens.refreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const newStoredToken = this.refreshTokensRepository.create({
      userId: user.id,
      tokenHash: refreshTokenHash,
      expiresAt,
      revokedAt: null,
    });

    await this.refreshTokensRepository.save(newStoredToken);

    return tokens;
  }

  async logout(userId: string, refreshToken: string) {
    const storedTokens = await this.refreshTokensRepository.find({
      where: {
        userId,
        revokedAt: IsNull(),
      },
    });

    for (const token of storedTokens) {
      const matches = await this.passwordUtil.verify(token.tokenHash, refreshToken);

      if (matches) {
        token.revokedAt = new Date();

        await this.refreshTokensRepository.save(token);

        return {
          message: 'Déconnexion réussie',
        };
      }
    }

    throw new UnauthorizedException('Refresh token invalide');
  }

  async findActiveUser(userId: string): Promise<AuthenticatedUser> {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }

    this.assertActive(user);
    return this.toAuthenticatedUser(user);
  }

  private assertActive(user: User): void {
    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Compte suspendu ou désactivé');
    }
  }

  private toAuthenticatedUser(user: User): AuthenticatedUser {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      email: user.email,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    };
  }
}
