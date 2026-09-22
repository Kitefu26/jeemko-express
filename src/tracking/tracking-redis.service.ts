import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RedisClientType } from 'redis';

import type { RealtimeTrackingLocation } from './interfaces/realtime-tracking-location.interface.js';
import {
  DEFAULT_TRACKING_REDIS_TTL_SECONDS,
  TRACKING_REDIS_CLIENT,
} from './tracking-redis.constants.js';

export type TrackingRedisClient = Pick<
  RedisClientType,
  'connect' | 'del' | 'get' | 'isOpen' | 'quit' | 'set'
>;

@Injectable()
export class TrackingRedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TrackingRedisService.name);
  private readonly ttlSeconds: number;

  constructor(
    @Inject(TRACKING_REDIS_CLIENT)
    private readonly client: TrackingRedisClient | null,
    configService: ConfigService,
  ) {
    const configuredTtl = configService.get<string>(
      'TRACKING_REDIS_TTL_SECONDS',
    );
    const ttl =
      configuredTtl === undefined
        ? DEFAULT_TRACKING_REDIS_TTL_SECONDS
        : Number(configuredTtl);

    if (!Number.isInteger(ttl) || ttl <= 0) {
      throw new Error(
        'TRACKING_REDIS_TTL_SECONDS doit être un entier strictement positif',
      );
    }

    this.ttlSeconds = ttl;
  }

  async onModuleInit(): Promise<void> {
    if (!this.client) {
      this.logger.warn(
        'REDIS_URL absent : le tracking temps réel utilise le fallback PostgreSQL',
      );
      return;
    }

    try {
      await this.ensureConnected();
    } catch (error) {
      this.logger.error(
        'Connexion Redis indisponible au démarrage ; fallback PostgreSQL actif',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.client?.isOpen) return;

    try {
      await this.client.quit();
    } catch (error) {
      this.logger.error(
        'Erreur pendant la fermeture du client Redis',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  async setLatestLocation(location: RealtimeTrackingLocation): Promise<void> {
    const client = await this.ensureConnected();
    await client.set(this.key(location.deliveryId), JSON.stringify(location), {
      expiration: { type: 'EX', value: this.ttlSeconds },
    });
  }

  async getLatestLocation(
    deliveryId: string,
  ): Promise<RealtimeTrackingLocation | null> {
    const client = await this.ensureConnected();
    const value = await client.get(this.key(deliveryId));

    if (value === null) return null;

    try {
      const parsed: unknown = JSON.parse(value);

      if (!this.isValidLocation(parsed, deliveryId)) {
        this.logger.warn(
          `Position Redis invalide pour la livraison ${deliveryId}`,
        );
        await this.deleteCorruptedValue(deliveryId);
        return null;
      }

      return parsed;
    } catch {
      this.logger.warn(
        `Position Redis illisible pour la livraison ${deliveryId}`,
      );
      await this.deleteCorruptedValue(deliveryId);
      return null;
    }
  }

  async deleteLatestLocation(deliveryId: string): Promise<void> {
    const client = await this.ensureConnected();
    await client.del(this.key(deliveryId));
  }

  static key(deliveryId: string): string {
    return `tracking:delivery:${deliveryId}:latest`;
  }

  private key(deliveryId: string): string {
    return TrackingRedisService.key(deliveryId);
  }

  private async ensureConnected(): Promise<TrackingRedisClient> {
    if (!this.client) {
      throw new Error('Redis non configuré');
    }

    if (!this.client.isOpen) {
      await this.client.connect();
    }

    return this.client;
  }

  private async deleteCorruptedValue(deliveryId: string): Promise<void> {
    try {
      await this.client?.del(this.key(deliveryId));
    } catch {
      // La valeur corrompue sera ignorée même si sa suppression échoue.
    }
  }

  private isValidLocation(
    value: unknown,
    deliveryId: string,
  ): value is RealtimeTrackingLocation {
    if (!value || typeof value !== 'object') return false;

    const location = value as Partial<RealtimeTrackingLocation>;

    return (
      location.deliveryId === deliveryId &&
      typeof location.driverId === 'string' &&
      typeof location.latitude === 'number' &&
      Number.isFinite(location.latitude) &&
      location.latitude >= -90 &&
      location.latitude <= 90 &&
      typeof location.longitude === 'number' &&
      Number.isFinite(location.longitude) &&
      location.longitude >= -180 &&
      location.longitude <= 180 &&
      typeof location.recordedAt === 'string' &&
      !Number.isNaN(Date.parse(location.recordedAt))
    );
  }
}
