import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateDeliveryDto {
  @IsUUID()
  pickupLocalityId: string;

  @IsString()
  @IsNotEmpty()
  pickupAddress: string;

  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-90)
  @Max(90)
  pickupLatitude: number;

  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-180)
  @Max(180)
  pickupLongitude: number;

  @IsUUID()
  deliveryLocalityId: string;

  @IsString()
  @IsNotEmpty()
  deliveryAddress: string;

  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-90)
  @Max(90)
  deliveryLatitude: number;

  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-180)
  @Max(180)
  deliveryLongitude: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  recipientName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  recipientPhone: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  packageType?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  packageDescription?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999.99)
  packageWeight?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  customerNotes?: string;
}
