import { Transform } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { toIntNumber } from '../utils/transform';

function toOptionalInt(value: unknown): unknown {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  return toIntNumber(value);
}

export class PaginationQueryDto {
  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 10;
}

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export function resolvePagination(query: PaginationQueryDto): PaginationParams {
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  meta: PaginationMeta;
}

export function buildPaginatedResponse<T>(
  data: T[],
  totalItems: number,
  page: number,
  limit: number,
): PaginatedResponse<T> {
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
  return {
    success: true,
    data,
    meta: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}
