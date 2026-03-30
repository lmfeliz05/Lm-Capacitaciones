import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Express } from 'express';
import { createReadStream, promises as fs } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { RoleName } from '../auth/roles.enum';
import { AuthUser } from '../auth/types/auth-user.type';
import { DatabaseService, TxClient } from '../database/database.service';
import { CourseLevel } from './course-level.enum';
import { CourseWorkflowStatus } from './course-workflow-status.enum';
import { CreateLessonResourceDto } from './dto/create-lesson-resource.dto';
import { CreateLessonVideoDto } from './dto/create-lesson-video.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { CreateSectionDto } from './dto/create-section.dto';
import { ListModerationCoursesQueryDto } from './dto/list-moderation-courses.query.dto';
import {
  ModerateCourseAction,
  ModerateCourseDto,
} from './dto/moderate-course.dto';
import { ReorderLessonsDto } from './dto/reorder-lessons.dto';
import { ReorderSectionsDto } from './dto/reorder-sections.dto';
import { UpsertLessonProgressDto } from './dto/upsert-lesson-progress.dto';
import { UpdateLessonResourceDto } from './dto/update-lesson-resource.dto';
import { UpdateLessonVideoDto } from './dto/update-lesson-video.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { UpdateSectionDto } from './dto/update-section.dto';
import { LessonVideoStatus } from './lesson-video-status.enum';
import {
  assertPublishTransitionAllowed,
  assertUniqueIds,
  clampPosition,
  getDraftStatusFromCurrent,
  slugifyCourse,
} from './courses.utils';

