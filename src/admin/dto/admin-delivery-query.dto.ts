import { IsEnum, IsOptional } from 'class-validator';

import { DeliveryStatus } from '../../deliveries/entities/delivery.entity.js';

export class AdminDeliveryQueryDto {
  @IsOptional()
  @IsEnum(DeliveryStatus)
  status?: DeliveryStatus;
}
