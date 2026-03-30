import {
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateLessonResourceDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsUrl({
    require_tld: false,
  })
  @MaxLength(600)
  fileUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  fileType?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  fileSizeBytes?: number;
}