type CourseRow = {
  id: string;
  instructor_id: string;
  title: string;
  slug: string;
  description: string;
  subtitle: string;
  cover_image_url: string | null;
  promo_video_url: string | null;
  category: string;
  level: string;
  price_cents: number;
  currency: string;
  is_published: boolean;
  workflow_status: CourseWorkflowStatus;
  review_feedback?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  reviewed_by_name?: string | null;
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

type LessonVideoRow = {
  id: string;
  lesson_id: string;
  storage_provider: string;
  playback_url: string;
  source_filename: string;
  status: string;
  duration_seconds: number;
  created_at: string;
  updated_at: string;
};

type LessonResourceRow = {
  id: string;
  lesson_id: string;
  title: string;
  file_url: string;
  file_type: string;
  file_size_bytes: string | null;
  created_at: string;
};

type LessonView = {
  id: string;
  sectionId: string;
  title: string;
  description: string;
  position: number;
  durationSeconds: number;
  isPreview: boolean;
  createdAt: string;
  updatedAt: string;
};

type LessonVideoView = {
  id: string;
  lessonId: string;
  storageProvider: string;
  playbackUrl: string;
  sourceFilename: string;
  status: string;
  durationSeconds: number;
  createdAt: string;
  updatedAt: string;
};

type LessonResourceView = {
  id: string;
  lessonId: string;
  title: string;
  fileUrl: string;
  fileType: string;
  fileSizeBytes: number | null;
  createdAt: string;
};

type EnrollmentRow = {
  id: string;
  course_id: string;
  student_id: string;
  enrolled_at: string;
};

type EnrollmentCourseRow = {
  enrollment_id: string;
  course_id: string;
  enrolled_at: string;
  title: string;
  slug: string;
  subtitle: string;
  cover_image_url: string | null;
  level: string;
  is_published: boolean;
  instructor_name: string;
};

type CourseLessonsTotalRow = {
  course_id: string;
  total_lessons: string;
};

type CourseCompletedTotalRow = {
  course_id: string;
  completed_lessons: string;
};

type CourseLastProgressRow = {
  course_id: string;
  lesson_id: string;
  lesson_title: string;
  last_position_seconds: number;
  updated_at: string;
};

type CourseLessonListRow = {
  section_id: string;
  section_title: string;
  section_position: number;
  lesson_id: string;
  lesson_title: string;
  lesson_position: number;
  lesson_duration_seconds: number;
  lesson_is_preview: boolean;
};

type LessonProgressRow = {
  lesson_id: string;
  student_id: string;
  completed_at: string | null;
  last_position_seconds: number;
  updated_at: string;
};

type CompletionDateRow = {
  completed_at: string | null;
};

type CountRow = {
  count: string;
};

type IdRow = {
  id: string;
};

@Injectable()
export class CoursesService {
  private readonly uploadsRoot = resolve(process.cwd(), 'uploads');

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly configService: ConfigService,
  ) {}

  async listPublicCourses() {
    const result = await this.databaseService.query<CourseRow>(
      `SELECT
        c.id,
        c.instructor_id,
        c.title,
        c.slug,
        c.description,
        c.subtitle,
        c.cover_image_url,
        c.promo_video_url,
        c.category,
        c.level,
        c.price_cents,
        c.currency,
        c.is_published,
        c.workflow_status,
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
    return this.getCourseDetailById(course.id, true);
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
        c.subtitle,
        c.cover_image_url,
        c.promo_video_url,
        c.category,
        c.level,
        c.price_cents,
        c.currency,
        c.is_published,
        c.workflow_status,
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

  async listModerationCourses(query: ListModerationCoursesQueryDto) {
    const values: unknown[] = [];
    const predicates: string[] = [];

    const status = query.status ?? CourseWorkflowStatus.READY;
    values.push(status);
    predicates.push(`c.workflow_status = $${values.length}`);

    if (query.search?.trim()) {
      values.push(`%${query.search.trim().toLowerCase()}%`);
      const index = values.length;
      predicates.push(
        `(LOWER(c.title) LIKE $${index} OR LOWER(c.slug) LIKE $${index} OR LOWER(instructor.full_name) LIKE $${index})`,
      );
    }

    const result = await this.databaseService.query<CourseRow>(
      `SELECT
        c.id,
        c.instructor_id,
        c.title,
        c.slug,
        c.description,
        c.subtitle,
        c.cover_image_url,
        c.promo_video_url,
        c.category,
        c.level,
        c.price_cents,
        c.currency,
        c.is_published,
        c.workflow_status,
        c.review_feedback,
        c.reviewed_by,
        c.reviewed_at,
        c.created_at,
        c.updated_at,
        instructor.full_name AS instructor_name,
        reviewer.full_name AS reviewed_by_name
      FROM app.courses c
      INNER JOIN app.users instructor ON instructor.id = c.instructor_id
      LEFT JOIN app.users reviewer ON reviewer.id = c.reviewed_by
      WHERE ${predicates.join(' AND ')}
      ORDER BY c.updated_at DESC;`,
      values,
    );

    return result.rows.map((row) => this.mapCourse(row));
  }

  async getCourseAccessById(courseId: string, user: AuthUser) {
    const course = await this.getCourseById(courseId);
    const isAdmin = this.hasRole(user, RoleName.ADMIN);
    const isOwnerInstructor =
      this.hasRole(user, RoleName.INSTRUCTOR) &&
      course.instructor_id === user.sub;
    const isEnrolled = await this.isStudentEnrolled(courseId, user.sub);

    if (!course.is_published && !isAdmin && !isOwnerInstructor && !isEnrolled) {
      throw new NotFoundException('Course not found.');
    }

    const canAccessAll = isAdmin || isOwnerInstructor || isEnrolled;
    const detail = await this.getCourseDetailById(courseId, !canAccessAll);
    const progress = isEnrolled
      ? await this.getCourseProgressDetail(courseId, user.sub)
      : null;

    return {
      ...detail,
      isEnrolled,
      canAccessAll,
      progress,
    };
  }

  async enrollInCourse(courseId: string, user: AuthUser) {
    const course = await this.getCourseById(courseId);
    const isAdmin = this.hasRole(user, RoleName.ADMIN);
    const isOwnerInstructor =
      this.hasRole(user, RoleName.INSTRUCTOR) &&
      course.instructor_id === user.sub;

    if (!course.is_published && !isAdmin && !isOwnerInstructor) {
      throw new BadRequestException(
        'This course is not published and cannot accept enrollments yet.',
      );
    }

    if (!isAdmin && !isOwnerInstructor && course.price_cents > 0) {
      throw new BadRequestException(
        'This is a paid course. Complete checkout before enrollment.',
      );
    }

    const result = await this.databaseService.query<EnrollmentRow>(
      `INSERT INTO app.enrollments (course_id, student_id)
       VALUES ($1, $2)
       ON CONFLICT (course_id, student_id) DO NOTHING
       RETURNING id, course_id, student_id, enrolled_at;`,
      [courseId, user.sub],
    );

    const createdEnrollment = result.rows[0] ?? null;
    const enrollment =
      createdEnrollment ??
      (
        await this.databaseService.query<EnrollmentRow>(
          `SELECT id, course_id, student_id, enrolled_at
           FROM app.enrollments
           WHERE course_id = $1 AND student_id = $2;`,
          [courseId, user.sub],
        )
      ).rows[0];

    return {
      enrollmentId: enrollment.id,
      courseId: enrollment.course_id,
      studentId: enrollment.student_id,
      enrolledAt: enrollment.enrolled_at,
      alreadyEnrolled: createdEnrollment === null,
    };
  }

  async submitCourseForReview(courseId: string, user: AuthUser) {
    await this.assertManagePermission(courseId, user);

    const course = await this.getCourseById(courseId);
    if (course.workflow_status === CourseWorkflowStatus.ARCHIVED) {
      throw new BadRequestException(
        'Archived courses cannot be submitted for review.',
      );
    }

    const detail = await this.getCourseDetailById(courseId);
    this.assertCourseReadyForPublish(detail);

    await this.databaseService.query(
      `UPDATE app.courses
       SET workflow_status = $2,
           is_published = FALSE,
           review_feedback = NULL,
           reviewed_by = NULL,
           reviewed_at = NULL,
           updated_at = NOW()
       WHERE id = $1;`,
      [courseId, CourseWorkflowStatus.READY],
    );

    return this.getCourseDetailById(courseId);
  }

  async listMyEnrollments(user: AuthUser) {
    const enrollmentsResult =
      await this.databaseService.query<EnrollmentCourseRow>(
        `SELECT
        e.id AS enrollment_id,
        e.course_id,
        e.enrolled_at,
        c.title,
        c.slug,
        c.subtitle,
        c.cover_image_url,
        c.level,
        c.is_published,
        instructor.full_name AS instructor_name
      FROM app.enrollments e
      INNER JOIN app.courses c ON c.id = e.course_id
      INNER JOIN app.users instructor ON instructor.id = c.instructor_id
      WHERE e.student_id = $1
      ORDER BY e.enrolled_at DESC;`,
        [user.sub],
      );

    if (enrollmentsResult.rows.length === 0) {
      return [];
    }

    const courseIds = enrollmentsResult.rows.map((row) => row.course_id);

    const totalLessonsResult =
      await this.databaseService.query<CourseLessonsTotalRow>(
        `SELECT
        section.course_id,
        COUNT(lesson.id)::text AS total_lessons
      FROM app.course_sections section
      LEFT JOIN app.lessons lesson ON lesson.section_id = section.id
      WHERE section.course_id = ANY($1::uuid[])
      GROUP BY section.course_id;`,
        [courseIds],
      );

    const completedLessonsResult =
      await this.databaseService.query<CourseCompletedTotalRow>(
        `SELECT
          section.course_id,
          COUNT(progress.lesson_id)::text AS completed_lessons
        FROM app.lesson_progress progress
        INNER JOIN app.lessons lesson ON lesson.id = progress.lesson_id
        INNER JOIN app.course_sections section ON section.id = lesson.section_id
        WHERE progress.student_id = $1
          AND progress.completed_at IS NOT NULL
          AND section.course_id = ANY($2::uuid[])
        GROUP BY section.course_id;`,
        [user.sub, courseIds],
      );

    const lastProgressResult =
      await this.databaseService.query<CourseLastProgressRow>(
        `SELECT DISTINCT ON (section.course_id)
          section.course_id,
          progress.lesson_id,
          lesson.title AS lesson_title,
          progress.last_position_seconds,
          progress.updated_at
        FROM app.lesson_progress progress
        INNER JOIN app.lessons lesson ON lesson.id = progress.lesson_id
        INNER JOIN app.course_sections section ON section.id = lesson.section_id
        WHERE progress.student_id = $1
          AND section.course_id = ANY($2::uuid[])
        ORDER BY section.course_id, progress.updated_at DESC;`,
        [user.sub, courseIds],
      );

    const totalsByCourse = new Map(
      totalLessonsResult.rows.map((row) => [
        row.course_id,
        Number(row.total_lessons ?? 0),
      ]),
    );
    const completedByCourse = new Map(
      completedLessonsResult.rows.map((row) => [
        row.course_id,
        Number(row.completed_lessons ?? 0),
      ]),
    );
    const lastProgressByCourse = new Map(
      lastProgressResult.rows.map((row) => [row.course_id, row]),
    );

    return enrollmentsResult.rows.map((row) => {
      const totalLessons = totalsByCourse.get(row.course_id) ?? 0;
      const completedLessons = completedByCourse.get(row.course_id) ?? 0;
      const progressPercent = this.computeProgressPercent(
        totalLessons,
        completedLessons,
      );
      const lastProgress = lastProgressByCourse.get(row.course_id) ?? null;

      return {
        enrollmentId: row.enrollment_id,
        courseId: row.course_id,
        enrolledAt: row.enrolled_at,
        course: {
          id: row.course_id,
          title: row.title,
          slug: row.slug,
          subtitle: row.subtitle,
          coverImageUrl: row.cover_image_url,
          level: row.level,
          isPublished: row.is_published,
          instructorName: row.instructor_name,
        },
        progress: {
          totalLessons,
          completedLessons,
          progressPercent,
          isCompleted: totalLessons > 0 && completedLessons >= totalLessons,
          lastLessonId: lastProgress?.lesson_id ?? null,
          lastLessonTitle: lastProgress?.lesson_title ?? null,
          lastPositionSeconds: lastProgress?.last_position_seconds ?? 0,
          updatedAt: lastProgress?.updated_at ?? null,
        },
      };
    });
  }

  async getMyCourseProgress(courseId: string, user: AuthUser) {
    const course = await this.getCourseById(courseId);
    const isAdmin = this.hasRole(user, RoleName.ADMIN);
    const isOwnerInstructor =
      this.hasRole(user, RoleName.INSTRUCTOR) &&
      course.instructor_id === user.sub;
    const isEnrolled = await this.isStudentEnrolled(courseId, user.sub);

    if (!course.is_published && !isAdmin && !isOwnerInstructor && !isEnrolled) {
      throw new NotFoundException('Course not found.');
    }

    if (!isEnrolled && !isAdmin && !isOwnerInstructor) {
      throw new ForbiddenException(
        'Enroll in this course before tracking progress.',
      );
    }

    return {
      ...(await this.getCourseProgressDetail(courseId, user.sub)),
      isEnrolled,
    };
  }

  async getMyCourseCertificate(courseId: string, user: AuthUser) {
    const enrolled = await this.isStudentEnrolled(courseId, user.sub);
    if (!enrolled) {
      throw new ForbiddenException(
        'You must be enrolled in this course to download the certificate.',
      );
    }

    const course = await this.getCourseById(courseId);
    const progress = await this.getCourseProgressDetail(courseId, user.sub);

    if (progress.totalLessons === 0) {
      throw new BadRequestException(
        'This course has no lessons yet and cannot issue certificates.',
      );
    }

    if (!progress.isCompleted) {
      throw new BadRequestException(
        'Complete all course lessons before downloading the certificate.',
      );
    }

    const completionDateResult =
      await this.databaseService.query<CompletionDateRow>(
        `SELECT MAX(progress.completed_at)::text AS completed_at
         FROM app.lesson_progress progress
         INNER JOIN app.lessons lesson ON lesson.id = progress.lesson_id
         INNER JOIN app.course_sections section ON section.id = lesson.section_id
         WHERE progress.student_id = $1
           AND section.course_id = $2
           AND progress.completed_at IS NOT NULL;`,
        [user.sub, courseId],
      );

    const completionDate =
      completionDateResult.rows[0]?.completed_at ?? new Date().toISOString();
    const certificateNumber = this.buildCertificateNumber(
      courseId,
      user.sub,
      completionDate,
    );
    const pdfBuffer = this.buildCertificatePdf({
      studentName: user.fullName,
      courseTitle: course.title,
      completionDate,
      certificateNumber,
    });

    return {
      fileName: `certificado-${this.slugifyFileBase(course.title)}.pdf`,
      contentType: 'application/pdf',
      buffer: pdfBuffer,
    };
  }

  async moderateCourse(
    courseId: string,
    dto: ModerateCourseDto,
    user: AuthUser,
  ) {
    const course = await this.getCourseById(courseId);
    const feedback = dto.feedback?.trim() ?? null;

    if (
      dto.action === ModerateCourseAction.APPROVE &&
      course.workflow_status !== CourseWorkflowStatus.READY
    ) {
      throw new BadRequestException(
        'Only courses in ready_for_review can be approved.',
      );
    }

    if (
      dto.action === ModerateCourseAction.REQUEST_CHANGES &&
      (!feedback || feedback.length < 4)
    ) {
      throw new BadRequestException(
        'Feedback is required when requesting changes.',
      );
    }

    if (dto.action === ModerateCourseAction.APPROVE) {
      const detail = await this.getCourseDetailById(courseId);
      this.assertCourseReadyForPublish(detail);
    }

    let nextStatus = course.workflow_status;
    let nextPublished = course.is_published;

    switch (dto.action) {
      case ModerateCourseAction.APPROVE:
        nextStatus = CourseWorkflowStatus.PUBLISHED;
        nextPublished = true;
        break;
      case ModerateCourseAction.REQUEST_CHANGES:
        nextStatus = CourseWorkflowStatus.DRAFT;
        nextPublished = false;
        break;
      case ModerateCourseAction.ARCHIVE:
        nextStatus = CourseWorkflowStatus.ARCHIVED;
        nextPublished = false;
        break;
      default:
        throw new BadRequestException('Unsupported moderation action.');
    }

    await this.databaseService.query(
      `UPDATE app.courses
       SET workflow_status = $2,
           is_published = $3,
           review_feedback = $4,
           reviewed_by = $5,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE id = $1;`,
      [courseId, nextStatus, nextPublished, feedback, user.sub],
    );

    return this.getCourseDetailById(courseId);
  }

  async upsertLessonProgress(
    courseId: string,
    sectionId: string,
    lessonId: string,
    dto: UpsertLessonProgressDto,
    user: AuthUser,
  ) {
    if (dto.completed === undefined && dto.lastPositionSeconds === undefined) {
      throw new BadRequestException(
        'Provide completed or lastPositionSeconds to update progress.',
      );
    }

    const course = await this.getCourseById(courseId);
    const isAdmin = this.hasRole(user, RoleName.ADMIN);
    const isOwnerInstructor =
      this.hasRole(user, RoleName.INSTRUCTOR) &&
      course.instructor_id === user.sub;

    if (!isAdmin && !isOwnerInstructor) {
      const isEnrolled = await this.isStudentEnrolled(courseId, user.sub);
      if (!isEnrolled) {
        throw new ForbiddenException(
          'You must enroll in this course before updating progress.',
        );
      }
    }

    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);

    const lesson = await this.getLessonRowById(lessonId);
    const existingProgress = (
      await this.databaseService.query<LessonProgressRow>(
        `SELECT
          lesson_id,
          student_id,
          completed_at,
          last_position_seconds,
          updated_at
         FROM app.lesson_progress
         WHERE lesson_id = $1 AND student_id = $2;`,
        [lessonId, user.sub],
      )
    ).rows[0];

    let nextLastPosition =
      dto.lastPositionSeconds !== undefined
        ? this.normalizeProgressPosition(
            dto.lastPositionSeconds,
            lesson.duration_seconds,
          )
        : (existingProgress?.last_position_seconds ?? 0);

    let nextCompletedAt = existingProgress?.completed_at ?? null;
    if (dto.completed === true) {
      nextCompletedAt = new Date().toISOString();
      if (lesson.duration_seconds > 0) {
        nextLastPosition = Math.max(nextLastPosition, lesson.duration_seconds);
      }
    }
    if (dto.completed === false) {
      nextCompletedAt = null;
    }

    const persisted = (
      await this.databaseService.query<LessonProgressRow>(
        `INSERT INTO app.lesson_progress (
          lesson_id,
          student_id,
          completed_at,
          last_position_seconds,
          updated_at
        )
        VALUES ($1, $2, $3, $4, NOW())
        ON CONFLICT (lesson_id, student_id)
        DO UPDATE SET
          completed_at = EXCLUDED.completed_at,
          last_position_seconds = EXCLUDED.last_position_seconds,
          updated_at = NOW()
        RETURNING
          lesson_id,
          student_id,
          completed_at,
          last_position_seconds,
          updated_at;`,
        [lessonId, user.sub, nextCompletedAt, nextLastPosition],
      )
    ).rows[0];

    return {
      lessonProgress: {
        lessonId: persisted.lesson_id,
        studentId: persisted.student_id,
        completed: persisted.completed_at !== null,
        completedAt: persisted.completed_at,
        lastPositionSeconds: persisted.last_position_seconds,
        updatedAt: persisted.updated_at,
      },
      courseProgress: await this.getCourseProgressDetail(courseId, user.sub),
    };
  }

  async createCourse(dto: CreateCourseDto, user: AuthUser) {
    const isAdmin = this.hasRole(user, RoleName.ADMIN);
    const isInstructor = this.hasRole(user, RoleName.INSTRUCTOR);

    if (!isAdmin && !isInstructor) {
      throw new ForbiddenException(
        'You do not have permission to create courses.',
      );
    }

    if (dto.isPublished) {
      throw new BadRequestException(
        'Courses are created as draft. Use publish endpoint after completing content.',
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
        subtitle,
        cover_image_url,
        promo_video_url,
        category,
        level,
        price_cents,
        currency,
        is_published,
        workflow_status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, FALSE, $12)
      RETURNING
        id,
        instructor_id,
        title,
        slug,
        description,
        subtitle,
        cover_image_url,
        promo_video_url,
        category,
        level,
        price_cents,
        currency,
        is_published,
        workflow_status,
        created_at,
        updated_at,
        ''::text AS instructor_name;`,
      [
        instructorId,
        dto.title,
        slug,
        dto.description,
        dto.subtitle ?? '',
        dto.coverImageUrl ?? null,
        dto.promoVideoUrl ?? null,
        dto.category ?? 'general',
        dto.level ?? CourseLevel.BEGINNER,
        dto.priceCents ?? 0,
        dto.currency ?? 'USD',
        CourseWorkflowStatus.DRAFT,
      ],
    );

    return this.getCourseDetailById(result.rows[0].id);
  }

  async updateCourse(courseId: string, dto: UpdateCourseDto, user: AuthUser) {
    const current = await this.getCourseById(courseId);
    const isAdmin = this.hasRole(user, RoleName.ADMIN);

    await this.assertManagePermission(courseId, user);

    if (dto.isPublished !== undefined) {
      throw new BadRequestException(
        'Use dedicated publish/unpublish endpoints for publication changes.',
      );
    }

    if (current.workflow_status === CourseWorkflowStatus.ARCHIVED) {
      throw new BadRequestException(
        'Archived courses cannot be modified. Save as draft first.',
      );
    }

    const hasProtectedChanges =
      dto.title !== undefined ||
      dto.description !== undefined ||
      dto.level !== undefined ||
      dto.priceCents !== undefined ||
      dto.currency !== undefined ||
      dto.slug !== undefined ||
      dto.subtitle !== undefined ||
      dto.coverImageUrl !== undefined ||
      dto.promoVideoUrl !== undefined ||
      dto.category !== undefined;

    if (
      current.workflow_status === CourseWorkflowStatus.PUBLISHED &&
      hasProtectedChanges
    ) {
      throw new BadRequestException(
        'Published courses must return to draft before content or pricing changes.',
      );
    }

    const patch = await this.buildCoursePatch(dto, isAdmin, user, current.id);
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

  async saveDraft(courseId: string, dto: UpdateCourseDto, user: AuthUser) {
    const current = await this.getCourseById(courseId);
    const isAdmin = this.hasRole(user, RoleName.ADMIN);

    await this.assertManagePermission(courseId, user);

    const patch = await this.buildCoursePatch(dto, isAdmin, user, current.id);
    const draftStatus = getDraftStatusFromCurrent(current.workflow_status);

    await this.databaseService.withTransaction(async (tx) => {
      if (patch.values.length > 0) {
        const setClause = patch.columns
          .map((column, idx) => `${column} = $${idx + 1}`)
          .join(', ');
        const whereIndex = patch.values.length + 1;

        await tx.query(
          `UPDATE app.courses
           SET ${setClause}, updated_at = NOW()
           WHERE id = $${whereIndex};`,
          [...patch.values, current.id],
        );
      }

      await tx.query(
        `UPDATE app.courses
         SET is_published = FALSE,
             workflow_status = $2,
             updated_at = NOW()
         WHERE id = $1;`,
        [current.id, draftStatus],
      );
    });

    return this.getCourseDetailById(courseId);
  }

  async publishCourse(courseId: string, user: AuthUser) {
    await this.assertManagePermission(courseId, user);

    const current = await this.getCourseById(courseId);
    assertPublishTransitionAllowed(current.workflow_status);

    const detail = await this.getCourseDetailById(courseId);
    this.assertCourseReadyForPublish(detail);

    await this.databaseService.query(
      `UPDATE app.courses
       SET is_published = TRUE,
           workflow_status = $2,
           updated_at = NOW()
       WHERE id = $1;`,
      [courseId, CourseWorkflowStatus.PUBLISHED],
    );

    return this.getCourseDetailById(courseId);
  }

  async unpublishCourse(courseId: string, user: AuthUser) {
    await this.assertManagePermission(courseId, user);

    const current = await this.getCourseById(courseId);
    const nextStatus = getDraftStatusFromCurrent(current.workflow_status);

    await this.databaseService.query(
      `UPDATE app.courses
       SET is_published = FALSE,
           workflow_status = $2,
           updated_at = NOW()
       WHERE id = $1;`,
      [courseId, nextStatus],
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

    const section = await this.databaseService.withTransaction(async (tx) => {
      const count = await this.countSections(tx, courseId);
      const desiredPosition = clampPosition(
        dto.position ?? count + 1,
        1,
        count + 1,
      );

      await this.shiftSectionPositionsForInsert(tx, courseId, desiredPosition);

      const result = await tx.query<SectionRow>(
        `INSERT INTO app.course_sections (course_id, title, position)
         VALUES ($1, $2, $3)
         RETURNING id, course_id, title, position, created_at, updated_at;`,
        [courseId, dto.title, desiredPosition],
      );

      return result.rows[0];
    });

    return this.mapSection(section);
  }

  async updateSection(
    courseId: string,
    sectionId: string,
    dto: UpdateSectionDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);

    const current = await this.getSectionRowById(sectionId);
    if (current.course_id !== courseId) {
      throw new NotFoundException('Section not found for this course.');
    }

    await this.databaseService.withTransaction(async (tx) => {
      if (dto.position !== undefined) {
        const count = await this.countSections(tx, courseId);
        const targetPosition = clampPosition(dto.position, 1, count);

        if (targetPosition !== current.position) {
          await this.moveSectionPosition(
            tx,
            courseId,
            sectionId,
            current.position,
            targetPosition,
          );
        }
      }

      if (dto.title !== undefined) {
        await tx.query(
          `UPDATE app.course_sections
           SET title = $2, updated_at = NOW()
           WHERE id = $1;`,
          [sectionId, dto.title],
        );
      }
    });

    return this.getSectionById(sectionId);
  }

  async reorderSections(
    courseId: string,
    dto: ReorderSectionsDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);

    assertUniqueIds(dto.sectionIds, 'section');

    const existingResult = await this.databaseService.query<IdRow>(
      `SELECT id
       FROM app.course_sections
       WHERE course_id = $1
       ORDER BY position ASC;`,
      [courseId],
    );

    const existingIds = existingResult.rows.map((row) => row.id);
    this.assertReorderPayload(existingIds, dto.sectionIds, 'sections');

    await this.databaseService.withTransaction(async (tx) => {
      await tx.query(
        `UPDATE app.course_sections SET position = position + 10000 WHERE course_id = $1;`,
        [courseId],
      );

      const caseFragments = dto.sectionIds.map(
        (_, idx) => `WHEN $${idx + 2} THEN ${idx + 1}`,
      );
      await tx.query(
        `UPDATE app.course_sections
         SET position = CASE id ${caseFragments.join(' ')} ELSE position END,
             updated_at = NOW()
         WHERE course_id = $1;`,
        [courseId, ...dto.sectionIds],
      );
    });

    return this.getCourseDetailById(courseId);
  }

  async deleteSection(courseId: string, sectionId: string, user: AuthUser) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);

    await this.databaseService.withTransaction(async (tx) => {
      await tx.query(`DELETE FROM app.course_sections WHERE id = $1;`, [
        sectionId,
      ]);
      await this.normalizeSectionPositions(tx, courseId);
    });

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

    const lesson = await this.databaseService.withTransaction(async (tx) => {
      const count = await this.countLessons(tx, sectionId);
      const desiredPosition = clampPosition(
        dto.position ?? count + 1,
        1,
        count + 1,
      );

      await this.shiftLessonPositionsForInsert(tx, sectionId, desiredPosition);

      const result = await tx.query<LessonRow>(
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
          desiredPosition,
          dto.durationSeconds ?? 0,
          dto.isPreview ?? false,
        ],
      );

      return result.rows[0];
    });

    return this.mapLesson(lesson);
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

    const current = await this.getLessonRowById(lessonId);
    if (current.section_id !== sectionId) {
      throw new NotFoundException('Lesson not found for this section.');
    }

    await this.databaseService.withTransaction(async (tx) => {
      if (dto.position !== undefined) {
        const count = await this.countLessons(tx, sectionId);
        const targetPosition = clampPosition(dto.position, 1, count);

        if (targetPosition !== current.position) {
          await this.moveLessonPosition(
            tx,
            sectionId,
            lessonId,
            current.position,
            targetPosition,
          );
        }
      }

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
      if (dto.durationSeconds !== undefined) {
        columns.push('duration_seconds');
        values.push(dto.durationSeconds);
      }
      if (dto.isPreview !== undefined) {
        columns.push('is_preview');
        values.push(dto.isPreview);
      }

      if (columns.length > 0) {
        const setClause = columns
          .map((column, idx) => `${column} = $${idx + 2}`)
          .join(', ');
        await tx.query(
          `UPDATE app.lessons
           SET ${setClause}, updated_at = NOW()
           WHERE id = $1;`,
          [lessonId, ...values],
        );
      }
    });

    return this.getLessonById(lessonId);
  }

  async reorderLessons(
    courseId: string,
    sectionId: string,
    dto: ReorderLessonsDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);

    assertUniqueIds(dto.lessonIds, 'lesson');

    const existingResult = await this.databaseService.query<IdRow>(
      `SELECT id
       FROM app.lessons
       WHERE section_id = $1
       ORDER BY position ASC;`,
      [sectionId],
    );

    const existingIds = existingResult.rows.map((row) => row.id);
    this.assertReorderPayload(existingIds, dto.lessonIds, 'lessons');

    await this.databaseService.withTransaction(async (tx) => {
      await tx.query(
        `UPDATE app.lessons SET position = position + 10000 WHERE section_id = $1;`,
        [sectionId],
      );

      const caseFragments = dto.lessonIds.map(
        (_, idx) => `WHEN $${idx + 2} THEN ${idx + 1}`,
      );
      await tx.query(
        `UPDATE app.lessons
         SET position = CASE id ${caseFragments.join(' ')} ELSE position END,
             updated_at = NOW()
         WHERE section_id = $1;`,
        [sectionId, ...dto.lessonIds],
      );
    });

    return this.getCourseDetailById(courseId);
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

    await this.databaseService.withTransaction(async (tx) => {
      await tx.query(`DELETE FROM app.lessons WHERE id = $1;`, [lessonId]);
      await this.normalizeLessonPositions(tx, sectionId);
    });

    return { success: true };
  }

  async setLessonVideo(
    courseId: string,
    sectionId: string,
    lessonId: string,
    dto: CreateLessonVideoDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);

    const status = dto.status ?? LessonVideoStatus.PROCESSING;
    const durationSeconds = dto.durationSeconds ?? 0;
    const result = await this.databaseService.query<LessonVideoRow>(
      `INSERT INTO app.lesson_videos (
         lesson_id,
         storage_provider,
         playback_url,
         source_filename,
         status,
         duration_seconds
        )
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (lesson_id)
       DO UPDATE SET
         storage_provider = EXCLUDED.storage_provider,
         playback_url = EXCLUDED.playback_url,
         source_filename = EXCLUDED.source_filename,
         status = EXCLUDED.status,
         duration_seconds = EXCLUDED.duration_seconds,
         updated_at = NOW()
       RETURNING
         id,
         lesson_id,
         storage_provider,
         playback_url,
         source_filename,
         status,
         duration_seconds,
         created_at,
         updated_at;`,
      [
        lessonId,
        dto.storageProvider.trim().toLowerCase(),
        dto.playbackUrl,
        dto.sourceFilename.trim(),
        status,
        durationSeconds,
      ],
    );

    await this.syncLessonDurationFromVideo(lessonId, durationSeconds);
    return this.mapLessonVideo(result.rows[0]);
  }

  async uploadLessonVideoFile(
    courseId: string,
    sectionId: string,
    lessonId: string,
    file: Express.Multer.File | undefined,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);

    if (!file) {
      throw new BadRequestException('Video file is required.');
    }
    if (!file.mimetype.startsWith('video/')) {
      throw new BadRequestException('Uploaded file must be a valid video.');
    }

    const upload = await this.persistUpload(file, 'videos');
    const detectedDuration = this.detectVideoDurationSeconds(file);
    const result = await this.databaseService.query<LessonVideoRow>(
      `INSERT INTO app.lesson_videos (
         lesson_id,
         storage_provider,
         playback_url,
         source_filename,
         status,
         duration_seconds
        )
       VALUES ($1, 'local', $2, $3, $4, $5)
       ON CONFLICT (lesson_id)
       DO UPDATE SET
         storage_provider = EXCLUDED.storage_provider,
         playback_url = EXCLUDED.playback_url,
         source_filename = EXCLUDED.source_filename,
         status = EXCLUDED.status,
         duration_seconds = EXCLUDED.duration_seconds,
         updated_at = NOW()
       RETURNING
         id,
         lesson_id,
         storage_provider,
         playback_url,
         source_filename,
         status,
         duration_seconds,
         created_at,
         updated_at;`,
      [
        lessonId,
        upload.publicUrl,
        file.originalname,
        LessonVideoStatus.READY,
        detectedDuration,
      ],
    );

    await this.syncLessonDurationFromVideo(lessonId, detectedDuration);
    return this.mapLessonVideo(result.rows[0]);
  }

  async updateLessonVideo(
    courseId: string,
    sectionId: string,
    lessonId: string,
    dto: UpdateLessonVideoDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);

    const current = await this.getLessonVideoRowByLessonId(lessonId, true);
    const columns: string[] = [];
    const values: unknown[] = [];

    if (dto.storageProvider !== undefined) {
      columns.push('storage_provider');
      values.push(dto.storageProvider.trim().toLowerCase());
    }
    if (dto.playbackUrl !== undefined) {
      columns.push('playback_url');
      values.push(dto.playbackUrl);
    }
    if (dto.sourceFilename !== undefined) {
      columns.push('source_filename');
      values.push(dto.sourceFilename.trim());
    }
    if (dto.status !== undefined) {
      columns.push('status');
      values.push(dto.status);
    }
    if (dto.durationSeconds !== undefined) {
      columns.push('duration_seconds');
      values.push(dto.durationSeconds);
    }

    if (columns.length === 0) {
      return this.mapLessonVideo(current);
    }

    const setClause = columns
      .map((column, idx) => `${column} = $${idx + 2}`)
      .join(', ');
    const result = await this.databaseService.query<LessonVideoRow>(
      `UPDATE app.lesson_videos
       SET ${setClause},
           updated_at = NOW()
       WHERE lesson_id = $1
        RETURNING
          id,
          lesson_id,
          storage_provider,
          playback_url,
          source_filename,
          status,
          duration_seconds,
          created_at,
          updated_at;`,
      [lessonId, ...values],
    );

    if (dto.durationSeconds !== undefined) {
      await this.syncLessonDurationFromVideo(lessonId, dto.durationSeconds);
    }

    return this.mapLessonVideo(result.rows[0]);
  }

  async deleteLessonVideo(
    courseId: string,
    sectionId: string,
    lessonId: string,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);
    await this.getLessonVideoRowByLessonId(lessonId, true);

    await this.databaseService.query(
      `DELETE FROM app.lesson_videos WHERE lesson_id = $1;`,
      [lessonId],
    );
    await this.syncLessonDurationFromVideo(lessonId, 0);

    return { success: true };
  }

  async createLessonResource(
    courseId: string,
    sectionId: string,
    lessonId: string,
    dto: CreateLessonResourceDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);

    const result = await this.databaseService.query<LessonResourceRow>(
      `INSERT INTO app.lesson_resources (
         lesson_id,
         title,
         file_url,
         file_type,
         file_size_bytes
       )
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         id,
         lesson_id,
         title,
         file_url,
         file_type,
         file_size_bytes,
         created_at;`,
      [
        lessonId,
        dto.title.trim(),
        dto.fileUrl,
        dto.fileType.trim().toLowerCase(),
        dto.fileSizeBytes ?? null,
      ],
    );

    return this.mapLessonResource(result.rows[0]);
  }

  async uploadLessonResourceFile(
    courseId: string,
    sectionId: string,
    lessonId: string,
    title: string | undefined,
    file: Express.Multer.File | undefined,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);

    if (!file) {
      throw new BadRequestException('Resource file is required.');
    }

    const upload = await this.persistUpload(file, 'resources');
    const fileExtension = extname(file.originalname)
      .replace('.', '')
      .toLowerCase();
    const normalizedTitle =
      title?.trim() || this.stripExtension(file.originalname);

    const result = await this.databaseService.query<LessonResourceRow>(
      `INSERT INTO app.lesson_resources (
         lesson_id,
         title,
         file_url,
         file_type,
         file_size_bytes
       )
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         id,
         lesson_id,
         title,
         file_url,
         file_type,
         file_size_bytes,
         created_at;`,
      [
        lessonId,
        normalizedTitle,
        upload.relativePath,
        fileExtension || 'file',
        file.size || null,
      ],
    );

    return this.mapLessonResource(result.rows[0]);
  }

  async updateLessonResource(
    courseId: string,
    sectionId: string,
    lessonId: string,
    resourceId: string,
    dto: UpdateLessonResourceDto,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);
    await this.assertResourceBelongsToLesson(resourceId, lessonId);

    const columns: string[] = [];
    const values: unknown[] = [];

    if (dto.title !== undefined) {
      columns.push('title');
      values.push(dto.title.trim());
    }
    if (dto.fileUrl !== undefined) {
      columns.push('file_url');
      values.push(dto.fileUrl);
    }
    if (dto.fileType !== undefined) {
      columns.push('file_type');
      values.push(dto.fileType.trim().toLowerCase());
    }
    if (dto.fileSizeBytes !== undefined) {
      columns.push('file_size_bytes');
      values.push(dto.fileSizeBytes);
    }

    if (columns.length === 0) {
      const existing = await this.getLessonResourceRowById(resourceId);
      return this.mapLessonResource(existing);
    }

    const setClause = columns
      .map((column, idx) => `${column} = $${idx + 2}`)
      .join(', ');

    const result = await this.databaseService.query<LessonResourceRow>(
      `UPDATE app.lesson_resources
       SET ${setClause}
       WHERE id = $1
       RETURNING
         id,
         lesson_id,
         title,
         file_url,
         file_type,
         file_size_bytes,
         created_at;`,
      [resourceId, ...values],
    );

    return this.mapLessonResource(result.rows[0]);
  }

  async deleteLessonResource(
    courseId: string,
    sectionId: string,
    lessonId: string,
    resourceId: string,
    user: AuthUser,
  ) {
    await this.assertManagePermission(courseId, user);
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    await this.assertLessonBelongsToSection(lessonId, sectionId);
    await this.assertResourceBelongsToLesson(resourceId, lessonId);

    await this.databaseService.query(
      `DELETE FROM app.lesson_resources WHERE id = $1;`,
      [resourceId],
    );

    return { success: true };
  }

  async getLessonResourceDownload(
    courseId: string,
    sectionId: string,
    lessonId: string,
    resourceId: string,
    user: AuthUser,
  ) {
    await this.assertSectionBelongsToCourse(sectionId, courseId);
    const lesson = await this.getLessonRowById(lessonId);

    if (lesson.section_id !== sectionId) {
      throw new NotFoundException('Lesson not found for this section.');
    }

    await this.assertResourceBelongsToLesson(resourceId, lessonId);
    await this.assertResourceDownloadPermission(courseId, lesson, user);

    const resource = await this.getLessonResourceRowById(resourceId);
    const absolutePath = await this.resolveLocalResourcePath(resource.file_url);
    const fileName = this.buildDownloadFileName(resource, absolutePath);

    return {
      stream: createReadStream(absolutePath),
      fileName,
      contentType: this.resolveMimeType(resource.file_type),
    };
  }

  private async getCourseProgressDetail(courseId: string, studentId: string) {
    const lessonsResult = await this.databaseService.query<CourseLessonListRow>(
      `SELECT
        section.id AS section_id,
        section.title AS section_title,
        section.position AS section_position,
        lesson.id AS lesson_id,
        lesson.title AS lesson_title,
        lesson.position AS lesson_position,
        lesson.duration_seconds AS lesson_duration_seconds,
        lesson.is_preview AS lesson_is_preview
      FROM app.course_sections section
      INNER JOIN app.lessons lesson ON lesson.section_id = section.id
      WHERE section.course_id = $1
      ORDER BY section.position ASC, lesson.position ASC;`,
      [courseId],
    );

    const lessonIds = lessonsResult.rows.map((lesson) => lesson.lesson_id);
    const progressRows: LessonProgressRow[] =
      lessonIds.length > 0
        ? (
            await this.databaseService.query<LessonProgressRow>(
              `SELECT
                lesson_id,
                student_id,
                completed_at,
                last_position_seconds,
                updated_at
               FROM app.lesson_progress
               WHERE student_id = $1
                 AND lesson_id = ANY($2::uuid[]);`,
              [studentId, lessonIds],
            )
          ).rows
        : [];

    const progressByLesson = new Map<string, LessonProgressRow>(
      progressRows.map((progress): [string, LessonProgressRow] => [
        progress.lesson_id,
        progress,
      ]),
    );

    let completedLessons = 0;
    let lastProgressLessonId: string | null = null;
    let lastProgressPositionSeconds = 0;
    let lastProgressUpdatedAt: string | null = null;

    const lessons = lessonsResult.rows.map((lesson) => {
      const progress = progressByLesson.get(lesson.lesson_id) ?? null;
      if (progress?.completed_at) {
        completedLessons += 1;
      }
      if (
        progress &&
        (!lastProgressUpdatedAt ||
          new Date(progress.updated_at).getTime() >
            new Date(lastProgressUpdatedAt).getTime())
      ) {
        lastProgressLessonId = progress.lesson_id;
        lastProgressPositionSeconds = progress.last_position_seconds;
        lastProgressUpdatedAt = progress.updated_at;
      }

      return {
        lessonId: lesson.lesson_id,
        title: lesson.lesson_title,
        sectionId: lesson.section_id,
        sectionTitle: lesson.section_title,
        sectionPosition: lesson.section_position,
        lessonPosition: lesson.lesson_position,
        durationSeconds: lesson.lesson_duration_seconds,
        isPreview: lesson.lesson_is_preview,
        completed: progress?.completed_at !== null && progress !== null,
        completedAt: progress?.completed_at ?? null,
        lastPositionSeconds: progress?.last_position_seconds ?? 0,
        updatedAt: progress?.updated_at ?? null,
      };
    });

    const lessonById = new Map<string, CourseLessonListRow>(
      lessonsResult.rows.map((lesson): [string, CourseLessonListRow] => [
        lesson.lesson_id,
        lesson,
      ]),
    );
    const totalLessons = lessonsResult.rows.length;
    const progressPercent = this.computeProgressPercent(
      totalLessons,
      completedLessons,
    );
    const lastProgressLesson: CourseLessonListRow | null =
      lastProgressLessonId !== null
        ? (lessonById.get(lastProgressLessonId) ?? null)
        : null;

    return {
      courseId,
      totalLessons,
      completedLessons,
      progressPercent,
      isCompleted: totalLessons > 0 && completedLessons >= totalLessons,
      lastLessonId: lastProgressLessonId,
      lastLessonTitle: lastProgressLesson?.lesson_title ?? null,
      lastSectionId: lastProgressLesson?.section_id ?? null,
      lastPositionSeconds: lastProgressPositionSeconds,
      updatedAt: lastProgressUpdatedAt,
      lessons,
    };
  }

  private async getCourseDetailById(courseId: string, publicView = false) {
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
      Array<
        LessonView & {
          video: LessonVideoView | null;
          resources: LessonResourceView[];
        }
      >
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

      const lessonIds = lessonsResult.rows.map((lesson) => lesson.id);
      let videosByLesson = new Map<string, LessonVideoView>();
      let resourcesByLesson = new Map<string, LessonResourceView[]>();

      if (lessonIds.length > 0) {
        const videosResult = await this.databaseService.query<LessonVideoRow>(
          `SELECT
            id,
            lesson_id,
            storage_provider,
            playback_url,
            source_filename,
            status,
            duration_seconds,
            created_at,
            updated_at
           FROM app.lesson_videos
           WHERE lesson_id = ANY($1::uuid[]);`,
          [lessonIds],
        );

        videosByLesson = new Map(
          videosResult.rows.map((video) => [
            video.lesson_id,
            this.mapLessonVideo(video),
          ]),
        );

        const resourcesResult =
          await this.databaseService.query<LessonResourceRow>(
            `SELECT
            id,
            lesson_id,
            title,
            file_url,
            file_type,
            file_size_bytes,
            created_at
           FROM app.lesson_resources
           WHERE lesson_id = ANY($1::uuid[])
           ORDER BY lesson_id, created_at ASC;`,
            [lessonIds],
          );

        resourcesByLesson = resourcesResult.rows.reduce((acc, resource) => {
          const key = resource.lesson_id;
          const list = acc.get(key) ?? [];
          list.push(this.mapLessonResource(resource));
          acc.set(key, list);
          return acc;
        }, new Map<string, LessonResourceView[]>());
      }

      lessonsBySection = lessonsResult.rows.reduce((acc, lesson) => {
        const key = lesson.section_id;
        const list = acc.get(key) ?? [];
        const isRestricted = publicView && !lesson.is_preview;

        list.push({
          ...this.mapLesson(lesson),
          video: isRestricted ? null : (videosByLesson.get(lesson.id) ?? null),
          resources: isRestricted
            ? []
            : (resourcesByLesson.get(lesson.id) ?? []),
        });
        acc.set(key, list);
        return acc;
      }, new Map<string, Array<LessonView & { video: LessonVideoView | null; resources: LessonResourceView[] }>>());
    }

    return {
      ...this.mapCourse(course),
      sections: sectionsResult.rows.map((section) => ({
        ...this.mapSection(section),
        lessons: lessonsBySection.get(section.id) ?? [],
      })),
    };
  }

  private async buildCoursePatch(
    dto: UpdateCourseDto,
    isAdmin: boolean,
    user: AuthUser,
    courseId: string,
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
    if (dto.subtitle !== undefined) {
      columns.push('subtitle');
      values.push(dto.subtitle);
    }
    if (dto.coverImageUrl !== undefined) {
      columns.push('cover_image_url');
      values.push(dto.coverImageUrl || null);
    }
    if (dto.promoVideoUrl !== undefined) {
      columns.push('promo_video_url');
      values.push(dto.promoVideoUrl || null);
    }
    if (dto.category !== undefined) {
      columns.push('category');
      values.push(dto.category.toLowerCase().trim());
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
    if (dto.slug !== undefined) {
      columns.push('slug');
      values.push(await this.generateUniqueSlug(dto.slug, courseId));
    }
    if (dto.instructorId !== undefined) {
      if (!isAdmin) {
        throw new ForbiddenException(
          'Only admins can change instructor assignment.',
        );
      }
      const nextInstructorId = dto.instructorId ?? user.sub;
      await this.ensureUserExists(nextInstructorId);
      columns.push('instructor_id');
      values.push(nextInstructorId);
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

  private async generateUniqueSlug(input: string, currentCourseId?: string) {
    const base = slugifyCourse(input);
    let slug = base;
    let suffix = 1;

    while (await this.slugExists(slug, currentCourseId)) {
      suffix += 1;
      slug = `${base}-${suffix}`;
    }

    return slug;
  }

  private async slugExists(slug: string, currentCourseId?: string) {
    const values: unknown[] = [slug];
    let where = 'slug = $1';

    if (currentCourseId) {
      values.push(currentCourseId);
      where += ` AND id <> $${values.length}`;
    }

    const result = await this.databaseService.query<CountRow>(
      `SELECT COUNT(*)::text AS count
       FROM app.courses
       WHERE ${where};`,
      values,
    );

    return Number(result.rows[0]?.count ?? 0) > 0;
  }

  private normalizeProgressPosition(
    rawSeconds: number,
    lessonDurationSeconds: number,
  ) {
    const normalized = Math.max(0, Math.round(rawSeconds));
    if (lessonDurationSeconds <= 0) {
      return normalized;
    }

    return Math.min(normalized, lessonDurationSeconds);
  }

  private computeProgressPercent(
    totalLessons: number,
    completedLessons: number,
  ) {
    if (totalLessons <= 0) {
      return 0;
    }

    const raw = Math.round((completedLessons / totalLessons) * 100);
    return Math.max(0, Math.min(100, raw));
  }

  private buildCertificateNumber(
    courseId: string,
    studentId: string,
    completionDate: string,
  ) {
    const dateToken = completionDate.slice(0, 10).replace(/-/g, '');
    return `LMC-${dateToken}-${courseId.slice(0, 8)}-${studentId.slice(0, 8)}`.toUpperCase();
  }

  private buildCertificatePdf(input: {
    studentName: string;
    courseTitle: string;
    completionDate: string;
    certificateNumber: string;
  }) {
    const completionDate = input.completionDate.slice(0, 10);
    const lines = [
      'BT',
      '/F1 40 Tf',
      '72 500 Td',
      `(${this.escapePdfText('LM Capacitaciones')}) Tj`,
      '0 -56 Td',
      '/F1 24 Tf',
      `(${this.escapePdfText('Certificado de finalizacion')}) Tj`,
      '0 -58 Td',
      '/F1 14 Tf',
      `(${this.escapePdfText('Se certifica que')}) Tj`,
      '0 -32 Td',
      '/F1 26 Tf',
      `(${this.escapePdfText(input.studentName)}) Tj`,
      '0 -38 Td',
      '/F1 14 Tf',
      `(${this.escapePdfText('ha completado satisfactoriamente el curso')}) Tj`,
      '0 -30 Td',
      '/F1 20 Tf',
      `(${this.escapePdfText(input.courseTitle)}) Tj`,
      '0 -42 Td',
      '/F1 12 Tf',
      `(${this.escapePdfText(`Fecha: ${completionDate}`)}) Tj`,
      '0 -22 Td',
      `(${this.escapePdfText(`Certificado: ${input.certificateNumber}`)}) Tj`,
      'ET',
    ];

    const content = `${lines.join('\n')}\n`;
    const objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
      '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
      `5 0 obj\n<< /Length ${Buffer.byteLength(content, 'utf8')} >>\nstream\n${content}endstream\nendobj\n`,
    ];

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [];
    for (const object of objects) {
      offsets.push(Buffer.byteLength(pdf, 'utf8'));
      pdf += object;
    }

    const xrefStart = Buffer.byteLength(pdf, 'utf8');
    const xrefRows = offsets
      .map((offset) => `${offset.toString().padStart(10, '0')} 00000 n `)
      .join('\n');

    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${xrefRows}\n`;
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
    pdf += `startxref\n${xrefStart}\n%%EOF`;

    return Buffer.from(pdf, 'utf8');
  }

  private escapePdfText(input: string) {
    return input
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  private mapCourse(course: CourseRow) {
    return {
      id: course.id,
      instructorId: course.instructor_id,
      instructorName: course.instructor_name,
      title: course.title,
      slug: course.slug,
      description: course.description,
      subtitle: course.subtitle,
      coverImageUrl: course.cover_image_url,
      promoVideoUrl: course.promo_video_url,
      category: course.category,
      level: course.level,
      priceCents: course.price_cents,
      currency: course.currency,
      isPublished: course.is_published,
      workflowStatus: course.workflow_status,
      reviewFeedback: course.review_feedback ?? null,
      reviewedBy: course.reviewed_by ?? null,
      reviewedByName: course.reviewed_by_name ?? null,
      reviewedAt: course.reviewed_at ?? null,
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

  private mapLesson(lesson: LessonRow): LessonView {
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

  private mapLessonVideo(video: LessonVideoRow): LessonVideoView {
    return {
      id: video.id,
      lessonId: video.lesson_id,
      storageProvider: video.storage_provider,
      playbackUrl: video.playback_url,
      sourceFilename: video.source_filename,
      status: video.status,
      durationSeconds: video.duration_seconds,
      createdAt: video.created_at,
      updatedAt: video.updated_at,
    };
  }

  private mapLessonResource(resource: LessonResourceRow): LessonResourceView {
    return {
      id: resource.id,
      lessonId: resource.lesson_id,
      title: resource.title,
      fileUrl: resource.file_url,
      fileType: resource.file_type,
      fileSizeBytes: resource.file_size_bytes
        ? Number(resource.file_size_bytes)
        : null,
      createdAt: resource.created_at,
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
        c.subtitle,
        c.cover_image_url,
        c.promo_video_url,
        c.category,
        c.level,
        c.price_cents,
        c.currency,
        c.is_published,
        c.workflow_status,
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
    const values: unknown[] = [slug];
    let filters = 'c.slug = $1';

    if (onlyPublished) {
      filters += ' AND c.is_published = TRUE';
    }

    const result = await this.databaseService.query<CourseRow>(
      `SELECT
        c.id,
        c.instructor_id,
        c.title,
        c.slug,
        c.description,
        c.subtitle,
        c.cover_image_url,
        c.promo_video_url,
        c.category,
        c.level,
        c.price_cents,
        c.currency,
        c.is_published,
        c.workflow_status,
        c.created_at,
        c.updated_at,
        u.full_name AS instructor_name
      FROM app.courses c
      INNER JOIN app.users u ON u.id = c.instructor_id
      WHERE ${filters};`,
      values,
    );

    const course = result.rows[0];
    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    return course;
  }

  private async getSectionById(sectionId: string) {
    const row = await this.getSectionRowById(sectionId);
    return this.mapSection(row);
  }

  private async getLessonById(lessonId: string) {
    const row = await this.getLessonRowById(lessonId);
    return this.mapLesson(row);
  }

  private async getSectionRowById(sectionId: string) {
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

    return section;
  }

  private async getLessonRowById(lessonId: string) {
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

    return lesson;
  }

  private async getLessonVideoRowByLessonId(
    lessonId: string,
    required: true,
  ): Promise<LessonVideoRow>;
  private async getLessonVideoRowByLessonId(
    lessonId: string,
    required?: false,
  ): Promise<LessonVideoRow | null>;
  private async getLessonVideoRowByLessonId(
    lessonId: string,
    required = false,
  ) {
    const result = await this.databaseService.query<LessonVideoRow>(
      `SELECT
        id,
        lesson_id,
        storage_provider,
        playback_url,
        source_filename,
        status,
        duration_seconds,
        created_at,
        updated_at
       FROM app.lesson_videos
       WHERE lesson_id = $1;`,
      [lessonId],
    );

    const video = result.rows[0] ?? null;
    if (!video && required) {
      throw new NotFoundException('Lesson video not found.');
    }

    return video;
  }

  private async getLessonResourceRowById(resourceId: string) {
    const result = await this.databaseService.query<LessonResourceRow>(
      `SELECT
        id,
        lesson_id,
        title,
        file_url,
        file_type,
        file_size_bytes,
        created_at
       FROM app.lesson_resources
       WHERE id = $1;`,
      [resourceId],
    );

    const resource = result.rows[0];
    if (!resource) {
      throw new NotFoundException('Lesson resource not found.');
    }

    return resource;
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
    const result = await this.databaseService.query<IdRow>(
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
    const result = await this.databaseService.query<IdRow>(
      `SELECT id
       FROM app.lessons
       WHERE id = $1 AND section_id = $2;`,
      [lessonId, sectionId],
    );

    if (!result.rows[0]) {
      throw new NotFoundException('Lesson not found for this section.');
    }
  }

  private async assertResourceBelongsToLesson(
    resourceId: string,
    lessonId: string,
  ) {
    const result = await this.databaseService.query<IdRow>(
      `SELECT id
       FROM app.lesson_resources
       WHERE id = $1 AND lesson_id = $2;`,
      [resourceId, lessonId],
    );

    if (!result.rows[0]) {
      throw new NotFoundException('Resource not found for this lesson.');
    }
  }

  private async assertResourceDownloadPermission(
    courseId: string,
    lesson: LessonRow,
    user: AuthUser,
  ) {
    if (this.hasRole(user, RoleName.ADMIN)) {
      return;
    }

    const course = await this.getCourseById(courseId);
    const isOwnerInstructor =
      this.hasRole(user, RoleName.INSTRUCTOR) &&
      course.instructor_id === user.sub;
    if (isOwnerInstructor) {
      return;
    }

    if (!this.hasRole(user, RoleName.ALUMNO)) {
      throw new ForbiddenException(
        'You do not have permission to download this resource.',
      );
    }

    if (lesson.is_preview) {
      return;
    }

    const enrolled = await this.isStudentEnrolled(courseId, user.sub);
    if (!enrolled) {
      throw new ForbiddenException(
        'Only enrolled students can download this resource.',
      );
    }
  }

  private async isStudentEnrolled(courseId: string, studentId: string) {
    const result = await this.databaseService.query<CountRow>(
      `SELECT COUNT(*)::text AS count
       FROM app.enrollments
       WHERE course_id = $1 AND student_id = $2;`,
      [courseId, studentId],
    );

    return Number(result.rows[0]?.count ?? 0) > 0;
  }

  private async resolveLocalResourcePath(fileUrl: string) {
    const pathFromUrl = this.extractPathname(fileUrl);
    if (!pathFromUrl.startsWith('/uploads/resources/')) {
      throw new BadRequestException(
        'This resource is not stored in local secure storage.',
      );
    }

    const relative = pathFromUrl.replace(/^\/+/, '');
    const absolute = resolve(process.cwd(), relative);
    const root = resolve(this.uploadsRoot);

    if (!absolute.startsWith(root)) {
      throw new BadRequestException('Invalid resource path.');
    }

    try {
      await fs.access(absolute);
    } catch {
      throw new NotFoundException('Resource file was not found.');
    }

    return absolute;
  }

  private extractPathname(input: string) {
    try {
      return new URL(input).pathname;
    } catch {
      return input;
    }
  }

  private buildDownloadFileName(
    resource: LessonResourceRow,
    absolutePath: string,
  ) {
    const extension = extname(absolutePath).toLowerCase();
    const cleanTitle = this.sanitizeFileName(resource.title || 'recurso');

    if (extension && cleanTitle.toLowerCase().endsWith(extension)) {
      return cleanTitle;
    }

    return `${cleanTitle}${extension}`;
  }

  private sanitizeFileName(input: string) {
    const compact = input
      .trim()
      .replace(/[\\/:*?"<>|]/g, '-')
      .replace(/\s+/g, ' ');

    return compact || 'recurso';
  }

  private resolveMimeType(fileType: string) {
    const normalized = fileType.toLowerCase();
    switch (normalized) {
      case 'pdf':
        return 'application/pdf';
      case 'doc':
        return 'application/msword';
      case 'docx':
        return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      case 'ppt':
        return 'application/vnd.ms-powerpoint';
      case 'pptx':
        return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      case 'xls':
        return 'application/vnd.ms-excel';
      case 'xlsx':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'zip':
        return 'application/zip';
      default:
        return 'application/octet-stream';
    }
  }

  private async countSections(tx: TxClient, courseId: string) {
    const result = await tx.query<CountRow>(
      `SELECT COUNT(*)::text AS count
       FROM app.course_sections
       WHERE course_id = $1;`,
      [courseId],
    );

    return Number(result.rows[0]?.count ?? 0);
  }

  private async countLessons(tx: TxClient, sectionId: string) {
    const result = await tx.query<CountRow>(
      `SELECT COUNT(*)::text AS count
       FROM app.lessons
       WHERE section_id = $1;`,
      [sectionId],
    );

    return Number(result.rows[0]?.count ?? 0);
  }

  private async shiftSectionPositionsForInsert(
    tx: TxClient,
    courseId: string,
    fromPosition: number,
  ) {
    await tx.query(
      `UPDATE app.course_sections
       SET position = position + 10000
       WHERE course_id = $1 AND position >= $2;`,
      [courseId, fromPosition],
    );

    await tx.query(
      `UPDATE app.course_sections
       SET position = position - 9999
       WHERE course_id = $1 AND position >= $2;`,
      [courseId, fromPosition + 10000],
    );
  }

  private async shiftLessonPositionsForInsert(
    tx: TxClient,
    sectionId: string,
    fromPosition: number,
  ) {
    await tx.query(
      `UPDATE app.lessons
       SET position = position + 10000
       WHERE section_id = $1 AND position >= $2;`,
      [sectionId, fromPosition],
    );

    await tx.query(
      `UPDATE app.lessons
       SET position = position - 9999
       WHERE section_id = $1 AND position >= $2;`,
      [sectionId, fromPosition + 10000],
    );
  }

  private async moveSectionPosition(
    tx: TxClient,
    courseId: string,
    sectionId: string,
    currentPosition: number,
    targetPosition: number,
  ) {
    if (targetPosition === currentPosition) {
      return;
    }

    await tx.query(
      `UPDATE app.course_sections
       SET position = 0
       WHERE id = $1;`,
      [sectionId],
    );

    if (targetPosition < currentPosition) {
      await tx.query(
        `UPDATE app.course_sections
         SET position = position + 10000
         WHERE course_id = $1
           AND position >= $2
           AND position < $3;`,
        [courseId, targetPosition, currentPosition],
      );

      await tx.query(
        `UPDATE app.course_sections
         SET position = position - 9999
         WHERE course_id = $1
           AND position >= $2
           AND position < $3;`,
        [courseId, targetPosition + 10000, currentPosition + 10000],
      );
    } else {
      await tx.query(
        `UPDATE app.course_sections
         SET position = position + 10000
         WHERE course_id = $1
           AND position > $2
           AND position <= $3;`,
        [courseId, currentPosition, targetPosition],
      );

      await tx.query(
        `UPDATE app.course_sections
         SET position = position - 10001
         WHERE course_id = $1
           AND position > $2
           AND position <= $3;`,
        [courseId, currentPosition + 10000, targetPosition + 10000],
      );
    }

    await tx.query(
      `UPDATE app.course_sections
       SET position = $2,
           updated_at = NOW()
       WHERE id = $1;`,
      [sectionId, targetPosition],
    );
  }

  private async moveLessonPosition(
    tx: TxClient,
    sectionId: string,
    lessonId: string,
    currentPosition: number,
    targetPosition: number,
  ) {
    if (targetPosition === currentPosition) {
      return;
    }

    await tx.query(
      `UPDATE app.lessons
       SET position = 0
       WHERE id = $1;`,
      [lessonId],
    );

    if (targetPosition < currentPosition) {
      await tx.query(
        `UPDATE app.lessons
         SET position = position + 10000
         WHERE section_id = $1
           AND position >= $2
           AND position < $3;`,
        [sectionId, targetPosition, currentPosition],
      );

      await tx.query(
        `UPDATE app.lessons
         SET position = position - 9999
         WHERE section_id = $1
           AND position >= $2
           AND position < $3;`,
        [sectionId, targetPosition + 10000, currentPosition + 10000],
      );
    } else {
      await tx.query(
        `UPDATE app.lessons
         SET position = position + 10000
         WHERE section_id = $1
           AND position > $2
           AND position <= $3;`,
        [sectionId, currentPosition, targetPosition],
      );

      await tx.query(
        `UPDATE app.lessons
         SET position = position - 10001
         WHERE section_id = $1
           AND position > $2
           AND position <= $3;`,
        [sectionId, currentPosition + 10000, targetPosition + 10000],
      );
    }

    await tx.query(
      `UPDATE app.lessons
       SET position = $2,
           updated_at = NOW()
       WHERE id = $1;`,
      [lessonId, targetPosition],
    );
  }

  private async normalizeSectionPositions(tx: TxClient, courseId: string) {
    await tx.query(
      `WITH ordered AS (
         SELECT id, ROW_NUMBER() OVER (ORDER BY position ASC, created_at ASC) AS new_position
         FROM app.course_sections
         WHERE course_id = $1
       )
       UPDATE app.course_sections AS section
       SET position = ordered.new_position + 10000
       FROM ordered
       WHERE section.id = ordered.id;`,
      [courseId],
    );

    await tx.query(
      `UPDATE app.course_sections
       SET position = position - 10000,
           updated_at = NOW()
       WHERE course_id = $1;`,
      [courseId],
    );
  }

  private async normalizeLessonPositions(tx: TxClient, sectionId: string) {
    await tx.query(
      `WITH ordered AS (
         SELECT id, ROW_NUMBER() OVER (ORDER BY position ASC, created_at ASC) AS new_position
         FROM app.lessons
         WHERE section_id = $1
       )
       UPDATE app.lessons AS lesson
       SET position = ordered.new_position + 10000
       FROM ordered
       WHERE lesson.id = ordered.id;`,
      [sectionId],
    );

    await tx.query(
      `UPDATE app.lessons
       SET position = position - 10000,
           updated_at = NOW()
       WHERE section_id = $1;`,
      [sectionId],
    );
  }

  private assertReorderPayload(
    existingIds: string[],
    requestedIds: string[],
    label: string,
  ) {
    if (existingIds.length === 0) {
      throw new BadRequestException(`No ${label} found to reorder.`);
    }

    if (existingIds.length !== requestedIds.length) {
      throw new BadRequestException(
        `The reorder payload must include all ${label} ids exactly once.`,
      );
    }

    const existingSet = new Set(existingIds);
    const invalidId = requestedIds.find((id) => !existingSet.has(id));
    if (invalidId) {
      throw new BadRequestException(
        `The ${label} reorder payload contains an invalid id.`,
      );
    }
  }

  private assertCourseReadyForPublish(detail: {
    title: string;
    description: string;
    category: string;
    coverImageUrl: string | null;
    sections: Array<{ lessons: Array<{ id: string }> }>;
  }) {
    if (detail.title.trim().length < 6) {
      throw new BadRequestException('Course title is too short to publish.');
    }

    if (detail.description.trim().length < 20) {
      throw new BadRequestException(
        'Course description is too short to publish.',
      );
    }

    if (!detail.category?.trim()) {
      throw new BadRequestException(
        'Course category is required before publishing.',
      );
    }

    if (!detail.coverImageUrl) {
      throw new BadRequestException(
        'Course cover image is required before publishing.',
      );
    }

    if (detail.sections.length === 0) {
      throw new BadRequestException(
        'At least one section is required before publishing.',
      );
    }

    const sectionWithoutLessons = detail.sections.find(
      (section) => section.lessons.length === 0,
    );

    if (sectionWithoutLessons) {
      throw new BadRequestException(
        'Each section must contain at least one lesson before publishing.',
      );
    }
  }

  private async syncLessonDurationFromVideo(
    lessonId: string,
    durationSeconds: number,
  ) {
    const safeDuration = Number.isFinite(durationSeconds)
      ? Math.max(0, Math.round(durationSeconds))
      : 0;

    await this.databaseService.query(
      `UPDATE app.lessons
       SET duration_seconds = $2,
           updated_at = NOW()
       WHERE id = $1;`,
      [lessonId, safeDuration],
    );
  }

  private detectVideoDurationSeconds(file: Express.Multer.File) {
    try {
      const duration = this.tryParseMp4Duration(file.buffer);
      if (duration > 0) {
        return duration;
      }
    } catch {
      return 0;
    }

    return 0;
  }

  private tryParseMp4Duration(buffer: Buffer) {
    const atom = Buffer.from('mvhd');
    const atomIndex = buffer.indexOf(atom);
    if (atomIndex < 0) {
      return 0;
    }

    const versionOffset = atomIndex + 4;
    if (versionOffset >= buffer.length) {
      return 0;
    }

    const version = buffer.readUInt8(versionOffset);
    if (version === 0) {
      const timescaleOffset = atomIndex + 16;
      const durationOffset = atomIndex + 20;
      if (durationOffset + 4 > buffer.length) {
        return 0;
      }

      const timescale = buffer.readUInt32BE(timescaleOffset);
      const duration = buffer.readUInt32BE(durationOffset);
      if (timescale <= 0 || duration <= 0) {
        return 0;
      }

      return Math.max(0, Math.round(duration / timescale));
    }

    if (version === 1) {
      const timescaleOffset = atomIndex + 24;
      const durationOffset = atomIndex + 28;
      if (durationOffset + 8 > buffer.length) {
        return 0;
      }

      const timescale = buffer.readUInt32BE(timescaleOffset);
      const duration = Number(buffer.readBigUInt64BE(durationOffset));
      if (timescale <= 0 || duration <= 0) {
        return 0;
      }

      return Math.max(0, Math.round(duration / timescale));
    }

    return 0;
  }

  private async persistUpload(
    file: Express.Multer.File,
    folder: 'videos' | 'resources',
  ) {
    if (!file.buffer) {
      throw new BadRequestException('Uploaded file could not be processed.');
    }

    const targetDir = join(this.uploadsRoot, folder);
    await fs.mkdir(targetDir, { recursive: true });

    const extension = this.resolveFileExtension(
      file.originalname,
      file.mimetype,
    );
    const base = this.slugifyFileBase(this.stripExtension(file.originalname));
    const suffix = Math.random().toString(36).slice(2, 8);
    const fileName = `${Date.now()}-${suffix}-${base}${extension}`;
    const absolutePath = join(targetDir, fileName);

    await fs.writeFile(absolutePath, file.buffer);

    const relative = `/uploads/${folder}/${fileName}`;
    return {
      absolutePath,
      relativePath: relative,
      publicUrl:
        folder === 'videos'
          ? `${this.getPublicApiUrl()}/media/videos/${fileName}`
          : `${this.getPublicApiUrl()}${relative}`,
    };
  }

  private getPublicApiUrl() {
    const fromEnv = this.configService.get<string>('PUBLIC_API_URL');
    if (fromEnv?.trim()) {
      return fromEnv.trim().replace(/\/+$/, '');
    }

    const port = this.configService.get<number>('PORT', 3001);
    return `http://localhost:${port}`;
  }

  private resolveFileExtension(originalName: string, mimeType: string) {
    const raw = extname(originalName).trim().toLowerCase();
    if (raw) {
      return raw;
    }

    const fallback = mimeType.split('/')[1]?.trim().toLowerCase();
    if (!fallback) {
      return '';
    }

    if (fallback === 'quicktime') {
      return '.mov';
    }

    return `.${fallback.replace(/[^a-z0-9]/g, '')}`;
  }

  private stripExtension(filename: string) {
    return filename.replace(/\.[^/.]+$/, '');
  }

  private slugifyFileBase(input: string) {
    const normalized = input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

    return normalized || 'archivo';
  }

  private async ensureUserExists(userId: string) {
    const result = await this.databaseService.query<IdRow>(
      `SELECT id FROM app.users WHERE id = $1;`,
      [userId],
    );

    if (!result.rows[0]) {
      throw new BadRequestException('Instructor user does not exist.');
    }
  }
}
