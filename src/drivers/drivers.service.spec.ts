import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';

import { User, UserRole, UserStatus } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { DriverSelfAvailability } from './dto/update-driver-availability.dto.js';
import { DriversService } from './drivers.service.js';
import { Driver, DriverAvailability } from './entities/driver.entity.js';

describe('DriversService', () => {
  const userId = '30000000-0000-4000-8000-000000000001';
  const driverId = '50000000-0000-4000-8000-000000000001';

  let service: DriversService;

  const driver = {
    id: driverId,
    userId,
    vehicleType: 'MOTO',
    vehicleRegistration: 'DK-1234-AB',
    availability: DriverAvailability.OFFLINE,
  };

  const driversRepository = {
    find: vi.fn(),
    findOne: vi.fn(),
    save: vi.fn(),
  };

  const usersService = {
    findById: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    driver.availability = DriverAvailability.OFFLINE;
    driversRepository.findOne.mockResolvedValue(driver);
    driversRepository.save.mockImplementation(async (value) => value);
    usersService.findById.mockResolvedValue({
      id: userId,
      firstName: 'Moussa',
      lastName: 'Diop',
      phone: '+221770000000',
      passwordHash: 'must-not-be-exposed',
      role: UserRole.DRIVER,
      status: UserStatus.ACTIVE,
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DriversService,
        {
          provide: getRepositoryToken(Driver),
          useValue: driversRepository,
        },
        {
          provide: UsersService,
          useValue: usersService,
        },
      ],
    }).compile();

    service = module.get<DriversService>(DriversService);
  });

  it('returns a safe driver profile by authenticated user id', async () => {
    const profile = await service.getProfile(userId);

    expect(profile).toEqual({
      id: driverId,
      userId,
      firstName: 'Moussa',
      lastName: 'Diop',
      phone: '+221770000000',
      vehicleType: 'MOTO',
      vehicleRegistration: 'DK-1234-AB',
      availability: DriverAvailability.OFFLINE,
    });
    expect(profile).not.toHaveProperty('passwordHash');
    expect(driversRepository.findOne).toHaveBeenCalledWith({
      where: { userId },
    });
  });

  it('throws a clear error when the driver profile does not exist', async () => {
    driversRepository.findOne.mockResolvedValue(null);

    await expect(service.getProfile(userId)).rejects.toThrow(
      'Profil livreur introuvable',
    );
  });

  it('finds a driver by driver id for future workflows', async () => {
    await expect(service.findById(driverId)).resolves.toBe(driver);
    expect(driversRepository.findOne).toHaveBeenCalledWith({
      where: { id: driverId },
    });
  });

  it('updates OFFLINE to AVAILABLE', async () => {
    const profile = await service.updateAvailability(
      userId,
      DriverSelfAvailability.AVAILABLE,
    );

    expect(driversRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ availability: DriverAvailability.AVAILABLE }),
    );
    expect(profile.availability).toBe(DriverAvailability.AVAILABLE);
  });

  it('updates AVAILABLE to OFFLINE', async () => {
    driver.availability = DriverAvailability.AVAILABLE;

    const profile = await service.updateAvailability(
      userId,
      DriverSelfAvailability.OFFLINE,
    );

    expect(driversRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ availability: DriverAvailability.OFFLINE }),
    );
    expect(profile.availability).toBe(DriverAvailability.OFFLINE);
  });

  it.each([DriverSelfAvailability.AVAILABLE, DriverSelfAvailability.OFFLINE])(
    'prevents a BUSY driver from manually switching to %s',
    async (availability) => {
      driver.availability = DriverAvailability.BUSY;

      await expect(
        service.updateAvailability(userId, availability),
      ).rejects.toThrow(
        'Un livreur occupé ne peut pas modifier sa disponibilité',
      );
      expect(driversRepository.save).not.toHaveBeenCalled();
    },
  );

  it('lists only available drivers backed by active DRIVER accounts', async () => {
    const validDriver = {
      ...driver,
      availability: DriverAvailability.AVAILABLE,
      createdAt: new Date('2026-01-01'),
    };
    const invalidDriver = {
      ...validDriver,
      id: '50000000-0000-4000-8000-000000000002',
      userId: '30000000-0000-4000-8000-000000000002',
    };
    driversRepository.find.mockResolvedValue([validDriver, invalidDriver]);
    usersService.findById
      .mockResolvedValueOnce({
        id: userId,
        firstName: 'Moussa',
        lastName: 'Diop',
        phone: '+221770000000',
        role: UserRole.DRIVER,
        status: UserStatus.ACTIVE,
      })
      .mockResolvedValueOnce({
        role: UserRole.DRIVER,
        status: UserStatus.SUSPENDED,
      });

    const result = await service.findAvailable();

    expect(driversRepository.find).toHaveBeenCalledWith({
      where: { availability: DriverAvailability.AVAILABLE },
      order: { createdAt: 'ASC' },
    });
    expect(result).toEqual([
      expect.objectContaining({
        driverId,
        userId,
        availability: DriverAvailability.AVAILABLE,
      }),
    ]);
  });

  it('validates an available driver and active account in the transaction', async () => {
    const availableDriver = {
      ...driver,
      availability: DriverAvailability.AVAILABLE,
    };
    const driverRepository = {
      findOne: vi.fn().mockResolvedValue(availableDriver),
    };
    const userRepository = {
      findOne: vi.fn().mockResolvedValue({
        id: userId,
        role: UserRole.DRIVER,
        status: UserStatus.ACTIVE,
      }),
    };
    const manager = {
      getRepository: vi.fn((entity) =>
        entity === Driver ? driverRepository : userRepository,
      ),
    };

    await expect(
      service.findAvailableForAssignment(driverId, manager as never),
    ).resolves.toBe(availableDriver);
    expect(manager.getRepository).toHaveBeenCalledWith(User);
  });

  it('rejects an unknown driver during assignment', async () => {
    const manager = {
      getRepository: vi.fn(() => ({
        findOne: vi.fn().mockResolvedValue(null),
      })),
    };

    await expect(
      service.findAvailableForAssignment(driverId, manager as never),
    ).rejects.toThrow('Livreur introuvable');
  });

  it('rejects an offline driver during assignment', async () => {
    const manager = {
      getRepository: vi.fn(() => ({
        findOne: vi.fn().mockResolvedValue(driver),
      })),
    };

    await expect(
      service.findAvailableForAssignment(driverId, manager as never),
    ).rejects.toThrow('Le livreur n’est pas disponible');
  });

  it('rejects a driver linked to an inactive account', async () => {
    const availableDriver = {
      ...driver,
      availability: DriverAvailability.AVAILABLE,
    };
    const manager = {
      getRepository: vi.fn((entity) => ({
        findOne: vi
          .fn()
          .mockResolvedValue(
            entity === Driver
              ? availableDriver
              : { role: UserRole.DRIVER, status: UserStatus.SUSPENDED },
          ),
      })),
    };

    await expect(
      service.findAvailableForAssignment(driverId, manager as never),
    ).rejects.toThrow('Le compte du livreur n’est pas actif');
  });

  it('finds and locks a driver profile inside a transaction', async () => {
    const transactionalRepository = {
      findOne: vi.fn().mockResolvedValue(driver),
    };
    const manager = {
      getRepository: vi.fn().mockReturnValue(transactionalRepository),
    };

    await expect(
      service.findByUserIdInTransaction(userId, manager as never, true),
    ).resolves.toBe(driver);
    expect(transactionalRepository.findOne).toHaveBeenCalledWith({
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });
  });

  it('returns 404 when no transactional driver profile exists', async () => {
    const manager = {
      getRepository: vi.fn().mockReturnValue({
        findOne: vi.fn().mockResolvedValue(null),
      }),
    };

    await expect(
      service.findByUserIdInTransaction(userId, manager as never),
    ).rejects.toThrow('Profil livreur introuvable');
  });
});
