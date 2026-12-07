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
import { GetNotificationsQueryDto } from './dto/get-notifications-query.dto.js';
import { NotificationActionDto } from './dto/notification-action.dto.js';
import { NotificationsService } from './notifications.service.js';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  findMine(
    @Req() request: AuthenticatedRequest,
    @Query() query: GetNotificationsQueryDto,
  ) {
    return this.notificationsService.findMine(request.user.id, query.unread);
  }

  @Get('unread-count')
  unreadCount(@Req() request: AuthenticatedRequest) {
    return this.notificationsService.unreadCount(request.user.id);
  }

  @Patch('read-all')
  markAllRead(
    @Req() request: AuthenticatedRequest,
    @Body() _dto: NotificationActionDto,
  ) {
    return this.notificationsService.markAllRead(request.user.id);
  }

  @Patch(':notificationId/read')
  markRead(
    @Req() request: AuthenticatedRequest,
    @Param('notificationId', ParseUUIDPipe) notificationId: string,
    @Body() _dto: NotificationActionDto,
  ) {
    return this.notificationsService.markRead(notificationId, request.user.id);
  }
}
