import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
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
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { CreateSectionDto } from './dto/create-section.dto';
import { ListCoursesQueryDto } from './dto/list-courses.query.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { UpdateSectionDto } from './dto/update-section.dto';

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get('public')
  listPublicCourses() {
    return this.coursesService.listPublicCourses();
  }

  @Get('public/:slug')
  getPublicCourseBySlug(@Param('slug') slug: string) {
    return this.coursesService.getPublicCourseBySlug(slug);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Get('manage')
  listManageCourses(
    @CurrentUser() user: AuthUser,
    @Query() query: ListCoursesQueryDto,
  ) {
    return this.coursesService.listManageCourses(
      user,
      query.includeUnpublished ?? true,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Get('manage/:courseId')
  getManageCourseById(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.getManageCourseById(courseId, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Post()
  createCourse(@Body() dto: CreateCourseDto, @CurrentUser() user: AuthUser) {
    return this.coursesService.createCourse(dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Patch(':courseId')
  updateCourse(
    @Param('courseId') courseId: string,
    @Body() dto: UpdateCourseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.updateCourse(courseId, dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Delete(':courseId')
  deleteCourse(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.deleteCourse(courseId, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Post(':courseId/sections')
  createSection(
    @Param('courseId') courseId: string,
    @Body() dto: CreateSectionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.createSection(courseId, dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Patch(':courseId/sections/:sectionId')
  updateSection(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Body() dto: UpdateSectionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.updateSection(courseId, sectionId, dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Delete(':courseId/sections/:sectionId')
  deleteSection(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.deleteSection(courseId, sectionId, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Post(':courseId/sections/:sectionId/lessons')
  createLesson(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Body() dto: CreateLessonDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.createLesson(courseId, sectionId, dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Patch(':courseId/sections/:sectionId/lessons/:lessonId')
  updateLesson(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @Body() dto: UpdateLessonDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.updateLesson(
      courseId,
      sectionId,
      lessonId,
      dto,
      user,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Delete(':courseId/sections/:sectionId/lessons/:lessonId')
  deleteLesson(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.deleteLesson(
      courseId,
      sectionId,
      lessonId,
      user,
    );
  }
}
