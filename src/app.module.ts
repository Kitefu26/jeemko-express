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

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],

      useFactory: (configService: ConfigService) => ({
        type: 'postgres',

        host: configService.get<string>('DB_HOST'),
        port: Number(configService.get<string>('DB_PORT')),

        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_NAME'),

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
