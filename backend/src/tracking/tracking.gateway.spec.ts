import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { WsException } from '@nestjs/websockets';

import { AuthService } from '../auth/auth.service.js';
import { UserRole } from '../users/entities/user.entity.js';
import { TrackingGateway } from './tracking.gateway.js';
import { TrackingService } from './tracking.service.js';

describe('TrackingGateway', () => {
  const customerId = '30000000-0000-4000-8000-000000000001';
  const deliveryId = '40000000-0000-4000-8000-000000000001';
  const location = {
    latitude: 14.7167,
    longitude: -17.4677,
    recordedAt: '2026-09-22T10:00:00.000Z',
  };

  let gateway: TrackingGateway;
  const authService = {
    verifyAccessToken: vi.fn(),
  };
  const trackingService = {
    getDeliveryTracking: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrackingGateway,
        { provide: AuthService, useValue: authService },
        { provide: TrackingService, useValue: trackingService },
      ],
    }).compile();

    gateway = module.get(TrackingGateway);
    authService.verifyAccessToken.mockResolvedValue({
      id: customerId,
      phone: '+221770000000',
      role: UserRole.CLIENT,
    });
    trackingService.getDeliveryTracking.mockResolvedValue({
      deliveryId,
      trackingNumber: 'JEX-20260922-ABCDEF123456',
      status: 'ACCEPTED',
      location,
    });
  });

  function socket(role = UserRole.CLIENT) {
    return {
      data: {
        user: { id: customerId, phone: '+221770000000', role },
      },
      handshake: { auth: { token: 'access-token' } },
      join: vi.fn(),
      leave: vi.fn(),
    };
  }

  function installMiddleware() {
    let middleware:
      | ((
          socketValue: unknown,
          next: (error?: Error) => void,
        ) => void | Promise<void>)
      | undefined;
    const server = {
      use: vi.fn((callback) => {
        middleware = callback;
      }),
    };

    gateway.afterInit(server as never);
    return () => middleware;
  }

  it('authenticates a valid CLIENT access token during handshake', async () => {
    const getMiddleware = installMiddleware();
    const client = socket();
    client.data = {} as typeof client.data;
    const next = vi.fn();

    await getMiddleware()?.(client, next);

    expect(authService.verifyAccessToken).toHaveBeenCalledWith('access-token');
    expect(client.data.user?.id).toBe(customerId);
    expect(next).toHaveBeenCalledWith();
  });

  it.each([
    ['missing', undefined],
    ['invalid', 'invalid-token'],
    ['expired', 'expired-token'],
  ])('refuses a %s access token', async (_label, token) => {
    authService.verifyAccessToken.mockRejectedValue(
      new UnauthorizedException(),
    );
    const getMiddleware = installMiddleware();
    const client = socket();
    client.handshake.auth.token = token as string;
    const next = vi.fn();

    await getMiddleware()?.(client, next);

    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  it('allows the owner CLIENT to join and returns the latest location', async () => {
    const client = socket();

    await expect(
      gateway.joinTracking(client as never, { deliveryId }),
    ).resolves.toEqual({ joined: true, deliveryId, location });
    expect(client.join).toHaveBeenCalledWith(`delivery:${deliveryId}`);
    expect(trackingService.getDeliveryTracking).toHaveBeenCalledWith(
      deliveryId,
      customerId,
    );
  });

  it.each([UserRole.DRIVER, UserRole.ADMIN])(
    'refuses room join for role %s',
    async (role) => {
      await expect(
        gateway.joinTracking(socket(role) as never, { deliveryId }),
      ).rejects.toBeInstanceOf(WsException);
    },
  );

  it('does not expose another customer delivery', async () => {
    trackingService.getDeliveryTracking.mockRejectedValue(
      new NotFoundException('Livraison introuvable'),
    );

    await expect(
      gateway.joinTracking(socket() as never, { deliveryId }),
    ).rejects.toBeInstanceOf(WsException);
  });

  it('refuses a non-trackable delivery', async () => {
    trackingService.getDeliveryTracking.mockRejectedValue(
      new ConflictException('Tracking non actif'),
    );

    await expect(
      gateway.joinTracking(socket() as never, { deliveryId }),
    ).rejects.toBeInstanceOf(WsException);
  });

  it.each([{ deliveryId: 'invalid' }, { deliveryId, customerId }, {}])(
    'refuses an invalid room payload',
    async (payload) => {
      await expect(
        gateway.joinTracking(socket() as never, payload),
      ).rejects.toBeInstanceOf(WsException);
    },
  );

  it('broadcasts a position only to its delivery room', () => {
    const emit = vi.fn();
    const to = vi.fn().mockReturnValue({ emit });
    Object.defineProperty(gateway, 'server', { value: { to } });
    const event = { deliveryId, ...location };

    gateway.broadcastLocation(event);

    expect(to).toHaveBeenCalledWith(`delivery:${deliveryId}`);
    expect(emit).toHaveBeenCalledWith('tracking:location', event);
  });

  it('leaves only the requested delivery room', async () => {
    const client = socket();

    await expect(
      gateway.leaveTracking(client as never, { deliveryId }),
    ).resolves.toEqual({ left: true, deliveryId });
    expect(client.leave).toHaveBeenCalledWith(`delivery:${deliveryId}`);
  });

  it('emits tracking:ended to the delivery room', () => {
    const emit = vi.fn();
    const to = vi.fn().mockReturnValue({ emit });
    Object.defineProperty(gateway, 'server', { value: { to } });

    gateway.broadcastEnded(deliveryId);

    expect(to).toHaveBeenCalledWith(`delivery:${deliveryId}`);
    expect(emit).toHaveBeenCalledWith('tracking:ended', {
      deliveryId,
      status: 'DELIVERED',
    });
  });
});
