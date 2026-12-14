import { CourseStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

function toOptionalRequiredInt(value: unknown): unknown {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return value;
  }
  return typeof value === 'number' || typeof value === 'string' ? Number(value) : value;
}

export class UpdateCourseDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  instructorName?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  shortDescription?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  description?: string;

  @IsOptional()
  @Transform(({ value }) => toOptionalRequiredInt(value))
  @IsInt()
  @Min(0)
  tuitionFee?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalRequiredInt(value))
  @IsInt()
  @Min(1)
  capacity?: number;

  @IsOptional()
  @IsEnum(CourseStatus)
  status?: CourseStatus;
}
