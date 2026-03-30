import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { CourseWorkflowStatus } from '../course-workflow-status.enum';

export class ListModerationCoursesQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(140)
  search?: string;

  @IsOptional()
  @Transform(({ value }: { value: string | undefined }) =>
    value?.trim().toLowerCase(),
  )
  @IsEnum(CourseWorkflowStatus)
  status?: CourseWorkflowStatus;
}
