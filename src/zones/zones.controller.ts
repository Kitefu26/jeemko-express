import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';

import { ZonesService } from './zones.service.js';

@Controller('zones')
export class ZonesController {
  constructor(private readonly zonesService: ZonesService) {}

  @Get()
  findAllZones() {
    return this.zonesService.findAllActiveZones();
  }

  @Get('localities')
  findAllLocalities() {
    return this.zonesService.findAllActiveLocalities();
  }

  @Get(':zoneId/localities')
  findLocalitiesByZone(@Param('zoneId', ParseUUIDPipe) zoneId: string) {
    return this.zonesService.findLocalitiesByZone(zoneId);
  }
}
