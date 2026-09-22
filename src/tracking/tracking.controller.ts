import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { DriverGuard } from '../drivers/guards/driver.guard.js';
import { UpdateDriverLocationDto } from './dto/update-driver-location.dto.js';
import { TrackingGateway } from './tracking.gateway.js';
import { TrackingService } from './tracking.service.js';

@Controller('tracking')
@UseGuards(JwtAuthGuard, DriverGuard)
export class TrackingController {
  constructor(
    private readonly trackingService: TrackingService,
    private readonly trackingGateway: TrackingGateway,
  ) {}

  @Post('location')
  recordLocation(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateDriverLocationDto,
  ) {
    return this.recordAndBroadcast(request.user.id, dto);
  }

  private async recordAndBroadcast(
    userId: string,
    dto: UpdateDriverLocationDto,
  ) {
    const location = await this.trackingService.recordLocation(userId, dto);
    this.trackingGateway.broadcastLocation(location);
    return location;
  }
}
