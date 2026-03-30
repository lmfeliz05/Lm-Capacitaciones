import { ArrayNotEmpty, IsArray, IsEnum } from 'class-validator';
import { RoleName } from '../../auth/roles.enum';

export class UpdateUserRolesDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(RoleName, { each: true })
  roles!: RoleName[];
}
