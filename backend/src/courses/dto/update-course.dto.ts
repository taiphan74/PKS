import { CourseStatus } from '@prisma/client';
import { ValidateIf } from 'class-validator';
import { BaseCourseDto } from './base-course.dto';

export class UpdateCourseDto extends BaseCourseDto {
  @ValidateIf((_obj, value) => value !== undefined)
  declare title?: string;

  @ValidateIf((_obj, value) => value !== undefined)
  declare category?: string;

  @ValidateIf((_obj, value) => value !== undefined)
  declare instructorName?: string;

  @ValidateIf((_obj, value) => value !== undefined)
  declare shortDescription?: string;

  @ValidateIf((_obj, value) => value !== undefined)
  declare description?: string;

  @ValidateIf((_obj, value) => value !== undefined)
  declare tuitionFee?: number;

  @ValidateIf((_obj, value) => value !== undefined)
  declare capacity?: number;

  @ValidateIf((_obj, value) => value !== undefined)
  declare status?: CourseStatus;
}
