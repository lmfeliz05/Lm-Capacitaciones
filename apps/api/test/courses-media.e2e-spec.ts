import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Readable } from 'node:stream';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { CoursesService } from '../src/courses/courses.service';

describe('Courses Media Controller (e2e)', () => {
  let app: INestApplication<App>;

  const mockCoursesService = {
    getPublicCourseBySlug: jest.fn(),
    getLessonResourceDownload: jest.fn(),
    listMyEnrollments: jest.fn(),
    getMyCourseProgress: jest.fn(),
    enrollInCourse: jest.fn(),
    upsertLessonProgress: jest.fn(),
    getMyCourseCertificate: jest.fn(),
    listModerationCourses: jest.fn(),
    submitCourseForReview: jest.fn(),
    moderateCourse: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CoursesService)
      .useValue(mockCoursesService)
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

  it('GET /courses/public/:slug should return course payload with media fields', async () => {
    mockCoursesService.getPublicCourseBySlug.mockResolvedValue({
      id: 'course-1',
      slug: 'curso-media',
      title: 'Curso Media',
      description: 'Descripcion de prueba',
      sections: [
        {
          id: 'section-1',
          title: 'Modulo 1',
          position: 1,
          lessons: [
            {
              id: 'lesson-preview',
              title: 'Leccion Preview',
              isPreview: true,
              video: {
                playbackUrl: 'http://localhost:3001/media/videos/preview.mp4',
              },
              resources: [{ id: 'resource-preview', title: 'Guia Preview' }],
            },
            {
              id: 'lesson-locked',
              title: 'Leccion Privada',
              isPreview: false,
              video: null,
              resources: [],
            },
          ],
        },
      ],
    });

    const response = await request(app.getHttpServer())
      .get('/courses/public/curso-media')
      .expect(200);

    const payload = response.body as {
      sections: Array<{
        lessons: Array<{
          title: string;
          isPreview: boolean;
          video: unknown;
          resources: unknown[];
        }>;
      }>;
    };

    const lessons = payload.sections.flatMap((section) => section.lessons);
    const previewLesson = lessons.find(
      (lesson) => lesson.title === 'Leccion Preview',
    );
    const lockedLesson = lessons.find(
      (lesson) => lesson.title === 'Leccion Privada',
    );

    expect(previewLesson).toBeDefined();
    expect(previewLesson?.isPreview).toBe(true);
    expect(previewLesson?.video).not.toBeNull();
    expect(previewLesson?.resources.length).toBeGreaterThan(0);

    expect(lockedLesson).toBeDefined();
    expect(lockedLesson?.isPreview).toBe(false);
    expect(lockedLesson?.video).toBeNull();
    expect(lockedLesson?.resources).toEqual([]);
  });

  it('GET /courses/.../resources/:resourceId/download should stream attachment', async () => {
    mockCoursesService.getLessonResourceDownload.mockResolvedValue({
      stream: Readable.from(Buffer.from('resource file')),
      fileName: 'guia-preview.pdf',
      contentType: 'application/pdf',
    });

    await request(app.getHttpServer())
      .get(
        '/courses/course-1/sections/section-1/lessons/lesson-1/resources/resource-1/download',
      )
      .set('Authorization', 'Bearer fake-token')
      .expect(200)
      .expect((res) => {
        expect(res.headers['content-disposition']).toContain('attachment');
        expect(res.headers['content-type']).toContain('application/pdf');
      });
  });

  it('GET /courses/me/enrollments should return enrollment list', async () => {
    mockCoursesService.listMyEnrollments.mockResolvedValue([
      {
        enrollmentId: 'enrollment-1',
        courseId: 'course-1',
        progress: {
          progressPercent: 50,
        },
      },
    ]);

    const response = await request(app.getHttpServer())
      .get('/courses/me/enrollments')
      .set('Authorization', 'Bearer fake-token')
      .expect(200);

    const payload = response.body as Array<{
      courseId: string;
      progress: {
        progressPercent: number;
      };
    }>;

    expect(Array.isArray(payload)).toBe(true);
    expect(payload[0].courseId).toBe('course-1');
    expect(payload[0].progress.progressPercent).toBe(50);
  });

  it('POST /courses/:courseId/enroll should enroll current user', async () => {
    mockCoursesService.enrollInCourse.mockResolvedValue({
      enrollmentId: 'enrollment-1',
      courseId: 'course-1',
      studentId: 'student-1',
      alreadyEnrolled: false,
    });

    const response = await request(app.getHttpServer())
      .post('/courses/course-1/enroll')
      .set('Authorization', 'Bearer fake-token')
      .expect(201);

    const payload = response.body as {
      enrollmentId: string;
      alreadyEnrolled: boolean;
    };

    expect(payload.enrollmentId).toBe('enrollment-1');
    expect(payload.alreadyEnrolled).toBe(false);
  });

  it('POST /courses/:courseId/.../lessons/:lessonId/progress should persist lesson progress', async () => {
    mockCoursesService.upsertLessonProgress.mockResolvedValue({
      lessonProgress: {
        lessonId: 'lesson-1',
        completed: true,
      },
      courseProgress: {
        courseId: 'course-1',
        progressPercent: 100,
      },
    });

    const response = await request(app.getHttpServer())
      .post('/courses/course-1/sections/section-1/lessons/lesson-1/progress')
      .set('Authorization', 'Bearer fake-token')
      .send({ completed: true })
      .expect(201);

    const payload = response.body as {
      lessonProgress: {
        lessonId: string;
      };
      courseProgress: {
        progressPercent: number;
      };
    };

    expect(payload.lessonProgress.lessonId).toBe('lesson-1');
    expect(payload.courseProgress.progressPercent).toBe(100);
  });

  it('GET /courses/me/enrollments/:courseId/certificate should stream certificate pdf', async () => {
    mockCoursesService.getMyCourseCertificate.mockResolvedValue({
      buffer: Buffer.from('%PDF-1.4\nfake'),
      fileName: 'certificado-curso.pdf',
      contentType: 'application/pdf',
    });

    await request(app.getHttpServer())
      .get('/courses/me/enrollments/course-1/certificate')
      .set('Authorization', 'Bearer fake-token')
      .expect(200)
      .expect((res) => {
        expect(res.headers['content-disposition']).toContain('attachment');
        expect(res.headers['content-type']).toContain('application/pdf');
      });
  });

  it('GET /courses/admin/moderation should return moderation list', async () => {
    mockCoursesService.listModerationCourses.mockResolvedValue([
      {
        id: 'course-1',
        title: 'Curso pending',
        workflowStatus: 'ready_for_review',
      },
    ]);

    const response = await request(app.getHttpServer())
      .get('/courses/admin/moderation')
      .set('Authorization', 'Bearer fake-token')
      .expect(200);

    const payload = response.body as Array<{
      id: string;
      workflowStatus: string;
    }>;
    expect(payload[0].id).toBe('course-1');
    expect(payload[0].workflowStatus).toBe('ready_for_review');
  });

  it('POST /courses/:courseId/submit-review should move course to review', async () => {
    mockCoursesService.submitCourseForReview.mockResolvedValue({
      id: 'course-1',
      workflowStatus: 'ready_for_review',
    });

    const response = await request(app.getHttpServer())
      .post('/courses/course-1/submit-review')
      .set('Authorization', 'Bearer fake-token')
      .expect(201);

    const payload = response.body as { workflowStatus: string };
    expect(payload.workflowStatus).toBe('ready_for_review');
  });

  it('POST /courses/admin/:courseId/moderate should moderate course', async () => {
    mockCoursesService.moderateCourse.mockResolvedValue({
      id: 'course-1',
      workflowStatus: 'published',
      isPublished: true,
    });

    const response = await request(app.getHttpServer())
      .post('/courses/admin/course-1/moderate')
      .set('Authorization', 'Bearer fake-token')
      .send({ action: 'approve', feedback: 'Aprobado por calidad.' })
      .expect(201);

    const payload = response.body as {
      workflowStatus: string;
      isPublished: boolean;
    };
    expect(payload.workflowStatus).toBe('published');
    expect(payload.isPublished).toBe(true);
  });
});
