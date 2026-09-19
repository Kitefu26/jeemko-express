import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

import { PricingRule } from './entities/pricing-rule.entity.js';
import type { Locality } from '../zones/entities/locality.entity.js';
import { ZonesService } from '../zones/zones.service.js';

@Injectable()
export class PricingService {
  constructor(
    private readonly zonesService: ZonesService,

    @InjectRepository(PricingRule)
    private readonly pricingRulesRepository: Repository<PricingRule>,
  ) {}

  async calculatePrice(pickupLocalityId: string, deliveryLocalityId: string) {
    const [pickupLocality, deliveryLocality] = await Promise.all([
      this.findActiveLocality(pickupLocalityId, 'départ'),
      this.findActiveLocality(deliveryLocalityId, 'destination'),
    ]);

    const pricingRule = await this.pricingRulesRepository.findOne({
      where: {
        pickupZoneId: pickupLocality.zoneId,
        deliveryZoneId: deliveryLocality.zoneId,
        isActive: true,
      },
    });

    if (!pricingRule) {
      throw new NotFoundException(
        'Aucun tarif actif pour les zones de départ et de destination',
      );
    }

    return {
      pickup: {
        localityId: pickupLocality.id,
        locality: pickupLocality.name,
        zoneId: pickupLocality.zone.id,
        zone: pickupLocality.zone.name,
      },
      delivery: {
        localityId: deliveryLocality.id,
        locality: deliveryLocality.name,
        zoneId: deliveryLocality.zone.id,
        zone: deliveryLocality.zone.name,
      },
      price: Number(pricingRule.price),
      currency: 'XOF',
    };
  }

  private async findActiveLocality(
    localityId: string,
    type: 'départ' | 'destination',
  ): Promise<Locality> {
    try {
      return await this.zonesService.findActiveLocalityById(localityId);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException(
          `La localité de ${type} est introuvable ou inactive`,
        );
      }

      throw error;
    }
  }
}
