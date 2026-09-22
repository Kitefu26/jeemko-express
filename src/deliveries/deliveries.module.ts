import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module.js';
import { DriversModule } from '../drivers/drivers.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PricingModule } from '../pricing/pricing.module.js';
import { TrackingModule } from '../tracking/tracking.module.js';
import { DeliveriesController } from './deliveries.controller.js';
import { DriverDeliveriesController } from './driver-deliveries.controller.js';
import { DeliveriesService } from './deliveries.service.js';
import { DeliveryStatusHistory } from './entities/delivery-status-history.entity.js';
import { Delivery } from './entities/delivery.entity.js';
import { ClientGuard } from './guards/client.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Delivery, DeliveryStatusHistory]),
    AuthModule,
    DriversModule,
    NotificationsModule,
    PricingModule,
    TrackingModule,
  ],
  controllers: [DeliveriesController, DriverDeliveriesController],
  providers: [DeliveriesService, ClientGuard],
  exports: [DeliveriesService, ClientGuard],
})
export class DeliveriesModule {}
