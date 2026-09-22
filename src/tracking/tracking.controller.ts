import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { DriverGuard } from '../drivers/guards/driver.guard.js';
import { UpdateDriverLocationDto } from './dto/update-driver-location.dto.js';
import { TrackingService } from './tracking.service.js';

@Controller('tracking')
@UseGuards(JwtAuthGuard, DriverGuard)
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Post('location')
  recordLocation(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateDriverLocationDto,
  ) {
    return this.trackingService.recordLocation(request.user.id, dto);
  }
}
