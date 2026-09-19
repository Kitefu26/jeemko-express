import { Test, type TestingModule } from '@nestjs/testing';

import { PricingController } from './pricing.controller.js';
import { PricingService } from './pricing.service.js';

describe('PricingController', () => {
  let controller: PricingController;

  const pricingService = {
    calculatePrice: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PricingController],
      providers: [
        {
          provide: PricingService,
          useValue: pricingService,
        },
      ],
    }).compile();

    controller = module.get<PricingController>(PricingController);
  });

  it('delegates quote calculation to the service', async () => {
    const dto = {
      pickupLocalityId: '20000000-0000-4000-8000-000000000002',
      deliveryLocalityId: '20000000-0000-4000-8000-000000000001',
    };
    const quote = { price: 2000, currency: 'XOF' };

    pricingService.calculatePrice.mockResolvedValue(quote);

    await expect(controller.getQuote(dto)).resolves.toBe(quote);
    expect(pricingService.calculatePrice).toHaveBeenCalledWith(
      dto.pickupLocalityId,
      dto.deliveryLocalityId,
    );
  });
});
