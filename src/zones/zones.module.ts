import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DeliveryZone } from './entities/delivery-zone.entity.js';
import { Locality } from './entities/locality.entity.js';
import { ZonesController } from './zones.controller.js';
import { ZonesService } from './zones.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DeliveryZone,
      Locality,
    ]),
  ],
  controllers: [ZonesController],
  providers: [ZonesService],
  exports: [ZonesService],
})
export class ZonesModule {}