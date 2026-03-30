import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class StudentProgressReportQueryDto {
  @IsOptional()
  @IsUUID()
  courseId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  search?: string;
}
