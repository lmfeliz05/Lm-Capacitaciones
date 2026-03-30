import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { SalesReportQueryDto } from './dto/sales-report.query.dto';
import { StudentProgressReportQueryDto } from './dto/student-progress-report.query.dto';

type SalesRow = {
  course_id: string;
  course_title: string;
  course_slug: string;
  orders_paid: string;
  students_paid: string;
  gross_revenue_cents: string;
  first_sale_at: string | null;
  last_sale_at: string | null;
};

type EnrollmentReportRow = {
  enrollment_id: string;
  course_id: string;
  student_id: string;
  enrolled_at: string;
  course_title: string;
  course_slug: string;
  student_name: string;
  student_email: string;
};

type TotalLessonsRow = {
  course_id: string;
  total_lessons: string;
};

type CompletedLessonsRow = {
  course_id: string;
  student_id: string;
  completed_lessons: string;
  last_activity_at: string | null;
};

@Injectable()
export class ReportsService {
  constructor(private readonly databaseService: DatabaseService) {}

  async getSalesByCourseReport(query: SalesReportQueryDto) {
    const values: unknown[] = [];
    const predicates: string[] = [`o.status = 'paid'`];

    if (query.courseId) {
      values.push(query.courseId);
      predicates.push(`o.course_id = $${values.length}`);
    }
    if (query.from) {
      values.push(query.from);
      predicates.push(`o.paid_at >= $${values.length}::timestamptz`);
    }
    if (query.to) {
      values.push(query.to);
      predicates.push(`o.paid_at <= $${values.length}::timestamptz`);
    }

    const result = await this.databaseService.query<SalesRow>(
      `SELECT
        o.course_id,
        c.title AS course_title,
        c.slug AS course_slug,
        COUNT(o.id)::text AS orders_paid,
        COUNT(DISTINCT o.student_id)::text AS students_paid,
        COALESCE(SUM(o.amount_cents), 0)::text AS gross_revenue_cents,
        MIN(o.paid_at)::text AS first_sale_at,
        MAX(o.paid_at)::text AS last_sale_at
      FROM app.orders o
      INNER JOIN app.courses c ON c.id = o.course_id
      WHERE ${predicates.join(' AND ')}
      GROUP BY o.course_id, c.title, c.slug
      ORDER BY COALESCE(SUM(o.amount_cents), 0) DESC, c.title ASC;`,
      values,
    );

    const rows = result.rows.map((row) => ({
      courseId: row.course_id,
      courseTitle: row.course_title,
      courseSlug: row.course_slug,
      ordersPaid: Number(row.orders_paid),
      studentsPaid: Number(row.students_paid),
      grossRevenueCents: Number(row.gross_revenue_cents),
      firstSaleAt: row.first_sale_at,
      lastSaleAt: row.last_sale_at,
    }));

    const summary = rows.reduce(
      (acc, row) => {
        acc.courses += 1;
        acc.ordersPaid += row.ordersPaid;
        acc.studentsPaid += row.studentsPaid;
        acc.grossRevenueCents += row.grossRevenueCents;
        return acc;
      },
      {
        courses: 0,
        ordersPaid: 0,
        studentsPaid: 0,
        grossRevenueCents: 0,
      },
    );

    return {
      filters: {
        courseId: query.courseId ?? null,
        from: query.from ?? null,
        to: query.to ?? null,
      },
      summary,
      rows,
    };
  }

