import { IsDateString, IsOptional, IsUUID } from 'class-validator';

export class SalesReportQueryDto {
  @IsOptional()
  @IsUUID()
  courseId?: string;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
