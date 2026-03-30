import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UploadLessonResourceFileDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;
}
