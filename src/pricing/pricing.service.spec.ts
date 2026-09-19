import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';

import { PricingRule } from './entities/pricing-rule.entity.js';
import { PricingService } from './pricing.service.js';
import { ZonesService } from '../zones/zones.service.js';

describe('PricingService', () => {
  let service: PricingService;

  const zonesService = {
    findActiveLocalityById: vi.fn(),
  };

  const pricingRulesRepository = {
    findOne: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PricingService,
        {
          provide: ZonesService,
          useValue: zonesService,
        },
        {
          provide: getRepositoryToken(PricingRule),
          useValue: pricingRulesRepository,
        },
      ],
    }).compile();

    service = module.get<PricingService>(PricingService);
  });

  it('returns the active price for the localities zones', async () => {
    zonesService.findActiveLocalityById
      .mockResolvedValueOnce({
        id: '20000000-0000-4000-8000-000000000002',
        name: 'Liberté 6',
        zoneId: '10000000-0000-4000-8000-000000000002',
        zone: {
          id: '10000000-0000-4000-8000-000000000002',
          name: 'Zone B',
        },
      })
      .mockResolvedValueOnce({
        id: '20000000-0000-4000-8000-000000000001',
        name: 'Almadies',
        zoneId: '10000000-0000-4000-8000-000000000001',
        zone: {
          id: '10000000-0000-4000-8000-000000000001',
          name: 'Zone A',
        },
      });

    pricingRulesRepository.findOne.mockResolvedValue({ price: '2000.00' });

    await expect(
      service.getQuote({
        pickupLocalityId: '20000000-0000-4000-8000-000000000002',
        deliveryLocalityId: '20000000-0000-4000-8000-000000000001',
      }),
    ).resolves.toEqual({
      pickupLocality: {
        id: '20000000-0000-4000-8000-000000000002',
        name: 'Liberté 6',
        zone: {
          id: '10000000-0000-4000-8000-000000000002',
          name: 'Zone B',
        },
      },
      deliveryLocality: {
        id: '20000000-0000-4000-8000-000000000001',
        name: 'Almadies',
        zone: {
          id: '10000000-0000-4000-8000-000000000001',
          name: 'Zone A',
        },
      },
      price: '2000.00',
      currency: 'XOF',
    });

    expect(pricingRulesRepository.findOne).toHaveBeenCalledWith({
      where: {
        pickupZoneId: '10000000-0000-4000-8000-000000000002',
        deliveryZoneId: '10000000-0000-4000-8000-000000000001',
        isActive: true,
      },
    });
  });

  it('identifies an inactive or missing pickup locality', async () => {
    zonesService.findActiveLocalityById
      .mockRejectedValueOnce(new NotFoundException())
      .mockResolvedValueOnce({});

    await expect(
      service.getQuote({
        pickupLocalityId: '20000000-0000-4000-8000-000000000002',
        deliveryLocalityId: '20000000-0000-4000-8000-000000000001',
      }),
    ).rejects.toThrow('La localité de départ est introuvable ou inactive');
  });

  it('rejects a route without an active pricing rule', async () => {
    zonesService.findActiveLocalityById
      .mockResolvedValueOnce({
        zoneId: '10000000-0000-4000-8000-000000000002',
      })
      .mockResolvedValueOnce({
        zoneId: '10000000-0000-4000-8000-000000000001',
      });
    pricingRulesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.getQuote({
        pickupLocalityId: '20000000-0000-4000-8000-000000000002',
        deliveryLocalityId: '20000000-0000-4000-8000-000000000001',
      }),
    ).rejects.toThrow(
      'Aucun tarif actif pour les zones de départ et de destination',
    );
  });
});
