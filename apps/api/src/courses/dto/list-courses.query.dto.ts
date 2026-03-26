import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

export class ListCoursesQueryDto {
  @IsOptional()
  @IsBoolean()
  @Transform(
    ({ value }: { value: string | boolean }) =>
      value === 'true' || value === true,
  )
  includeUnpublished?: boolean;
}
