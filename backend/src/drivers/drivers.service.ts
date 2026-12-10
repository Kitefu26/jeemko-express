import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';

import { User, UserRole, UserStatus } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { DriverSelfAvailability } from './dto/update-driver-availability.dto.js';
import { Driver, DriverAvailability } from './entities/driver.entity.js';

@Injectable()
export class DriversService {
  constructor(
    @InjectRepository(Driver)
    private readonly driversRepository: Repository<Driver>,
    private readonly usersService: UsersService,
  ) {}

  async findByUserId(userId: string): Promise<Driver> {
    const driver = await this.driversRepository.findOne({
      where: { userId },
    });

    if (!driver) {
      throw new NotFoundException('Profil livreur introuvable');
    }

    return driver;
  }

  async findById(id: string): Promise<Driver> {
    const driver = await this.driversRepository.findOne({
      where: { id },
    });

    if (!driver) {
      throw new NotFoundException('Livreur introuvable');
    }

    return driver;
  }

  async findAvailable() {
    const drivers = await this.driversRepository.find({
      where: { availability: DriverAvailability.AVAILABLE },
      order: { createdAt: 'ASC' },
    });

    const profiles = await Promise.all(
      drivers.map(async (driver) => {
        const user = await this.usersService.findById(driver.userId);

        if (
          !user ||
          user.role !== UserRole.DRIVER ||
          user.status !== UserStatus.ACTIVE
        ) {
          return null;
        }

        return {
          driverId: driver.id,
          userId: driver.userId,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          vehicleType: driver.vehicleType,
          vehicleRegistration: driver.vehicleRegistration,
          avatarUrl: null,
          availability: driver.availability,
        };
      }),
    );

    return profiles.filter((profile) => profile !== null);
  }

  async findAvailableForAssignment(
    id: string,
    manager: EntityManager,
  ): Promise<Driver> {
    const driver = await manager.getRepository(Driver).findOne({
      where: { id },
    });

    if (!driver) {
      throw new NotFoundException('Livreur introuvable');
    }

    if (driver.availability !== DriverAvailability.AVAILABLE) {
      throw new ConflictException('Le livreur n’est pas disponible');
    }

    const user = await manager.getRepository(User).findOne({
      where: { id: driver.userId },
    });

    if (
      !user ||
      user.role !== UserRole.DRIVER ||
      user.status !== UserStatus.ACTIVE
    ) {
      throw new ConflictException('Le compte du livreur n’est pas actif');
    }

    return driver;
  }

  async findByUserIdInTransaction(
    userId: string,
    manager: EntityManager,
    lock = false,
  ): Promise<Driver> {
    const driver = await manager.getRepository(Driver).findOne({
      where: { userId },
      ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}),
    });

    if (!driver) {
      throw new NotFoundException('Profil livreur introuvable');
    }

    return driver;
  }

  async getProfile(userId: string) {
    const [driver, user] = await Promise.all([
      this.findByUserId(userId),
      this.usersService.findById(userId),
    ]);

    if (!user) {
      throw new NotFoundException('Utilisateur livreur introuvable');
    }

    return {
      id: driver.id,
      userId: driver.userId,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      vehicleType: driver.vehicleType,
      vehicleRegistration: driver.vehicleRegistration,
      availability: driver.availability,
    };
  }

  async updateAvailability(
    userId: string,
    availability: DriverSelfAvailability,
  ) {
    const driver = await this.findByUserId(userId);

    if (driver.availability === DriverAvailability.BUSY) {
      throw new ConflictException(
        'Un livreur occupé ne peut pas modifier sa disponibilité',
      );
    }

    driver.availability =
      availability === DriverSelfAvailability.AVAILABLE
        ? DriverAvailability.AVAILABLE
        : DriverAvailability.OFFLINE;

    await this.driversRepository.save(driver);

    return this.getProfile(userId);
  }
}
