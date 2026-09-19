import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { DriversService } from './drivers.service.js';
import { UpdateDriverAvailabilityDto } from './dto/update-driver-availability.dto.js';
import { DriverGuard } from './guards/driver.guard.js';

@Controller('drivers')
@UseGuards(JwtAuthGuard, DriverGuard)
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Get('me')
  getProfile(@Req() request: AuthenticatedRequest) {
    return this.driversService.getProfile(request.user.id);
  }

  @Patch('me/availability')
  updateAvailability(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateDriverAvailabilityDto,
  ) {
    return this.driversService.updateAvailability(
      request.user.id,
      dto.availability,
    );
  }
}
