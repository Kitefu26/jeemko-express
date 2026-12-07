import { Test, type TestingModule } from '@nestjs/testing';

import { ZonesController } from './zones.controller.js';
import { ZonesService } from './zones.service.js';

describe('ZonesController', () => {
  let controller: ZonesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ZonesController],
      providers: [
        {
          provide: ZonesService,
          useValue: {
            findAllActiveZones: vi.fn(),
            findAllActiveLocalities: vi.fn(),
            findLocalitiesByZone: vi.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ZonesController>(ZonesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
