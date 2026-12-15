import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ParseUuidParamPipe } from '../common/pipes/parse-uuid-param.pipe';
import { CoursesService } from './courses.service';
import { AdminListCoursesQueryDto } from './dto/admin-list-courses-query.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

@Controller('admin/courses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminCoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  async listAll(@Query() query: AdminListCoursesQueryDto) {
    return this.coursesService.adminList(query);
  }

  @Get('categories')
  async listCategories() {
    const data = await this.coursesService.listAllCategories();
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  async getDetail(@Param('id', new ParseUuidParamPipe('id')) id: string) {
    const data = await this.coursesService.adminGetDetail(id);
    return {
      success: true,
      data,
    };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateCourseDto) {
    const data = await this.coursesService.adminCreate(dto);
    return {
      success: true,
      data,
    };
  }

  @Patch(':id')
  async update(
    @Param('id', new ParseUuidParamPipe('id')) id: string,
    @Body() dto: UpdateCourseDto,
  ) {
    const data = await this.coursesService.adminUpdate(id, dto);
    return {
      success: true,
      data,
    };
  }

  @Delete(':id')
  async remove(@Param('id', new ParseUuidParamPipe('id')) id: string) {
    const data = await this.coursesService.adminDelete(id);
    return {
      success: true,
      data,
    };
  }
}
