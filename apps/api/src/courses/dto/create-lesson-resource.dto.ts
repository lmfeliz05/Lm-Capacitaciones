import {
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateLessonResourceDto {
  @IsString()
  @MaxLength(160)
  title: string;

  @IsUrl({
    require_tld: false,
  })
  @MaxLength(600)
  fileUrl: string;

  @IsString()
  @MaxLength(40)
  fileType: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  fileSizeBytes?: number;
}
