import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { DeliveriesService } from '../deliveries/deliveries.service.js';
import { DriversService } from '../drivers/drivers.service.js';
import { AssignDriverDto } from './dto/assign-driver.dto.js';
import { AdminDeliveryQueryDto } from './dto/admin-delivery-query.dto.js';
import { AdminGuard } from './guards/admin.guard.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(
    private readonly deliveriesService: DeliveriesService,
    private readonly driversService: DriversService,
  ) {}

  @Get('deliveries')
  findDeliveries(@Query() query: AdminDeliveryQueryDto) {
    return this.deliveriesService.findForAdmin(query.status);
  }

  @Get('drivers/available')
  findAvailableDrivers() {
    return this.driversService.findAvailable();
  }

  @Patch('deliveries/:deliveryId/assign')
  assignDriver(
    @Req() request: AuthenticatedRequest,
    @Param('deliveryId', ParseUUIDPipe) deliveryId: string,
    @Body() dto: AssignDriverDto,
  ) {
    return this.deliveriesService.assignDriver(
      deliveryId,
      dto.driverId,
      request.user.id,
    );
  }
}
