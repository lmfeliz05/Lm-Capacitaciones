import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

export class UpsertLessonProgressDto {
  @IsOptional()
  @IsBoolean()
  completed?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  lastPositionSeconds?: number;
}
