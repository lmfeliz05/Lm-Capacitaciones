import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { UsersService } from '../src/users/users.service';

describe('Users Admin Controller (e2e)', () => {
  let app: INestApplication<App>;

  const mockUsersService = {
    listAdminUsers: jest.fn(),
    updateUserStatus: jest.fn(),
    updateUserRoles: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(UsersService)
      .useValue(mockUsersService)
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

  it('GET /users/admin should return users list', async () => {
    mockUsersService.listAdminUsers.mockResolvedValue([
      {
        id: 'user-1',
        fullName: 'Luis Martinez',
        email: 'luis@example.com',
        isActive: true,
        roles: ['admin'],
      },
    ]);

    const response = await request(app.getHttpServer())
      .get('/users/admin')
      .set('Authorization', 'Bearer fake-token')
      .expect(200);

    const payload = response.body as Array<{
      id: string;
      email: string;
    }>;

    expect(payload[0].id).toBe('user-1');
    expect(payload[0].email).toBe('luis@example.com');
  });

  it('PATCH /users/admin/:userId/status should update active status', async () => {
    mockUsersService.updateUserStatus.mockResolvedValue({
      id: 'user-1',
      isActive: false,
    });

    const response = await request(app.getHttpServer())
      .patch('/users/admin/user-1/status')
      .set('Authorization', 'Bearer fake-token')
      .send({ isActive: false })
      .expect(200);

    const payload = response.body as {
      id: string;
      isActive: boolean;
    };
    expect(payload.id).toBe('user-1');
    expect(payload.isActive).toBe(false);
  });

  it('PATCH /users/admin/:userId/roles should update user roles', async () => {
    mockUsersService.updateUserRoles.mockResolvedValue({
      id: 'user-2',
      roles: ['instructor', 'alumno'],
    });

    const response = await request(app.getHttpServer())
      .patch('/users/admin/user-2/roles')
      .set('Authorization', 'Bearer fake-token')
      .send({ roles: ['instructor', 'alumno'] })
      .expect(200);

    const payload = response.body as {
      id: string;
      roles: string[];
    };
    expect(payload.id).toBe('user-2');
    expect(payload.roles).toEqual(['instructor', 'alumno']);
  });
});
