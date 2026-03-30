import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ConfirmOrderDto {
  @IsOptional()
  @IsString()
  @MaxLength(180)
  providerPaymentId?: string;
}
