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
      service.calculatePrice(
        '20000000-0000-4000-8000-000000000002',
        '20000000-0000-4000-8000-000000000001',
      ),
    ).resolves.toEqual({
      pickup: {
        localityId: '20000000-0000-4000-8000-000000000002',
        locality: 'Liberté 6',
        zoneId: '10000000-0000-4000-8000-000000000002',
        zone: 'Zone B',
      },
      delivery: {
        localityId: '20000000-0000-4000-8000-000000000001',
        locality: 'Almadies',
        zoneId: '10000000-0000-4000-8000-000000000001',
        zone: 'Zone A',
      },
      price: 2000,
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
      service.calculatePrice(
        '20000000-0000-4000-8000-000000000002',
        '20000000-0000-4000-8000-000000000001',
      ),
    ).rejects.toThrow('La localité de départ est introuvable ou inactive');
  });

  it('identifies an inactive or missing delivery locality', async () => {
    zonesService.findActiveLocalityById
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new NotFoundException());

    await expect(
      service.calculatePrice(
        '20000000-0000-4000-8000-000000000002',
        '20000000-0000-4000-8000-000000000001',
      ),
    ).rejects.toThrow('La localité de destination est introuvable ou inactive');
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
      service.calculatePrice(
        '20000000-0000-4000-8000-000000000002',
        '20000000-0000-4000-8000-000000000001',
      ),
    ).rejects.toThrow(
      'Aucun tarif actif pour les zones de départ et de destination',
    );
  });

  it('uses the same zone as pickup and delivery when applicable', async () => {
    zonesService.findActiveLocalityById
      .mockResolvedValueOnce({
        id: '20000000-0000-4000-8000-000000000001',
        name: 'Almadies',
        zoneId: '10000000-0000-4000-8000-000000000001',
        zone: {
          id: '10000000-0000-4000-8000-000000000001',
          name: 'Zone A',
        },
      })
      .mockResolvedValueOnce({
        id: '20000000-0000-4000-8000-000000000003',
        name: 'Ngor',
        zoneId: '10000000-0000-4000-8000-000000000001',
        zone: {
          id: '10000000-0000-4000-8000-000000000001',
          name: 'Zone A',
        },
      });
    pricingRulesRepository.findOne.mockResolvedValue({ price: '1500.00' });

    const quote = await service.calculatePrice(
      '20000000-0000-4000-8000-000000000001',
      '20000000-0000-4000-8000-000000000003',
    );

    expect(quote.price).toBe(1500);
    expect(pricingRulesRepository.findOne).toHaveBeenCalledWith({
      where: {
        pickupZoneId: '10000000-0000-4000-8000-000000000001',
        deliveryZoneId: '10000000-0000-4000-8000-000000000001',
        isActive: true,
      },
    });
  });
});
