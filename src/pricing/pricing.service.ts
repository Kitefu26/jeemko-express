import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

import type { GetPricingQuoteDto } from './dto/get-pricing-quote.dto.js';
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

  async getQuote(dto: GetPricingQuoteDto) {
    const [pickupLocality, deliveryLocality] = await Promise.all([
      this.findActiveLocality(dto.pickupLocalityId, 'départ'),
      this.findActiveLocality(dto.deliveryLocalityId, 'destination'),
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
      pickupLocality: {
        id: pickupLocality.id,
        name: pickupLocality.name,
        zone: {
          id: pickupLocality.zone.id,
          name: pickupLocality.zone.name,
        },
      },
      deliveryLocality: {
        id: deliveryLocality.id,
        name: deliveryLocality.name,
        zone: {
          id: deliveryLocality.zone.id,
          name: deliveryLocality.zone.name,
        },
      },
      price: pricingRule.price,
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
