import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RoleName } from '../auth/roles.enum';
import type { AuthUser } from '../auth/types/auth-user.type';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { CreateLessonResourceDto } from './dto/create-lesson-resource.dto';
import { CreateLessonVideoDto } from './dto/create-lesson-video.dto';
import { CreateSectionDto } from './dto/create-section.dto';
import { ListCoursesQueryDto } from './dto/list-courses.query.dto';
import { ListModerationCoursesQueryDto } from './dto/list-moderation-courses.query.dto';
import { ModerateCourseDto } from './dto/moderate-course.dto';
import { ReorderLessonsDto } from './dto/reorder-lessons.dto';
import { ReorderSectionsDto } from './dto/reorder-sections.dto';
import { UpsertLessonProgressDto } from './dto/upsert-lesson-progress.dto';
import { UploadLessonResourceFileDto } from './dto/upload-lesson-resource-file.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { UpdateLessonResourceDto } from './dto/update-lesson-resource.dto';
import { UpdateLessonVideoDto } from './dto/update-lesson-video.dto';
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
  @Roles(RoleName.ADMIN)
  @Get('admin/moderation')
  listModerationCourses(@Query() query: ListModerationCoursesQueryDto) {
    return this.coursesService.listModerationCourses(query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR, RoleName.ALUMNO)
  @Get('me/enrollments')
  listMyEnrollments(@CurrentUser() user: AuthUser) {
    return this.coursesService.listMyEnrollments(user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR, RoleName.ALUMNO)
  @Get('me/enrollments/:courseId/progress')
  getMyCourseProgress(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.getMyCourseProgress(courseId, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR, RoleName.ALUMNO)
  @Get('me/enrollments/:courseId/certificate')
  async downloadMyCourseCertificate(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    const certificate = await this.coursesService.getMyCourseCertificate(
      courseId,
      user,
    );

    return new StreamableFile(certificate.buffer, {
      type: certificate.contentType,
      disposition: `attachment; filename="${certificate.fileName}"`,
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR, RoleName.ALUMNO)
  @Get(':courseId/access')
  getCourseAccessById(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.getCourseAccessById(courseId, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR, RoleName.ALUMNO)
  @Post(':courseId/enroll')
  enrollInCourse(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.enrollInCourse(courseId, user);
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
  @Post(':courseId/draft')
  saveDraft(
    @Param('courseId') courseId: string,
    @Body() dto: UpdateCourseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.saveDraft(courseId, dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Post(':courseId/submit-review')
  submitCourseForReview(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.submitCourseForReview(courseId, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN)
  @Post('admin/:courseId/moderate')
  moderateCourse(
    @Param('courseId') courseId: string,
    @Body() dto: ModerateCourseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.moderateCourse(courseId, dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Post(':courseId/publish')
  publishCourse(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.publishCourse(courseId, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Post(':courseId/unpublish')
  unpublishCourse(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.unpublishCourse(courseId, user);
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
  @Patch(':courseId/sections/reorder')
  reorderSections(
    @Param('courseId') courseId: string,
    @Body() dto: ReorderSectionsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.reorderSections(courseId, dto, user);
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
  @Patch(':courseId/sections/:sectionId/lessons/reorder')
  reorderLessons(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Body() dto: ReorderLessonsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.reorderLessons(courseId, sectionId, dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR, RoleName.ALUMNO)
  @Post(':courseId/sections/:sectionId/lessons/:lessonId/progress')
  updateLessonProgress(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @Body() dto: UpsertLessonProgressDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.upsertLessonProgress(
      courseId,
      sectionId,
      lessonId,
      dto,
      user,
    );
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
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 1024 * 1024 * 600,
      },
    }),
  )
  @Post(':courseId/sections/:sectionId/lessons/:lessonId/video/upload')
  uploadLessonVideo(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.uploadLessonVideoFile(
      courseId,
      sectionId,
      lessonId,
      file,
      user,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Post(':courseId/sections/:sectionId/lessons/:lessonId/video')
  setLessonVideo(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @Body() dto: CreateLessonVideoDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.setLessonVideo(
      courseId,
      sectionId,
      lessonId,
      dto,
      user,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Patch(':courseId/sections/:sectionId/lessons/:lessonId/video')
  updateLessonVideo(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @Body() dto: UpdateLessonVideoDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.updateLessonVideo(
      courseId,
      sectionId,
      lessonId,
      dto,
      user,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Delete(':courseId/sections/:sectionId/lessons/:lessonId/video')
  deleteLessonVideo(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.deleteLessonVideo(
      courseId,
      sectionId,
      lessonId,
      user,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 1024 * 1024 * 100,
      },
    }),
  )
  @Post(':courseId/sections/:sectionId/lessons/:lessonId/resources/upload')
  uploadLessonResource(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @Body() dto: UploadLessonResourceFileDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.uploadLessonResourceFile(
      courseId,
      sectionId,
      lessonId,
      dto.title,
      file,
      user,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Post(':courseId/sections/:sectionId/lessons/:lessonId/resources')
  createLessonResource(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @Body() dto: CreateLessonResourceDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.createLessonResource(
      courseId,
      sectionId,
      lessonId,
      dto,
      user,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR, RoleName.ALUMNO)
  @Get(
    ':courseId/sections/:sectionId/lessons/:lessonId/resources/:resourceId/download',
  )
  async downloadLessonResource(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @Param('resourceId') resourceId: string,
    @CurrentUser() user: AuthUser,
  ) {
    const download = await this.coursesService.getLessonResourceDownload(
      courseId,
      sectionId,
      lessonId,
      resourceId,
      user,
    );

    return new StreamableFile(download.stream, {
      type: download.contentType,
      disposition: `attachment; filename="${download.fileName}"`,
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Patch(
    ':courseId/sections/:sectionId/lessons/:lessonId/resources/:resourceId',
  )
  updateLessonResource(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @Param('resourceId') resourceId: string,
    @Body() dto: UpdateLessonResourceDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.updateLessonResource(
      courseId,
      sectionId,
      lessonId,
      resourceId,
      dto,
      user,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.ADMIN, RoleName.INSTRUCTOR)
  @Delete(
    ':courseId/sections/:sectionId/lessons/:lessonId/resources/:resourceId',
  )
  deleteLessonResource(
    @Param('courseId') courseId: string,
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @Param('resourceId') resourceId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.deleteLessonResource(
      courseId,
      sectionId,
      lessonId,
      resourceId,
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