  async getStudentProgressReport(query: StudentProgressReportQueryDto) {
    const values: unknown[] = [];
    const predicates: string[] = [];

    if (query.courseId) {
      values.push(query.courseId);
      predicates.push(`e.course_id = $${values.length}`);
    }

    if (query.search?.trim()) {
      values.push(`%${query.search.trim().toLowerCase()}%`);
      const index = values.length;
      predicates.push(
        `(LOWER(u.full_name) LIKE $${index} OR LOWER(u.email) LIKE $${index} OR LOWER(c.title) LIKE $${index})`,
      );
    }

    const whereClause =
      predicates.length > 0 ? `WHERE ${predicates.join(' AND ')}` : '';

    const enrollmentsResult =
      await this.databaseService.query<EnrollmentReportRow>(
        `SELECT
        e.id AS enrollment_id,
        e.course_id,
        e.student_id,
        e.enrolled_at,
        c.title AS course_title,
        c.slug AS course_slug,
        u.full_name AS student_name,
        u.email AS student_email
      FROM app.enrollments e
      INNER JOIN app.courses c ON c.id = e.course_id
      INNER JOIN app.users u ON u.id = e.student_id
      ${whereClause}
      ORDER BY e.enrolled_at DESC;`,
        values,
      );

    if (enrollmentsResult.rows.length === 0) {
      return {
        filters: {
          courseId: query.courseId ?? null,
          search: query.search ?? null,
        },
        summary: {
          enrollments: 0,
          completedEnrollments: 0,
          averageProgressPercent: 0,
        },
        rows: [],
      };
    }

    const courseIds = Array.from(
      new Set(enrollmentsResult.rows.map((row) => row.course_id)),
    );

    const totalLessonsResult =
      await this.databaseService.query<TotalLessonsRow>(
        `SELECT
        section.course_id,
        COUNT(lesson.id)::text AS total_lessons
      FROM app.course_sections section
      LEFT JOIN app.lessons lesson ON lesson.section_id = section.id
      WHERE section.course_id = ANY($1::uuid[])
      GROUP BY section.course_id;`,
        [courseIds],
      );

    const completedResult =
      await this.databaseService.query<CompletedLessonsRow>(
        `SELECT
        section.course_id,
        progress.student_id,
        COUNT(progress.lesson_id)::text AS completed_lessons,
        MAX(progress.updated_at)::text AS last_activity_at
      FROM app.lesson_progress progress
      INNER JOIN app.lessons lesson ON lesson.id = progress.lesson_id
      INNER JOIN app.course_sections section ON section.id = lesson.section_id
      WHERE progress.completed_at IS NOT NULL
        AND section.course_id = ANY($1::uuid[])
      GROUP BY section.course_id, progress.student_id;`,
        [courseIds],
      );

    const totalLessonsByCourse = new Map(
      totalLessonsResult.rows.map((row) => [
        row.course_id,
        Number(row.total_lessons ?? 0),
      ]),
    );

    const completedByCourseStudent = new Map(
      completedResult.rows.map((row) => [
        `${row.course_id}:${row.student_id}`,
        {
          completedLessons: Number(row.completed_lessons ?? 0),
          lastActivityAt: row.last_activity_at,
        },
      ]),
    );

    const rows = enrollmentsResult.rows.map((enrollment) => {
      const totalLessons = totalLessonsByCourse.get(enrollment.course_id) ?? 0;
      const completed = completedByCourseStudent.get(
        `${enrollment.course_id}:${enrollment.student_id}`,
      ) ?? {
        completedLessons: 0,
        lastActivityAt: null,
      };

      const progressPercent =
        totalLessons <= 0
          ? 0
          : Math.max(
              0,
              Math.min(
                100,
                Math.round((completed.completedLessons / totalLessons) * 100),
              ),
            );

      return {
        enrollmentId: enrollment.enrollment_id,
        courseId: enrollment.course_id,
        courseTitle: enrollment.course_title,
        courseSlug: enrollment.course_slug,
        studentId: enrollment.student_id,
        studentName: enrollment.student_name,
        studentEmail: enrollment.student_email,
        enrolledAt: enrollment.enrolled_at,
        totalLessons,
        completedLessons: completed.completedLessons,
        progressPercent,
        isCompleted:
          totalLessons > 0 && completed.completedLessons >= totalLessons,
        lastActivityAt: completed.lastActivityAt,
      };
    });

    const summary = rows.reduce(
      (acc, row) => {
        acc.enrollments += 1;
        acc.totalProgress += row.progressPercent;
        if (row.isCompleted) {
          acc.completedEnrollments += 1;
        }
        return acc;
      },
      {
        enrollments: 0,
        completedEnrollments: 0,
        totalProgress: 0,
      },
    );

    return {
      filters: {
        courseId: query.courseId ?? null,
        search: query.search ?? null,
      },
      summary: {
        enrollments: summary.enrollments,
        completedEnrollments: summary.completedEnrollments,
        averageProgressPercent:
          summary.enrollments > 0
            ? Math.round(summary.totalProgress / summary.enrollments)
            : 0,
      },
      rows,
    };
  }
}
