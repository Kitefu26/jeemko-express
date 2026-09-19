import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';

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
});
