import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createClient } from 'redis';

import { AuthModule } from '../auth/auth.module.js';
import { Delivery } from '../deliveries/entities/delivery.entity.js';
import { ClientGuard } from '../deliveries/guards/client.guard.js';
import { DriversModule } from '../drivers/drivers.module.js';
import { DeliveryTrackingController } from './delivery-tracking.controller.js';
import { DriverLocation } from './entities/driver-location.entity.js';
import { TrackingController } from './tracking.controller.js';
import { TrackingGateway } from './tracking.gateway.js';
import { TRACKING_REDIS_CLIENT } from './tracking-redis.constants.js';
import { TrackingRedisService } from './tracking-redis.service.js';
import { TrackingService } from './tracking.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([DriverLocation, Delivery]),
    AuthModule,
    DriversModule,
  ],
  controllers: [TrackingController, DeliveryTrackingController],
  providers: [
    ClientGuard,
    TrackingService,
    TrackingRedisService,
    TrackingGateway,
    {
      provide: TRACKING_REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const url = configService.get<string>('REDIS_URL')?.trim();

        return url
          ? createClient({ url, socket: { reconnectStrategy: false } })
          : null;
      },
    },
  ],
  exports: [TrackingService, TrackingGateway],
})
export class TrackingModule {}
