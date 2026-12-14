import { CourseStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { ListCoursesQueryDto } from './list-courses-query.dto';

export class AdminListCoursesQueryDto extends ListCoursesQueryDto {
  @IsOptional()
  @IsEnum(CourseStatus)
  status?: CourseStatus;
}
