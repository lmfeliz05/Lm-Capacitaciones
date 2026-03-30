import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { ListAdminCategoriesQueryDto } from './dto/list-admin-categories.query.dto';
import { UpdateCategoryStatusDto } from './dto/update-category-status.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type DbError = {
  code?: string;
};

@Injectable()
export class CategoriesService {
  constructor(private readonly databaseService: DatabaseService) {}

  async listPublicCategories() {
    const result = await this.databaseService.query<CategoryRow>(
      `SELECT
        id,
        name,
        slug,
        description,
        is_active,
        created_at,
        updated_at
      FROM app.categories
      WHERE is_active = TRUE
      ORDER BY name ASC;`,
    );

    return result.rows.map((row) => this.mapCategory(row));
  }

  async listAdminCategories(query: ListAdminCategoriesQueryDto) {
    const predicates: string[] = [];
    const values: unknown[] = [];

    if (query.search?.trim()) {
      values.push(`%${query.search.trim().toLowerCase()}%`);
      const index = values.length;
      predicates.push(
        `(LOWER(c.name) LIKE $${index} OR LOWER(c.slug) LIKE $${index})`,
      );
    }

    if (query.isActive !== undefined) {
      values.push(query.isActive);
      predicates.push(`c.is_active = $${values.length}`);
    }

    const whereClause =
      predicates.length > 0 ? `WHERE ${predicates.join(' AND ')}` : '';

    const result = await this.databaseService.query<CategoryRow>(
      `SELECT
        id,
        name,
        slug,
        description,
        is_active,
        created_at,
        updated_at
      FROM app.categories c
      ${whereClause}
      ORDER BY c.created_at DESC;`,
      values,
    );

    return result.rows.map((row) => this.mapCategory(row));
  }

  async createCategory(dto: CreateCategoryDto) {
    const normalizedName = this.normalizeName(dto.name);
    const normalizedSlug = this.normalizeSlug(dto.slug ?? dto.name);
    const normalizedDescription = dto.description?.trim() ?? '';

    try {
      const result = await this.databaseService.query<CategoryRow>(
        `INSERT INTO app.categories (name, slug, description, is_active)
         VALUES ($1, $2, $3, TRUE)
         RETURNING
           id,
           name,
           slug,
           description,
           is_active,
           created_at,
           updated_at;`,
        [normalizedName, normalizedSlug, normalizedDescription],
      );

      return this.mapCategory(result.rows[0]);
    } catch (error) {
      this.handleUniqueConstraintError(error);
      throw error;
    }
  }

  async updateCategory(categoryId: string, dto: UpdateCategoryDto) {
    const current = await this.getCategoryById(categoryId);
    const columns: string[] = [];
    const values: unknown[] = [];

    if (dto.name !== undefined) {
      columns.push('name');
      values.push(this.normalizeName(dto.name));
    }
    if (dto.slug !== undefined) {
      columns.push('slug');
      values.push(this.normalizeSlug(dto.slug));
    }
    if (dto.description !== undefined) {
      columns.push('description');
      values.push(dto.description.trim());
    }

    if (columns.length === 0) {
      return this.mapCategory(current);
    }

    const setClause = columns
      .map((column, idx) => `${column} = $${idx + 2}`)
      .join(', ');

    try {
      const result = await this.databaseService.query<CategoryRow>(
        `UPDATE app.categories
         SET ${setClause},
             updated_at = NOW()
         WHERE id = $1
         RETURNING
           id,
           name,
           slug,
           description,
           is_active,
           created_at,
           updated_at;`,
        [categoryId, ...values],
      );

      return this.mapCategory(result.rows[0]);
    } catch (error) {
      this.handleUniqueConstraintError(error);
      throw error;
    }
  }

  async updateCategoryStatus(categoryId: string, dto: UpdateCategoryStatusDto) {
    await this.getCategoryById(categoryId);

    const result = await this.databaseService.query<CategoryRow>(
      `UPDATE app.categories
       SET is_active = $2,
           updated_at = NOW()
       WHERE id = $1
       RETURNING
         id,
         name,
         slug,
         description,
         is_active,
         created_at,
         updated_at;`,
      [categoryId, dto.isActive],
    );

    return this.mapCategory(result.rows[0]);
  }

  private async getCategoryById(categoryId: string) {
    const result = await this.databaseService.query<CategoryRow>(
      `SELECT
        id,
        name,
        slug,
        description,
        is_active,
        created_at,
        updated_at
      FROM app.categories
      WHERE id = $1;`,
      [categoryId],
    );

    const category = result.rows[0];
    if (!category) {
      throw new NotFoundException('Category not found.');
    }

    return category;
  }

  private normalizeName(name: string) {
    const normalized = name.trim().replace(/\s+/g, ' ');
    if (normalized.length < 2) {
      throw new BadRequestException('Category name is too short.');
    }
    return normalized;
  }

  private normalizeSlug(input: string) {
    const slug = input
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    if (slug.length < 2) {
      throw new BadRequestException('Category slug is invalid.');
    }

    return slug;
  }

  private mapCategory(row: CategoryRow) {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private handleUniqueConstraintError(error: unknown) {
    const dbError = error as DbError;
    if (dbError.code === '23505') {
      throw new BadRequestException(
        'Category name or slug already exists. Use different values.',
      );
    }
  }
}
