import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateCheckoutDto {
  @IsUUID()
  courseId!: string;

  @IsOptional()
  @IsString()
  provider?: string;

  @IsOptional()
  @IsBoolean()
  autoConfirm?: boolean;
}
