import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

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

    driver.availability =
      availability === DriverSelfAvailability.AVAILABLE
        ? DriverAvailability.AVAILABLE
        : DriverAvailability.OFFLINE;

    await this.driversRepository.save(driver);

    return this.getProfile(userId);
  }
}
