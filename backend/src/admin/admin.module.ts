import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { DeliveriesModule } from '../deliveries/deliveries.module.js';
import { DriversModule } from '../drivers/drivers.module.js';
import { AdminController } from './admin.controller.js';
import { AdminGuard } from './guards/admin.guard.js';

@Module({
  imports: [AuthModule, DeliveriesModule, DriversModule],
  controllers: [AdminController],
  providers: [AdminGuard],
})
export class AdminModule {}
