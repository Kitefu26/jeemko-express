import { IsUUID } from 'class-validator';

export class GetPricingQuoteDto {
  @IsUUID()
  pickupLocalityId: string;

  @IsUUID()
  deliveryLocalityId: string;
}
