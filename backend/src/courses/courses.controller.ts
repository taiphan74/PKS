import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard';
import { ParseUuidParamPipe } from '../common/pipes/parse-uuid-param.pipe';
import { CoursesService } from './courses.service';
import { ListCoursesQueryDto } from './dto/list-courses-query.dto';

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  async listPublished(@Query() query: ListCoursesQueryDto) {
    return this.coursesService.listPublished(query);
  }

  @Get('categories')
  async listCategories() {
    const data = await this.coursesService.listPublishedCategories();
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  async getPublishedDetail(
    @Param('id', new ParseUuidParamPipe('id')) id: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    const data = await this.coursesService.getPublishedDetail(id, user);
    return {
      success: true,
      data,
    };
  }
}
