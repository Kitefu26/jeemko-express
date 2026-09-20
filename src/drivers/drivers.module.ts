import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';
import { DriversController } from './drivers.controller.js';
import { DriversService } from './drivers.service.js';
import { Driver } from './entities/driver.entity.js';
import { DriverGuard } from './guards/driver.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([Driver]), AuthModule, UsersModule],
  controllers: [DriversController],
  providers: [DriversService, DriverGuard],
  exports: [DriversService, DriverGuard],
})
export class DriversModule {}
