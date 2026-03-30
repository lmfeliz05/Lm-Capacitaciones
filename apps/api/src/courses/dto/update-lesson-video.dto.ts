import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { LessonVideoStatus } from '../lesson-video-status.enum';

export class UpdateLessonVideoDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  storageProvider?: string;

  @IsOptional()
  @IsUrl({
    require_tld: false,
  })
  @MaxLength(600)
  playbackUrl?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(260)
  sourceFilename?: string;

  @IsOptional()
  @IsEnum(LessonVideoStatus)
  status?: LessonVideoStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  durationSeconds?: number;
}
