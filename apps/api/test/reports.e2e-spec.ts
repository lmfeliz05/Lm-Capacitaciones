import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { ReportsService } from '../src/reports/reports.service';

describe('Reports Controller (e2e)', () => {
  let app: INestApplication<App>;

  const mockReportsService = {
    getSalesByCourseReport: jest.fn(),
    getStudentProgressReport: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ReportsService)
      .useValue(mockReportsService)
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('GET /reports/admin/sales-by-course should return sales report', async () => {
    mockReportsService.getSalesByCourseReport.mockResolvedValue({
      summary: {
        courses: 1,
        ordersPaid: 3,
        studentsPaid: 2,
        grossRevenueCents: 15000,
      },
      rows: [
        {
          courseId: 'course-1',
          courseTitle: 'Power BI Pro',
          courseSlug: 'power-bi-pro',
          ordersPaid: 3,
          studentsPaid: 2,
          grossRevenueCents: 15000,
        },
      ],
    });

    const response = await request(app.getHttpServer())
      .get('/reports/admin/sales-by-course')
      .set('Authorization', 'Bearer fake-token')
      .expect(200);

    const payload = response.body as {
      rows: Array<{ courseId: string; grossRevenueCents: number }>;
      summary: { courses: number };
    };

    expect(payload.summary.courses).toBe(1);
    expect(payload.rows[0].courseId).toBe('course-1');
    expect(payload.rows[0].grossRevenueCents).toBe(15000);
  });

  it('GET /reports/admin/student-progress should return progress report', async () => {
    mockReportsService.getStudentProgressReport.mockResolvedValue({
      summary: {
        enrollments: 2,
        completedEnrollments: 1,
        averageProgressPercent: 75,
      },
      rows: [
        {
          enrollmentId: 'enr-1',
          courseId: 'course-1',
          studentId: 'student-1',
          progressPercent: 100,
          isCompleted: true,
        },
      ],
    });

    const response = await request(app.getHttpServer())
      .get('/reports/admin/student-progress')
      .set('Authorization', 'Bearer fake-token')
      .expect(200);

    const payload = response.body as {
      rows: Array<{ enrollmentId: string; progressPercent: number }>;
      summary: { averageProgressPercent: number };
    };

    expect(payload.summary.averageProgressPercent).toBe(75);
    expect(payload.rows[0].enrollmentId).toBe('enr-1');
    expect(payload.rows[0].progressPercent).toBe(100);
  });
});
