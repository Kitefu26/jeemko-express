import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module.js';
import { DeliveriesModule } from '../deliveries/deliveries.module.js';
import { Delivery } from '../deliveries/entities/delivery.entity.js';
import { DriversModule } from '../drivers/drivers.module.js';
import { DeliveryTrackingController } from './delivery-tracking.controller.js';
import { DriverLocation } from './entities/driver-location.entity.js';
import { TrackingController } from './tracking.controller.js';
import { TrackingService } from './tracking.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([DriverLocation, Delivery]),
    AuthModule,
    DriversModule,
    DeliveriesModule,
  ],
  controllers: [TrackingController, DeliveryTrackingController],
  providers: [TrackingService],
  exports: [TrackingService],
})
export class TrackingModule {}
