import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AdminModule } from './admin/admin.module.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { DeliveriesModule } from './deliveries/deliveries.module.js';
import { DriversModule } from './drivers/drivers.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { PricingModule } from './pricing/pricing.module.js';
import { TrackingModule } from './tracking/tracking.module.js';
import { ZonesModule } from './zones/zones.module.js';
import { validateEnvironment } from './config/environment.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      validate: validateEnvironment,
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],

      useFactory: (configService: ConfigService) => ({
        type: 'postgres',

        host: configService.getOrThrow<string>('DB_HOST'),
        port: configService.getOrThrow<number>('DB_PORT'),

        username: configService.getOrThrow<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD') || undefined,
        database: configService.getOrThrow<string>('DB_NAME'),

        ssl: configService.getOrThrow<boolean>('DB_SSL')
          ? {
              rejectUnauthorized: true,
              ...(configService.get<string>('DB_SSL_CA')
                ? {
                    ca: configService
                      .getOrThrow<string>('DB_SSL_CA')
                      .replace(/\\n/g, '\n'),
                  }
                : {}),
            }
          : false,

        autoLoadEntities: true,

        // IMPORTANT :
        // notre schéma est géré par database/init.sql
        synchronize: false,
      }),
    }),

    UsersModule,

    AuthModule,

    ZonesModule,

    PricingModule,

    DeliveriesModule,

    DriversModule,

    NotificationsModule,

    TrackingModule,

    AdminModule,
  ],

  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
