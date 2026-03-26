import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateSectionDto {
  @IsString()
  @MinLength(3)
  @MaxLength(140)
  title: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  position?: number;
}
