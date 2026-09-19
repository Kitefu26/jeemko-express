import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import { CreateDeliveryDto } from './dto/create-delivery.dto.js';
import { DeliveriesService } from './deliveries.service.js';
import { ClientGuard } from './guards/client.guard.js';

@Controller('deliveries')
@UseGuards(JwtAuthGuard, ClientGuard)
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateDeliveryDto) {
    return this.deliveriesService.create(request.user.id, dto);
  }

  @Get('me')
  findMine(@Req() request: AuthenticatedRequest) {
    return this.deliveriesService.findMine(request.user.id);
  }

  @Get(':id')
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.deliveriesService.findOneForCustomer(id, request.user.id);
  }
}
