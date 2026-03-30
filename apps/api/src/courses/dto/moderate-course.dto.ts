import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export enum ModerateCourseAction {
  APPROVE = 'approve',
  REQUEST_CHANGES = 'request_changes',
  ARCHIVE = 'archive',
}

export class ModerateCourseDto {
  @IsEnum(ModerateCourseAction)
  action!: ModerateCourseAction;

  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(1600)
  feedback?: string;
}
