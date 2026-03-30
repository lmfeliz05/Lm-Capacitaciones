import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RoleName } from '../auth/roles.enum';
import type { AuthUser } from '../auth/types/auth-user.type';
import { ConfirmOrderDto } from './dto/confirm-order.dto';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { ListOrdersQueryDto } from './dto/list-orders.query.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.INSTRUCTOR, RoleName.ALUMNO)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('checkout')
  createCheckout(
    @Body() dto: CreateCheckoutDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.paymentsService.createCheckout(dto, user);
  }

  @Post('orders/:orderId/confirm')
  confirmOrder(
    @Param('orderId') orderId: string,
    @Body() dto: ConfirmOrderDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.paymentsService.confirmOrder(orderId, user, dto);
  }

  @Get('me/orders')
  listMyOrders(
    @CurrentUser() user: AuthUser,
    @Query() query: ListOrdersQueryDto,
  ) {
    return this.paymentsService.listMyOrders(user, query);
  }
}
