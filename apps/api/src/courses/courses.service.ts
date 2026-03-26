import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RoleName } from '../auth/roles.enum';
import { AuthUser } from '../auth/types/auth-user.type';
import { CourseLevel } from './course-level.enum';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CreateSectionDto } from './dto/create-section.dto';
import { UpdateSectionDto } from './dto/update-section.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';

type CourseRow = {
  id: string;
  instructor_id: string;
  title: string;
  slug: string;
  description: string;
  level: string;
  price_cents: number;
  currency: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  instructor_name: string;
};

type SectionRow = {
  id: string;
  course_id: string;
  title: string;
  position: number;
  created_at: string;
  updated_at: string;
};

type LessonRow = {
  id: string;
  section_id: string;
  title: string;
  description: string;
  position: number;
  duration_seconds: number;
  is_preview: boolean;
  created_at: string;
  updated_at: string;
};

type CountRow = {
  count: string;
};

@Injectable()
export class CoursesService {
  constructor(private readonly databaseService: DatabaseService) {}

  async listPublicCourses() {
    const result = await this.databaseService.query<CourseRow>(
      `SELECT
        c.id,
        c.instructor_id,
        c.title,
        c.slug,
        c.description,
        c.level,
        c.price_cents,
        c.currency,
        c.is_published,
        c.created_at,
        c.updated_at,
        u.full_name AS instructor_name
      FROM app.courses c
      INNER JOIN app.users u ON u.id = c.instructor_id
      WHERE c.is_published = TRUE
      ORDER BY c.created_at DESC;`,
    );

    return result.rows.map((row) => this.mapCourse(row));
  }

  async getPublicCourseBySlug(slug: string) {
    const course = await this.getCourseBySlug(slug, true);
    return this.getCourseDetailById(course.id);
  }

  async listManageCourses(user: AuthUser, includeUnpublished = true) {
    const isAdmin = this.hasRole(user, RoleName.ADMIN);
    const values: unknown[] = [];
    const predicates: string[] = [];

    if (!includeUnpublished) {
      predicates.push('c.is_published = TRUE');
    }

    if (!isAdmin) {
      values.push(user.sub);
      predicates.push(`c.instructor_id = $${values.length}`);
    }

    const whereClause =
      predicates.length > 0 ? `WHERE ${predicates.join(' AND ')}` : '';
    const result = await this.databaseService.query<CourseRow>(
      `SELECT
        c.id,
        c.instructor_id,
        c.title,
        c.slug,
        c.description,
        c.level,
        c.price_cents,
        c.currency,
        c.is_published,
        c.created_at,
        c.updated_at,
        u.full_name AS instructor_name
      FROM app.courses c
      INNER JOIN app.users u ON u.id = c.instructor_id
      ${whereClause}
      ORDER BY c.updated_at DESC;`,
      values,
    );

    return result.rows.map((row) => this.mapCourse(row));
  }

  async getManageCourseById(courseId: string, user: AuthUser) {
    const course = await this.getCourseById(courseId);
    await this.assertManagePermission(course.id, user);
    return this.getCourseDetailById(course.id);
  }

  async createCourse(dto: CreateCourseDto, user: AuthUser) {
    const isAdmin = this.hasRole(user, RoleName.ADMIN);
    const isInstructor = this.hasRole(user, RoleName.INSTRUCTOR);

    if (!isAdmin && !isInstructor) {
      throw new ForbiddenException(
        'You do not have permission to create courses.',
      );
    }

    const instructorId = this.resolveInstructorId(
      dto.instructorId,
      user,
      isAdmin,
    );
    const slug = await this.generateUniqueSlug(dto.slug ?? dto.title);

    await this.ensureUserExists(instructorId);

    const result = await this.databaseService.query<CourseRow>(
      `INSERT INTO app.courses (
        instructor_id,
        title,
        slug,
        description,
        level,
        price_cents,
        currency,
        is_published
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING
        id,
        instructor_id,
        title,
        slug,
        description,
        level,
        price_cents,
        currency,
        is_published,
        created_at,
        updated_at,
        ''::text AS instructor_name;`,
      [
        instructorId,
        dto.title,
        slug,
        dto.description,
        dto.level ?? CourseLevel.BEGINNER,
        dto.priceCents ?? 0,
        dto.currency ?? 'USD',
        dto.isPublished ?? false,
      ],
    );

    return this.getCourseDetailById(result.rows[0].id);
  }

