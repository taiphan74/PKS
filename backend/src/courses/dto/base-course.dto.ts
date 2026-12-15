import { CourseStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { toIntNumber, trimString } from '../../common/utils/transform';

export abstract class BaseCourseDto {
  @Transform(({ value }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  @Transform(({ value }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  category?: string;

  @Transform(({ value }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  instructorName?: string;

  @Transform(({ value }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  shortDescription?: string;

  @Transform(({ value }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  description?: string;

  @Transform(({ value }) => toIntNumber(value))
  @IsInt()
  @Max(2_147_483_647)
  @Min(0)
  tuitionFee?: number;

  @Transform(({ value }) => toIntNumber(value))
  @IsInt()
  @Max(2_147_483_647)
  @Min(1)
  capacity?: number;

  @ValidateIf((_obj, value) => value !== undefined)
  @IsEnum(CourseStatus)
  status?: CourseStatus;
}
