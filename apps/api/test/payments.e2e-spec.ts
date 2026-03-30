import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { PaymentsService } from '../src/payments/payments.service';

describe('Payments Controller (e2e)', () => {
  let app: INestApplication<App>;

  const mockPaymentsService = {
    createCheckout: jest.fn(),
    confirmOrder: jest.fn(),
    listMyOrders: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PaymentsService)
      .useValue(mockPaymentsService)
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

  it('POST /payments/checkout should create checkout order', async () => {
    mockPaymentsService.createCheckout.mockResolvedValue({
      alreadyPurchased: false,
      order: { id: 'order-1', status: 'paid' },
    });

    const response = await request(app.getHttpServer())
      .post('/payments/checkout')
      .set('Authorization', 'Bearer fake-token')
      .send({ courseId: '5ee23de7-43f4-452f-bd74-0d6b9e0fbc1d' })
      .expect(201);

    const payload = response.body as {
      order: { id: string; status: string };
    };
    expect(payload.order.id).toBe('order-1');
    expect(payload.order.status).toBe('paid');
  });

  it('POST /payments/orders/:orderId/confirm should confirm payment', async () => {
    mockPaymentsService.confirmOrder.mockResolvedValue({
      order: { id: 'order-1', status: 'paid' },
      payment: { id: 'payment-1', status: 'paid' },
    });

    const response = await request(app.getHttpServer())
      .post('/payments/orders/order-1/confirm')
      .set('Authorization', 'Bearer fake-token')
      .send({ providerPaymentId: 'demo_123' })
      .expect(201);

    const payload = response.body as {
      order: { status: string };
      payment: { status: string };
    };
    expect(payload.order.status).toBe('paid');
    expect(payload.payment.status).toBe('paid');
  });

  it('GET /payments/me/orders should list purchase history', async () => {
    mockPaymentsService.listMyOrders.mockResolvedValue([
      {
        id: 'order-1',
        status: 'paid',
        course: { id: 'course-1', title: 'Curso pago', slug: 'curso-pago' },
      },
    ]);

    const response = await request(app.getHttpServer())
      .get('/payments/me/orders')
      .set('Authorization', 'Bearer fake-token')
      .expect(200);

    const payload = response.body as Array<{
      id: string;
      status: string;
    }>;
    expect(payload[0].id).toBe('order-1');
    expect(payload[0].status).toBe('paid');
  });
});
