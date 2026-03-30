import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthUser } from '../auth/types/auth-user.type';
import { RoleName } from '../auth/roles.enum';
import { DatabaseService, TxClient } from '../database/database.service';
import { ListAdminUsersQueryDto } from './dto/list-admin-users.query.dto';
import { UpdateUserRolesDto } from './dto/update-user-roles.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

type AdminUserRow = {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  roles: RoleName[];
};

type CountRow = {
  count: string;
};

@Injectable()
export class UsersService {
  constructor(private readonly databaseService: DatabaseService) {}

  async listAdminUsers(query: ListAdminUsersQueryDto) {
    const predicates: string[] = [];
    const values: unknown[] = [];

    if (query.search?.trim()) {
      values.push(`%${query.search.trim().toLowerCase()}%`);
      const index = values.length;
      predicates.push(
        `(LOWER(u.full_name) LIKE $${index} OR LOWER(u.email) LIKE $${index})`,
      );
    }

    if (query.isActive !== undefined) {
      values.push(query.isActive);
      predicates.push(`u.is_active = $${values.length}`);
    }

    if (query.role) {
      values.push(query.role);
      predicates.push(
        `EXISTS (
          SELECT 1
          FROM app.user_roles filter_ur
          INNER JOIN app.roles filter_r ON filter_r.id = filter_ur.role_id
          WHERE filter_ur.user_id = u.id
            AND filter_r.name = $${values.length}
        )`,
      );
    }

    const whereClause =
      predicates.length > 0 ? `WHERE ${predicates.join(' AND ')}` : '';

    const result = await this.databaseService.query<AdminUserRow>(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.is_active,
        u.created_at,
        u.updated_at,
        COALESCE(
          ARRAY_AGG(r.name ORDER BY r.name) FILTER (WHERE r.name IS NOT NULL),
          ARRAY[]::text[]
        ) AS roles
      FROM app.users u
      LEFT JOIN app.user_roles ur ON ur.user_id = u.id
      LEFT JOIN app.roles r ON r.id = ur.role_id
      ${whereClause}
      GROUP BY u.id
      ORDER BY u.created_at DESC;`,
      values,
    );

    return result.rows.map((row) => this.mapAdminUser(row));
  }

  async updateUserStatus(
    userId: string,
    dto: UpdateUserStatusDto,
    actor: AuthUser,
  ) {
    if (actor.sub === userId && !dto.isActive) {
      throw new BadRequestException(
        'You cannot deactivate your own administrator account.',
      );
    }

    await this.assertUserExists(userId);

    await this.databaseService.query(
      `UPDATE app.users
       SET is_active = $2,
           updated_at = NOW()
       WHERE id = $1;`,
      [userId, dto.isActive],
    );

    return this.getAdminUserById(userId);
  }

  async updateUserRoles(
    userId: string,
    dto: UpdateUserRolesDto,
    actor: AuthUser,
  ) {
    const nextRoles = Array.from(new Set(dto.roles));
    if (nextRoles.length === 0) {
      throw new BadRequestException('At least one role is required.');
    }

    if (actor.sub === userId && !nextRoles.includes(RoleName.ADMIN)) {
      throw new BadRequestException(
        'You cannot remove the admin role from your own account.',
      );
    }

    await this.assertUserExists(userId);

    await this.databaseService.withTransaction(async (tx: TxClient) => {
      await tx.query(`DELETE FROM app.user_roles WHERE user_id = $1;`, [
        userId,
      ]);

      const insertResult = await tx.query(
        `INSERT INTO app.user_roles (user_id, role_id)
         SELECT $1, r.id
         FROM app.roles r
         WHERE r.name = ANY($2::text[])
         ON CONFLICT DO NOTHING;`,
        [userId, nextRoles],
      );

      if ((insertResult.rowCount ?? 0) < nextRoles.length) {
        throw new BadRequestException('One or more roles are invalid.');
      }
    });

    return this.getAdminUserById(userId);
  }

  private async getAdminUserById(userId: string) {
    const result = await this.databaseService.query<AdminUserRow>(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.is_active,
        u.created_at,
        u.updated_at,
        COALESCE(
          ARRAY_AGG(r.name ORDER BY r.name) FILTER (WHERE r.name IS NOT NULL),
          ARRAY[]::text[]
        ) AS roles
      FROM app.users u
      LEFT JOIN app.user_roles ur ON ur.user_id = u.id
      LEFT JOIN app.roles r ON r.id = ur.role_id
      WHERE u.id = $1
      GROUP BY u.id;`,
      [userId],
    );

    const user = result.rows[0];
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return this.mapAdminUser(user);
  }

  private mapAdminUser(row: AdminUserRow) {
    return {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      isActive: row.is_active,
      roles: row.roles,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private async assertUserExists(userId: string) {
    const result = await this.databaseService.query<CountRow>(
      `SELECT COUNT(*)::text AS count
       FROM app.users
       WHERE id = $1;`,
      [userId],
    );

    if (Number(result.rows[0]?.count ?? 0) === 0) {
      throw new NotFoundException('User not found.');
    }
  }
}
