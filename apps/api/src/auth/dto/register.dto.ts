import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { RoleName } from '../roles.enum';

export class RegisterDto {
  @IsString()
  @MinLength(3)
  fullName: string;

  @IsEmail()
  @Transform(({ value }: { value: string }) => value.trim().toLowerCase())
  email: string;

  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'Password must include letters and numbers.',
  })
  password: string;

  @IsOptional()
  @IsEnum(RoleName)
  @IsIn([RoleName.INSTRUCTOR, RoleName.ALUMNO], {
    message: 'Public registration only allows instructor or alumno roles.',
  })
  role?: RoleName;
}