  async updateCourse(courseId: string, dto: UpdateCourseDto, user: AuthUser) {
    const current = await this.getCourseById(courseId);
    const isAdmin = this.hasRole(user, RoleName.ADMIN);

    await this.assertManagePermission(courseId, user);

    const patch = this.buildCoursePatch(dto, isAdmin, user);
    if (patch.values.length === 0) {
      return this.getCourseDetailById(courseId);
    }

    const setClause = patch.columns
      .map((column, idx) => `${column} = $${idx + 1}`)
      .join(', ');
    const whereIndex = patch.values.length + 1;

    await this.databaseService.query(
      `UPDATE app.courses
       SET ${setClause}, updated_at = NOW()
       WHERE id = $${whereIndex};`,
      [...patch.values, current.id],
    );

    return this.getCourseDetailById(courseId);
  }

  async deleteCourse(courseId: string, user: AuthUser) {
    await this.assertManagePermission(courseId, user);

    await this.databaseService.query(`DELETE FROM app.courses WHERE id = $1;`, [
      courseId,
    ]);
    return { success: true };
  }

  async createSection(courseId: string, dto: CreateSectionDto, user: AuthUser) {
    await this.assertManagePermission(courseId, user);

    const position = dto.position ?? (await this.nextSectionPosition(courseId));
    const result = await this.databaseService.query<SectionRow>(
      `INSERT INTO app.course_sections (course_id, title, position)
       VALUES ($1, $2, $3)
       RETURNING id, course_id, title, position, created_at, updated_at;`,
      [courseId, dto.title, position],
    );

    return this.mapSection(result.rows[0]);
  }

  async updateSection(
    courseId: string,
    sectionId: string,
    dto: UpdateSectionDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);

    const columns: string[] = [];
    const values: unknown[] = [];

    if (dto.title !== undefined) {
      columns.push('title');
      values.push(dto.title);
    }
    if (dto.position !== undefined) {
      columns.push('position');
      values.push(dto.position);
    }

    if (columns.length === 0) {
      return this.getSectionById(sectionId);
    }

    const setClause = columns
      .map((column, idx) => `${column} = $${idx + 1}`)
      .join(', ');
    const whereIndex = values.length + 1;

    await this.databaseService.query(
      `UPDATE app.course_sections
       SET ${setClause}, updated_at = NOW()
       WHERE id = $${whereIndex};`,
      [...values, sectionId],
    );

