import { IsUUID } from 'class-validator';

export class TrackingRoomDto {
  @IsUUID()
  deliveryId: string;
}
