import { BaseCourseDto } from './base-course.dto';

export class CreateCourseDto extends BaseCourseDto {
  declare title: string;
  declare category: string;
  declare instructorName: string;
  declare shortDescription: string;
  declare description: string;
  declare tuitionFee: number;
  declare capacity: number;
}
