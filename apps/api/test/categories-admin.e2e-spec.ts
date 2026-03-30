import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { CategoriesService } from '../src/categories/categories.service';

describe('Categories Controller (e2e)', () => {
  let app: INestApplication<App>;

  const mockCategoriesService = {
    listPublicCategories: jest.fn(),
    listAdminCategories: jest.fn(),
    createCategory: jest.fn(),
    updateCategory: jest.fn(),
    updateCategoryStatus: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CategoriesService)
      .useValue(mockCategoriesService)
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

  it('GET /categories/public should return active categories', async () => {
    mockCategoriesService.listPublicCategories.mockResolvedValue([
      { id: 'cat-1', name: 'Data y BI', slug: 'data-bi', isActive: true },
    ]);

    const response = await request(app.getHttpServer())
      .get('/categories/public')
      .expect(200);

    const payload = response.body as Array<{ slug: string }>;
    expect(payload[0].slug).toBe('data-bi');
  });

  it('GET /categories/admin should return admin categories', async () => {
    mockCategoriesService.listAdminCategories.mockResolvedValue([
      { id: 'cat-1', name: 'Data y BI', slug: 'data-bi', isActive: true },
    ]);

    const response = await request(app.getHttpServer())
      .get('/categories/admin')
      .set('Authorization', 'Bearer fake-token')
      .expect(200);

    const payload = response.body as Array<{ id: string }>;
    expect(payload[0].id).toBe('cat-1');
  });

  it('POST /categories/admin should create category', async () => {
    mockCategoriesService.createCategory.mockResolvedValue({
      id: 'cat-2',
      name: 'Negocios',
      slug: 'negocios',
      isActive: true,
    });

    const response = await request(app.getHttpServer())
      .post('/categories/admin')
      .set('Authorization', 'Bearer fake-token')
      .send({ name: 'Negocios', slug: 'negocios' })
      .expect(201);

    const payload = response.body as { slug: string };
    expect(payload.slug).toBe('negocios');
  });

  it('PATCH /categories/admin/:categoryId should update category', async () => {
    mockCategoriesService.updateCategory.mockResolvedValue({
      id: 'cat-1',
      name: 'Data',
      slug: 'data',
      isActive: true,
    });

    const response = await request(app.getHttpServer())
      .patch('/categories/admin/cat-1')
      .set('Authorization', 'Bearer fake-token')
      .send({ name: 'Data', slug: 'data' })
      .expect(200);

    const payload = response.body as { name: string };
    expect(payload.name).toBe('Data');
  });

  it('PATCH /categories/admin/:categoryId/status should update active flag', async () => {
    mockCategoriesService.updateCategoryStatus.mockResolvedValue({
      id: 'cat-1',
      isActive: false,
    });

    const response = await request(app.getHttpServer())
      .patch('/categories/admin/cat-1/status')
      .set('Authorization', 'Bearer fake-token')
      .send({ isActive: false })
      .expect(200);

    const payload = response.body as { isActive: boolean };
    expect(payload.isActive).toBe(false);
  });
});
