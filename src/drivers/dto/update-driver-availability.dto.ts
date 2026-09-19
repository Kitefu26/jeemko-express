import { IsEnum } from 'class-validator';

export enum DriverSelfAvailability {
  OFFLINE = 'OFFLINE',
  AVAILABLE = 'AVAILABLE',
}

export class UpdateDriverAvailabilityDto {
  @IsEnum(DriverSelfAvailability)
  availability: DriverSelfAvailability;
}
