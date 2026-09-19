import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DeliveryZone } from './entities/delivery-zone.entity.js';
import { Locality } from './entities/locality.entity.js';

@Injectable()
export class ZonesService {
  constructor(
    @InjectRepository(DeliveryZone)
    private readonly zonesRepository: Repository<DeliveryZone>,

    @InjectRepository(Locality)
    private readonly localitiesRepository: Repository<Locality>,
  ) {}

  async findAllActiveZones() {
    return this.zonesRepository.find({
      where: {
        isActive: true,
      },
      order: {
        name: 'ASC',
      },
    });
  }

  async findAllActiveLocalities() {
    return this.localitiesRepository.find({
      where: {
        isActive: true,
      },
      relations: {
        zone: true,
      },
      order: {
        name: 'ASC',
      },
    });
  }

  async findLocalitiesByZone(zoneId: string) {
    const zone = await this.zonesRepository.findOne({
      where: {
        id: zoneId,
        isActive: true,
      },
    });

    if (!zone) {
      throw new NotFoundException('Zone de livraison introuvable');
    }

    return this.localitiesRepository.find({
      where: {
        zoneId,
        isActive: true,
      },
      order: {
        name: 'ASC',
      },
    });
  }

  async findActiveLocalityById(id: string) {
    const locality = await this.localitiesRepository.findOne({
      where: {
        id,
        isActive: true,
      },
      relations: {
        zone: true,
      },
    });

    if (!locality) {
      throw new NotFoundException('Localité introuvable');
    }

    return locality;
  }
}
