import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { ClientGuard } from '../deliveries/guards/client.guard.js';
import { TrackingService } from './tracking.service.js';

@Controller('deliveries')
@UseGuards(JwtAuthGuard, ClientGuard)
export class DeliveryTrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Get(':deliveryId/tracking')
  getDeliveryTracking(
    @Req() request: AuthenticatedRequest,
    @Param('deliveryId', ParseUUIDPipe) deliveryId: string,
  ) {
    return this.trackingService.getDeliveryTracking(
      deliveryId,
      request.user.id,
    );
  }
}
