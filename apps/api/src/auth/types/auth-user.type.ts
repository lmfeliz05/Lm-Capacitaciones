import { RoleName } from '../roles.enum';

export type AuthUser = {
  sub: string;
  email: string;
  fullName: string;
  roles: RoleName[];
};
