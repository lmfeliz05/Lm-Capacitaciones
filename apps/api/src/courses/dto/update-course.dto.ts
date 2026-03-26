import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { CourseLevel } from '../course-level.enum';

export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  @MinLength(6)
  @MaxLength(140)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(20)
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsEnum(CourseLevel)
  level?: CourseLevel;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceCents?: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  @Transform(({ value }: { value: string }) => value.trim().toUpperCase())
  currency?: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(180)
  slug?: string;

  @IsOptional()
  @IsUUID()
  instructorId?: string;
}
