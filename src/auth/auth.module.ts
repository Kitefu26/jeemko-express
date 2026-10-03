import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { OtpChallenge } from './entities/otp-challenge.entity.js';
import {
  DevelopmentOtpDeliveryProvider,
  OTP_DELIVERY_PROVIDER,
} from './otp-delivery.provider.js';
import { OtpAuthService } from './otp-auth.service.js';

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
    DevelopmentOtpDeliveryProvider,
    {
      provide: OTP_DELIVERY_PROVIDER,
      useExisting: DevelopmentOtpDeliveryProvider,
    },
  ],

  exports: [AuthService, PassportModule],
})
export class AuthModule {}
