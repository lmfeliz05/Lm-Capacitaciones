import { Transform } from 'class-transformer';
import { IsEnum, IsOptional } from 'class-validator';

export enum OrderStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export class ListOrdersQueryDto {
  @IsOptional()
  @Transform(({ value }: { value: string | undefined }) =>
    value?.trim().toLowerCase(),
  )
  @IsEnum(OrderStatus)
  status?: OrderStatus;
}
