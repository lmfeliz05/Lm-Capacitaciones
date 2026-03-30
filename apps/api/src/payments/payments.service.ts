import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RoleName } from '../auth/roles.enum';
import { AuthUser } from '../auth/types/auth-user.type';
import { DatabaseService, TxClient } from '../database/database.service';
import { ConfirmOrderDto } from './dto/confirm-order.dto';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { ListOrdersQueryDto, OrderStatus } from './dto/list-orders.query.dto';

type CourseRow = {
  id: string;
  instructor_id: string;
  title: string;
  slug: string;
  is_published: boolean;
  price_cents: number;
  currency: string;
};

type OrderRow = {
  id: string;
  course_id: string;
  student_id: string;
  amount_cents: number;
  currency: string;
  status: OrderStatus;
  provider: string;
  provider_reference: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

type PaymentRow = {
  id: string;
  order_id: string;
  provider: string;
  provider_payment_id: string | null;
  status: OrderStatus;
  amount_cents: number;
  currency: string;
  raw_payload: unknown;
  created_at: string;
  updated_at: string;
};

type EnrollmentRow = {
  id: string;
};

type CountRow = {
  count: string;
};

type MyOrderRow = OrderRow & {
  course_title: string;
  course_slug: string;
  payment_status: string | null;
  payment_provider_id: string | null;
};

@Injectable()
export class PaymentsService {
  constructor(private readonly databaseService: DatabaseService) {}

  async createCheckout(dto: CreateCheckoutDto, user: AuthUser) {
    const provider = (dto.provider ?? 'demo').trim().toLowerCase();
    const autoConfirm = dto.autoConfirm ?? true;
    if (provider !== 'demo') {
      throw new BadRequestException(
        'Only demo provider is currently enabled for checkout.',
      );
    }

    const course = await this.getCourseById(dto.courseId);
    if (!course.is_published) {
      throw new BadRequestException(
        'This course is not available for purchase yet.',
      );
    }
    if (course.instructor_id === user.sub) {
      throw new BadRequestException('Instructors cannot purchase own courses.');
    }
    if (course.price_cents <= 0) {
      throw new BadRequestException(
        'This course is free. Use enrollment endpoint directly.',
      );
    }

    const alreadyEnrolled = await this.isStudentEnrolled(course.id, user.sub);
    if (alreadyEnrolled) {
      return {
        alreadyPurchased: true,
        checkoutUrl: null,
        course: {
          id: course.id,
          title: course.title,
          slug: course.slug,
          amountCents: course.price_cents,
          currency: course.currency,
        },
      };
    }

    const existingPaidOrder = await this.findPaidOrder(course.id, user.sub);
    if (existingPaidOrder) {
      await this.ensureEnrollment(course.id, user.sub);
      return {
        alreadyPurchased: true,
        checkoutUrl: null,
        order: this.mapOrder(existingPaidOrder),
        course: {
          id: course.id,
          title: course.title,
          slug: course.slug,
          amountCents: course.price_cents,
          currency: course.currency,
        },
      };
    }

    const created = await this.databaseService.withTransaction(async (tx) => {
      const order = (
        await tx.query<OrderRow>(
          `INSERT INTO app.orders (
            course_id,
            student_id,
            amount_cents,
            currency,
            status,
            provider
          )
          VALUES ($1, $2, $3, $4, 'pending', $5)
          RETURNING
            id,
            course_id,
            student_id,
            amount_cents,
            currency,
            status,
            provider,
            provider_reference,
            paid_at,
            created_at,
            updated_at;`,
          [course.id, user.sub, course.price_cents, course.currency, provider],
        )
      ).rows[0];

      const payment = (
        await tx.query<PaymentRow>(
          `INSERT INTO app.payments (
            order_id,
            provider,
            status,
            amount_cents,
            currency,
            raw_payload
          )
          VALUES ($1, $2, 'pending', $3, $4, $5::jsonb)
          RETURNING
            id,
            order_id,
            provider,
            provider_payment_id,
            status,
            amount_cents,
            currency,
            raw_payload,
            created_at,
            updated_at;`,
          [
            order.id,
            provider,
            course.price_cents,
            course.currency,
            JSON.stringify({
              stage: 'checkout_created',
              courseId: course.id,
              studentId: user.sub,
            }),
          ],
        )
      ).rows[0];

      return { order, payment };
    });

    if (autoConfirm) {
      const confirmation = await this.confirmOrder(created.order.id, user, {
        providerPaymentId: `demo_${Date.now()}`,
      });
      return {
        alreadyPurchased: false,
        checkoutUrl: null,
        order: confirmation.order,
        payment: confirmation.payment,
        course: {
          id: course.id,
          title: course.title,
          slug: course.slug,
          amountCents: course.price_cents,
          currency: course.currency,
        },
      };
    }

    return {
      alreadyPurchased: false,
      checkoutUrl: `demo://checkout/${created.order.id}`,
      order: this.mapOrder(created.order),
      payment: this.mapPayment(created.payment),
      course: {
        id: course.id,
        title: course.title,
        slug: course.slug,
        amountCents: course.price_cents,
        currency: course.currency,
      },
    };
  }

  async confirmOrder(orderId: string, user: AuthUser, dto: ConfirmOrderDto) {
    const order = await this.getOrderById(orderId);
    if (order.student_id !== user.sub) {
      throw new ForbiddenException('You cannot confirm this order.');
    }
    if (order.status === OrderStatus.PAID) {
      const payment = await this.getPaymentByOrderId(order.id);
      await this.ensureEnrollment(order.course_id, order.student_id);
      return {
        order: this.mapOrder(order),
        payment: this.mapPayment(payment),
      };
    }
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        'Only pending orders can be confirmed as paid.',
      );
    }

    const providerPaymentId =
      dto.providerPaymentId?.trim() || `demo_${Date.now()}`;

    const confirmed = await this.databaseService.withTransaction(async (tx) => {
      const updatedOrder = (
        await tx.query<OrderRow>(
          `UPDATE app.orders
           SET status = 'paid',
               provider_reference = $2,
               paid_at = NOW(),
               updated_at = NOW()
           WHERE id = $1
           RETURNING
             id,
             course_id,
             student_id,
             amount_cents,
             currency,
             status,
             provider,
             provider_reference,
             paid_at,
             created_at,
             updated_at;`,
          [order.id, providerPaymentId],
        )
      ).rows[0];

      const updatedPayment = (
        await tx.query<PaymentRow>(
          `UPDATE app.payments
           SET status = 'paid',
               provider_payment_id = $2,
               raw_payload = $3::jsonb,
               updated_at = NOW()
           WHERE order_id = $1
           RETURNING
             id,
             order_id,
             provider,
             provider_payment_id,
             status,
             amount_cents,
             currency,
             raw_payload,
             created_at,
             updated_at;`,
          [
            order.id,
            providerPaymentId,
            JSON.stringify({
              stage: 'order_confirmed',
              orderId: order.id,
              providerPaymentId,
            }),
          ],
        )
      ).rows[0];

      await this.ensureEnrollmentTx(tx, order.course_id, order.student_id);

      return { order: updatedOrder, payment: updatedPayment };
    });

    return {
      order: this.mapOrder(confirmed.order),
      payment: this.mapPayment(confirmed.payment),
    };
  }

  async listMyOrders(user: AuthUser, query: ListOrdersQueryDto) {
    const values: unknown[] = [user.sub];
    const predicates: string[] = ['o.student_id = $1'];

    if (query.status) {
      values.push(query.status);
      predicates.push(`o.status = $${values.length}`);
    }

    const result = await this.databaseService.query<MyOrderRow>(
      `SELECT
        o.id,
        o.course_id,
        o.student_id,
        o.amount_cents,
        o.currency,
        o.status,
        o.provider,
        o.provider_reference,
        o.paid_at,
        o.created_at,
        o.updated_at,
        c.title AS course_title,
        c.slug AS course_slug,
        p.status AS payment_status,
        p.provider_payment_id AS payment_provider_id
      FROM app.orders o
      INNER JOIN app.courses c ON c.id = o.course_id
      LEFT JOIN app.payments p ON p.order_id = o.id
      WHERE ${predicates.join(' AND ')}
      ORDER BY o.created_at DESC;`,
      values,
    );

    return result.rows.map((row) => ({
      ...this.mapOrder(row),
      course: {
        id: row.course_id,
        title: row.course_title,
        slug: row.course_slug,
      },
      paymentStatus: row.payment_status,
      paymentProviderId: row.payment_provider_id,
    }));
  }

  private mapOrder(order: OrderRow) {
    return {
      id: order.id,
      courseId: order.course_id,
      studentId: order.student_id,
      amountCents: order.amount_cents,
      currency: order.currency,
      status: order.status,
      provider: order.provider,
      providerReference: order.provider_reference,
      paidAt: order.paid_at,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
    };
  }

  private mapPayment(payment: PaymentRow) {
    return {
      id: payment.id,
      orderId: payment.order_id,
      provider: payment.provider,
      providerPaymentId: payment.provider_payment_id,
      status: payment.status,
      amountCents: payment.amount_cents,
      currency: payment.currency,
      rawPayload: payment.raw_payload,
      createdAt: payment.created_at,
      updatedAt: payment.updated_at,
    };
  }

  private async getCourseById(courseId: string) {
    const result = await this.databaseService.query<CourseRow>(
      `SELECT
        id,
        instructor_id,
        title,
        slug,
        is_published,
        price_cents,
        currency
      FROM app.courses
      WHERE id = $1;`,
      [courseId],
    );

    const course = result.rows[0];
    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    return course;
  }

  private async getOrderById(orderId: string) {
    const result = await this.databaseService.query<OrderRow>(
      `SELECT
        id,
        course_id,
        student_id,
        amount_cents,
        currency,
        status,
        provider,
        provider_reference,
        paid_at,
        created_at,
        updated_at
      FROM app.orders
      WHERE id = $1;`,
      [orderId],
    );

    const order = result.rows[0];
    if (!order) {
      throw new NotFoundException('Order not found.');
    }

    return order;
  }

  private async getPaymentByOrderId(orderId: string) {
    const result = await this.databaseService.query<PaymentRow>(
      `SELECT
        id,
        order_id,
        provider,
        provider_payment_id,
        status,
        amount_cents,
        currency,
        raw_payload,
        created_at,
        updated_at
      FROM app.payments
      WHERE order_id = $1
      ORDER BY created_at DESC
      LIMIT 1;`,
      [orderId],
    );

    const payment = result.rows[0];
    if (!payment) {
      throw new NotFoundException('Payment not found for this order.');
    }

    return payment;
  }

  private async findPaidOrder(courseId: string, studentId: string) {
    const result = await this.databaseService.query<OrderRow>(
      `SELECT
        id,
        course_id,
        student_id,
        amount_cents,
        currency,
        status,
        provider,
        provider_reference,
        paid_at,
        created_at,
        updated_at
      FROM app.orders
      WHERE course_id = $1
        AND student_id = $2
        AND status = 'paid'
      ORDER BY updated_at DESC
      LIMIT 1;`,
      [courseId, studentId],
    );

    return result.rows[0] ?? null;
  }

  private hasRole(user: AuthUser, role: RoleName) {
    return user.roles.includes(role);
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

  private async ensureEnrollment(courseId: string, studentId: string) {
    await this.databaseService.withTransaction(async (tx) => {
      await this.ensureEnrollmentTx(tx, courseId, studentId);
    });
  }

  private async ensureEnrollmentTx(
    tx: TxClient,
    courseId: string,
    studentId: string,
  ) {
    await tx.query<EnrollmentRow>(
      `INSERT INTO app.enrollments (course_id, student_id)
       VALUES ($1, $2)
       ON CONFLICT (course_id, student_id) DO NOTHING
       RETURNING id;`,
      [courseId, studentId],
    );
  }
}
