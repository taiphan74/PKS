import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ParseUuidParamPipe } from '../common/pipes/parse-uuid-param.pipe';
import { EnrollmentsService } from './enrollments.service';

@Controller('admin/courses/:id/enrollments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminCourseEnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Get()
  async listCourseEnrollments(
    @Param('id', new ParseUuidParamPipe('id')) id: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.enrollmentsService.listCourseEnrollmentsForAdmin(id, query);
  }
}
