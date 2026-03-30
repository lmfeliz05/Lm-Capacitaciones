import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RoleName } from '../auth/roles.enum';
import { SalesReportQueryDto } from './dto/sales-report.query.dto';
import { StudentProgressReportQueryDto } from './dto/student-progress-report.query.dto';
import { ReportsService } from './reports.service';

@Controller('reports/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales-by-course')
  getSalesByCourseReport(@Query() query: SalesReportQueryDto) {
    return this.reportsService.getSalesByCourseReport(query);
  }

  @Get('student-progress')
  getStudentProgressReport(@Query() query: StudentProgressReportQueryDto) {
    return this.reportsService.getStudentProgressReport(query);
  }
}
