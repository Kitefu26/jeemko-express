import { Controller, Get, Query } from '@nestjs/common';

import { GetPricingQuoteDto } from './dto/get-pricing-quote.dto.js';
import { PricingService } from './pricing.service.js';

@Controller('pricing')
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('quote')
  getQuote(@Query() dto: GetPricingQuoteDto) {
    return this.pricingService.getQuote(dto);
  }
}
