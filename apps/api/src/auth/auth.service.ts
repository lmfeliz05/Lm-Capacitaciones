import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RoleName } from './roles.enum';
import { AuthUser } from './types/auth-user.type';

type UserRow = {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  roles: RoleName[];
};

@Injectable()
export class AuthService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const role = dto.role ?? RoleName.ALUMNO;

    if (role !== RoleName.INSTRUCTOR && role !== RoleName.ALUMNO) {
      throw new BadRequestException(
        'Admin role cannot be assigned from public registration.',
      );
    }

    const existingUser = await this.getUserByEmail(dto.email);
    if (existingUser) {
      throw new BadRequestException('Email already registered.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const insertUserResult = await this.databaseService.query<{
      id: string;
      full_name: string;
      email: string;
      created_at: string;
    }>(
      `INSERT INTO app.users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, full_name, email, created_at;`,
      [dto.fullName, dto.email, passwordHash],
    );

    const user = insertUserResult.rows[0];

    const assignRoleResult = await this.databaseService.query(
      `INSERT INTO app.user_roles (user_id, role_id)
       SELECT $1, id FROM app.roles WHERE name = $2
       ON CONFLICT DO NOTHING;`,
      [user.id, role],
    );

    if (assignRoleResult.rowCount === 0) {
      throw new InternalServerErrorException(
        'Role assignment failed. Check seeded roles.',
      );
    }

    const payload: AuthUser = {
      sub: user.id,
      email: user.email,
      fullName: user.full_name,
      roles: [role],
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      user: payload,
      accessToken,
      createdAt: user.created_at,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.getUserByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const matches = await bcrypt.compare(dto.password, user.password_hash);
    if (!matches) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const payload: AuthUser = {
      sub: user.id,
      email: user.email,
      fullName: user.full_name,
      roles: user.roles,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      user: payload,
      accessToken,
    };
  }

  private async getUserByEmail(email: string): Promise<UserRow | null> {
    const result = await this.databaseService.query<UserRow>(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.password_hash,
        COALESCE(ARRAY_AGG(r.name) FILTER (WHERE r.name IS NOT NULL), ARRAY[]::text[]) AS roles
      FROM app.users u
      LEFT JOIN app.user_roles ur ON ur.user_id = u.id
      LEFT JOIN app.roles r ON r.id = ur.role_id
      WHERE u.email = $1
      GROUP BY u.id, u.full_name, u.email, u.password_hash;`,
      [email],
    );

    return result.rows[0] ?? null;
  }
}
