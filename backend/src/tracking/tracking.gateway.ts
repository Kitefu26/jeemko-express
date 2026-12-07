import { HttpException, Injectable, Logger } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
  type OnGatewayInit,
} from '@nestjs/websockets';
import type { DefaultEventsMap, Server, Socket } from 'socket.io';

import { AuthService } from '../auth/auth.service.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-request.interface.js';
import { UserRole } from '../users/entities/user.entity.js';
import { TrackingRoomDto } from './dto/tracking-room.dto.js';
import type { PublicTrackingLocation } from './interfaces/realtime-tracking-location.interface.js';
import { TrackingService } from './tracking.service.js';

interface TrackingSocketData {
  user?: AuthenticatedUser;
}

type AuthenticatedSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  TrackingSocketData
>;
type TrackingServer = Server<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  TrackingSocketData
>;

@Injectable()
@WebSocketGateway()
export class TrackingGateway implements OnGatewayInit {
  private readonly logger = new Logger(TrackingGateway.name);

  @WebSocketServer()
  private server: TrackingServer;

  constructor(
    private readonly authService: AuthService,
    private readonly trackingService: TrackingService,
  ) {}

  afterInit(server: TrackingServer): void {
    server.use(async (socket: AuthenticatedSocket, next) => {
      try {
        const token = socket.handshake.auth?.token;
        socket.data.user = await this.authService.verifyAccessToken(token);
        next();
      } catch {
        next(new Error('Connexion WebSocket non autorisée'));
      }
    });
  }

  @SubscribeMessage('tracking:join')
  async joinTracking(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    const user = this.requireAuthenticatedClient(socket);
    const { deliveryId } = await this.validateRoomPayload(payload);

    try {
      const tracking = await this.trackingService.getDeliveryTracking(
        deliveryId,
        user.id,
      );
      await socket.join(this.room(deliveryId));

      return {
        joined: true,
        deliveryId,
        location: tracking.location,
      };
    } catch (error) {
      this.throwWebSocketBusinessError(error);
    }
  }

  @SubscribeMessage('tracking:leave')
  async leaveTracking(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    this.requireAuthenticatedUser(socket);
    const { deliveryId } = await this.validateRoomPayload(payload);
    await socket.leave(this.room(deliveryId));

    return { left: true, deliveryId };
  }

  broadcastLocation(location: PublicTrackingLocation): void {
    try {
      this.server
        ?.to(this.room(location.deliveryId))
        .emit('tracking:location', location);
    } catch (error) {
      this.logBroadcastFailure('tracking:location', location.deliveryId, error);
    }
  }

  broadcastEnded(deliveryId: string): void {
    try {
      this.server
        ?.to(this.room(deliveryId))
        .emit('tracking:ended', { deliveryId, status: 'DELIVERED' });
    } catch (error) {
      this.logBroadcastFailure('tracking:ended', deliveryId, error);
    }
  }

  private requireAuthenticatedClient(
    socket: AuthenticatedSocket,
  ): AuthenticatedUser {
    const user = this.requireAuthenticatedUser(socket);

    if (user.role !== UserRole.CLIENT) {
      throw new WsException('Le tracking WebSocket est réservé aux clients');
    }

    return user;
  }

  private requireAuthenticatedUser(
    socket: AuthenticatedSocket,
  ): AuthenticatedUser {
    const user = socket.data.user;

    if (!user) {
      throw new WsException('Socket non authentifié');
    }

    return user;
  }

  private async validateRoomPayload(
    payload: unknown,
  ): Promise<TrackingRoomDto> {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new WsException('Payload tracking invalide');
    }

    const dto = plainToInstance(TrackingRoomDto, payload);
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      throw new WsException('deliveryId doit être un UUID valide');
    }

    return dto;
  }

  private throwWebSocketBusinessError(error: unknown): never {
    if (error instanceof HttpException) {
      throw new WsException({
        statusCode: error.getStatus(),
        message: error.message,
      });
    }

    this.logger.error(
      'Erreur inattendue pendant la souscription au tracking',
      error instanceof Error ? error.stack : undefined,
    );
    throw new WsException('Erreur de tracking');
  }

  private room(deliveryId: string): string {
    return `delivery:${deliveryId}`;
  }

  private logBroadcastFailure(
    event: string,
    deliveryId: string,
    error: unknown,
  ): void {
    this.logger.error(
      `Échec de diffusion ${event} pour la livraison ${deliveryId}`,
      error instanceof Error ? error.stack : undefined,
    );
  }
}