    return this.getSectionById(sectionId);
  }

  async deleteSection(courseId: string, sectionId: string, user: AuthUser) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);

    await this.databaseService.query(
      `DELETE FROM app.course_sections WHERE id = $1;`,
      [sectionId],
    );
    return { success: true };
  }

  async createLesson(
    courseId: string,
    sectionId: string,
    dto: CreateLessonDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);

    const position = dto.position ?? (await this.nextLessonPosition(sectionId));
    const result = await this.databaseService.query<LessonRow>(
      `INSERT INTO app.lessons (
        section_id,
        title,
        description,
        position,
        duration_seconds,
        is_preview
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING
        id,
        section_id,
        title,
        description,
        position,
        duration_seconds,
        is_preview,
        created_at,
        updated_at;`,
      [
        sectionId,
        dto.title,
        dto.description ?? '',
        position,
        dto.durationSeconds ?? 0,
        dto.isPreview ?? false,
      ],
    );

    return this.mapLesson(result.rows[0]);
  }

  async updateLesson(
    courseId: string,
    sectionId: string,
    lessonId: string,
    dto: UpdateLessonDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);

    const columns: string[] = [];
    const values: unknown[] = [];

    if (dto.title !== undefined) {
      columns.push('title');
      values.push(dto.title);
    }
    if (dto.description !== undefined) {
      columns.push('description');
      values.push(dto.description);
    }
    if (dto.position !== undefined) {
      columns.push('position');
      values.push(dto.position);
    }
    if (dto.durationSeconds !== undefined) {
      columns.push('duration_seconds');
      values.push(dto.durationSeconds);
    }
    if (dto.isPreview !== undefined) {
      columns.push('is_preview');
      values.push(dto.isPreview);
    }

    if (columns.length === 0) {
      return this.getLessonById(lessonId);
    }

    const setClause = columns
      .map((column, idx) => `${column} = $${idx + 1}`)
      .join(', ');
    const whereIndex = values.length + 1;

    await this.databaseService.query(
      `UPDATE app.lessons
       SET ${setClause}, updated_at = NOW()
       WHERE id = $${whereIndex};`,
      [...values, lessonId],
    );

    return this.getLessonById(lessonId);
  }

  async deleteLesson(
    courseId: string,
    sectionId: string,
    lessonId: string,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);

    await this.databaseService.query(`DELETE FROM app.lessons WHERE id = $1;`, [
      lessonId,
    ]);
    return { success: true };
  }

  private async getCourseDetailById(courseId: string) {
    const course = await this.getCourseById(courseId);
    const sectionsResult = await this.databaseService.query<SectionRow>(
      `SELECT id, course_id, title, position, created_at, updated_at
       FROM app.course_sections
       WHERE course_id = $1
       ORDER BY position ASC;`,
      [courseId],
    );

    const sectionIds = sectionsResult.rows.map((section) => section.id);
    let lessonsBySection = new Map<
      string,
      ReturnType<typeof this.mapLesson>[]
    >();

    if (sectionIds.length > 0) {
      const lessonsResult = await this.databaseService.query<LessonRow>(
        `SELECT
          id,
          section_id,
          title,
          description,
          position,
          duration_seconds,
          is_preview,
          created_at,
          updated_at
         FROM app.lessons
         WHERE section_id = ANY($1::uuid[])
         ORDER BY section_id, position ASC;`,
        [sectionIds],
      );

      lessonsBySection = lessonsResult.rows.reduce((acc, lesson) => {
        const key = lesson.section_id;
        const list = acc.get(key) ?? [];
        list.push(this.mapLesson(lesson));
        acc.set(key, list);
        return acc;
      }, new Map<string, ReturnType<typeof this.mapLesson>[]>());
    }

    return {
      ...this.mapCourse(course),
      sections: sectionsResult.rows.map((section) => ({
        ...this.mapSection(section),
        lessons: lessonsBySection.get(section.id) ?? [],
      })),
    };
  }

  private buildCoursePatch(
    dto: UpdateCourseDto,
    isAdmin: boolean,
    user: AuthUser,
  ) {
    const columns: string[] = [];
    const values: unknown[] = [];

    if (dto.title !== undefined) {
      columns.push('title');
      values.push(dto.title);
    }
    if (dto.description !== undefined) {
      columns.push('description');
      values.push(dto.description);
    }
    if (dto.level !== undefined) {
      columns.push('level');
      values.push(dto.level);
    }
    if (dto.priceCents !== undefined) {
      columns.push('price_cents');
      values.push(dto.priceCents);
    }
    if (dto.currency !== undefined) {
      columns.push('currency');
      values.push(dto.currency);
    }
    if (dto.isPublished !== undefined) {
      columns.push('is_published');
      values.push(dto.isPublished);
    }
    if (dto.slug !== undefined) {
      columns.push('slug');
      values.push(this.slugify(dto.slug));
    }
    if (dto.instructorId !== undefined) {
      if (!isAdmin) {
        throw new ForbiddenException(
          'Only admins can change instructor assignment.',
        );
      }
      columns.push('instructor_id');
      values.push(dto.instructorId ?? user.sub);
    }

    return { columns, values };
  }

  private resolveInstructorId(
    dtoInstructorId: string | undefined,
    user: AuthUser,
    isAdmin: boolean,
  ) {
    if (isAdmin && dtoInstructorId) {
      return dtoInstructorId;
    }
    return user.sub;
  }

  private async generateUniqueSlug(input: string) {
    const base = this.slugify(input);
    let slug = base;
    let suffix = 1;

    while (await this.slugExists(slug)) {
      suffix += 1;
      slug = `${base}-${suffix}`;
    }

    return slug;
  }

  private async slugExists(slug: string) {
    const result = await this.databaseService.query<CountRow>(
      `SELECT COUNT(*)::text AS count FROM app.courses WHERE slug = $1;`,
      [slug],
    );

    return Number(result.rows[0]?.count ?? 0) > 0;
  }

  private slugify(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  private mapCourse(course: CourseRow) {
    return {
      id: course.id,
      instructorId: course.instructor_id,
      instructorName: course.instructor_name,
      title: course.title,
      slug: course.slug,
      description: course.description,
      level: course.level,
      priceCents: course.price_cents,
      currency: course.currency,
      isPublished: course.is_published,
      createdAt: course.created_at,
      updatedAt: course.updated_at,
    };
  }

  private mapSection(section: SectionRow) {
    return {
      id: section.id,
      courseId: section.course_id,
      title: section.title,
      position: section.position,
      createdAt: section.created_at,
      updatedAt: section.updated_at,
    };
  }

  private mapLesson(lesson: LessonRow) {
    return {
      id: lesson.id,
      sectionId: lesson.section_id,
      title: lesson.title,
      description: lesson.description,
      position: lesson.position,
      durationSeconds: lesson.duration_seconds,
      isPreview: lesson.is_preview,
      createdAt: lesson.created_at,
      updatedAt: lesson.updated_at,
    };
  }

  private hasRole(user: AuthUser, role: RoleName) {
    return user.roles.includes(role);
  }

  private async getCourseById(courseId: string) {
    const result = await this.databaseService.query<CourseRow>(
      `SELECT
        c.id,
        c.instructor_id,
        c.title,
        c.slug,
        c.description,
        c.level,
        c.price_cents,
        c.currency,
        c.is_published,
        c.created_at,
        c.updated_at,
        u.full_name AS instructor_name
       FROM app.courses c
       INNER JOIN app.users u ON u.id = c.instructor_id
       WHERE c.id = $1;`,
      [courseId],
    );

    const course = result.rows[0];
    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    return course;
  }

  private async getCourseBySlug(slug: string, onlyPublished = false) {
    const publishedClause = onlyPublished ? 'AND c.is_published = TRUE' : '';
    const result = await this.databaseService.query<CourseRow>(
      `SELECT
        c.id,
        c.instructor_id,
        c.title,
        c.slug,
        c.description,
        c.level,
        c.price_cents,
        c.currency,
        c.is_published,
        c.created_at,
        c.updated_at,
        u.full_name AS instructor_name
      FROM app.courses c
      INNER JOIN app.users u ON u.id = c.instructor_id
      WHERE c.slug = $1 ${publishedClause};`,
      [slug],
    );

    const course = result.rows[0];
    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    return course;
  }

  private async getSectionById(sectionId: string) {
    const result = await this.databaseService.query<SectionRow>(
      `SELECT id, course_id, title, position, created_at, updated_at
       FROM app.course_sections
       WHERE id = $1;`,
      [sectionId],
    );

    const section = result.rows[0];
    if (!section) {
      throw new NotFoundException('Section not found.');
    }

    return this.mapSection(section);
  }

  private async getLessonById(lessonId: string) {
    const result = await this.databaseService.query<LessonRow>(
      `SELECT
        id,
        section_id,
        title,
        description,
        position,
        duration_seconds,
        is_preview,
        created_at,
        updated_at
      FROM app.lessons
      WHERE id = $1;`,
      [lessonId],
    );

    const lesson = result.rows[0];
    if (!lesson) {
      throw new NotFoundException('Lesson not found.');
    }

    return this.mapLesson(lesson);
  }

  private async assertManagePermission(courseId: string, user: AuthUser) {
    const course = await this.getCourseById(courseId);
    const isAdmin = this.hasRole(user, RoleName.ADMIN);
    const isInstructorOwner =
      this.hasRole(user, RoleName.INSTRUCTOR) &&
      course.instructor_id === user.sub;

    if (!isAdmin && !isInstructorOwner) {
      throw new ForbiddenException(
        'You do not have permission to manage this course.',
      );
    }
  }

  private async assertSectionBelongsToCourse(
    sectionId: string,
    courseId: string,
  ) {
    const result = await this.databaseService.query<{ id: string }>(
      `SELECT id
       FROM app.course_sections
       WHERE id = $1 AND course_id = $2;`,
      [sectionId, courseId],
    );

    if (!result.rows[0]) {
      throw new NotFoundException('Section not found for this course.');
    }
  }

  private async assertLessonBelongsToSection(
    lessonId: string,
    sectionId: string,
  ) {
    const result = await this.databaseService.query<{ id: string }>(
      `SELECT id
       FROM app.lessons
       WHERE id = $1 AND section_id = $2;`,
      [lessonId, sectionId],
    );

    if (!result.rows[0]) {
      throw new NotFoundException('Lesson not found for this section.');
    }
  }

  private async nextSectionPosition(courseId: string) {
    const result = await this.databaseService.query<CountRow>(
      `SELECT COALESCE(MAX(position), 0)::text AS count
       FROM app.course_sections
       WHERE course_id = $1;`,
      [courseId],
    );

    return Number(result.rows[0]?.count ?? 0) + 1;
  }

  private async nextLessonPosition(sectionId: string) {
    const result = await this.databaseService.query<CountRow>(
      `SELECT COALESCE(MAX(position), 0)::text AS count
       FROM app.lessons
       WHERE section_id = $1;`,
      [sectionId],
    );

    return Number(result.rows[0]?.count ?? 0) + 1;
  }

  private async ensureUserExists(userId: string) {
    const result = await this.databaseService.query<{ id: string }>(
      `SELECT id FROM app.users WHERE id = $1;`,
      [userId],
    );

    if (!result.rows[0]) {
      throw new BadRequestException('Instructor user does not exist.');
    }
  }
}
