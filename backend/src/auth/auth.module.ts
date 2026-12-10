import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { OtpChallenge } from './entities/otp-challenge.entity.js';
import { otpDeliveryProviderFactory } from './otp-delivery.factory.js';
import { OTP_DELIVERY_PROVIDER } from './otp-delivery.provider.js';
import { OtpAuthService } from './otp-auth.service.js';
import { PasswordUtil } from './password.util.js';

@Module({
  imports: [
    UsersModule,

    PassportModule.register({
      defaultStrategy: 'jwt',
    }),

    JwtModule.register({}),

    TypeOrmModule.forFeature([RefreshToken, OtpChallenge]),
  ],

  controllers: [AuthController],

  providers: [
    AuthService,
    JwtStrategy,
    OtpAuthService,
    PasswordUtil,
    {
      provide: OTP_DELIVERY_PROVIDER,
      inject: [ConfigService],
      useFactory: otpDeliveryProviderFactory,
    },
  ],

  exports: [AuthService, PassportModule],
})
export class AuthModule {}
