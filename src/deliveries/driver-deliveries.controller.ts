import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { DriverGuard } from '../drivers/guards/driver.guard.js';
import { DeliveriesService } from './deliveries.service.js';
import { DriverDeliveryActionDto } from './dto/driver-delivery-action.dto.js';

@Controller('drivers/deliveries')
@UseGuards(JwtAuthGuard, DriverGuard)
export class DriverDeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Get()
  findMine(@Req() request: AuthenticatedRequest) {
    return this.deliveriesService.findForDriver(request.user.id);
  }

  @Get(':deliveryId')
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('deliveryId', ParseUUIDPipe) deliveryId: string,
  ) {
    return this.deliveriesService.findOneForDriver(deliveryId, request.user.id);
  }

  @Patch(':deliveryId/accept')
  accept(
    @Req() request: AuthenticatedRequest,
    @Param('deliveryId', ParseUUIDPipe) deliveryId: string,
    @Body() _dto: DriverDeliveryActionDto,
  ) {
    return this.deliveriesService.acceptByDriver(deliveryId, request.user.id);
  }

  @Patch(':deliveryId/refuse')
  refuse(
    @Req() request: AuthenticatedRequest,
    @Param('deliveryId', ParseUUIDPipe) deliveryId: string,
    @Body() _dto: DriverDeliveryActionDto,
  ) {
    return this.deliveriesService.refuseByDriver(deliveryId, request.user.id);
  }

  @Patch(':deliveryId/pick-up')
  pickUp(
    @Req() request: AuthenticatedRequest,
    @Param('deliveryId', ParseUUIDPipe) deliveryId: string,
    @Body() _dto: DriverDeliveryActionDto,
  ) {
    return this.deliveriesService.pickUpByDriver(deliveryId, request.user.id);
  }

  @Patch(':deliveryId/start-transit')
  startTransit(
    @Req() request: AuthenticatedRequest,
    @Param('deliveryId', ParseUUIDPipe) deliveryId: string,
    @Body() _dto: DriverDeliveryActionDto,
  ) {
    return this.deliveriesService.startTransitByDriver(
      deliveryId,
      request.user.id,
    );
  }

  @Patch(':deliveryId/deliver')
  deliver(
    @Req() request: AuthenticatedRequest,
    @Param('deliveryId', ParseUUIDPipe) deliveryId: string,
    @Body() _dto: DriverDeliveryActionDto,
  ) {
    return this.deliveriesService.deliverByDriver(deliveryId, request.user.id);
  }
}
