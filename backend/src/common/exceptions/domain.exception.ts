import { HttpException, HttpStatus } from '@nestjs/common';

export type ErrorDetails = Record<string, unknown> | Array<Record<string, unknown>> | null;

export class DomainException extends HttpException {
  constructor(
    public readonly code: string,
    message: string,
    status: HttpStatus,
    public readonly details: ErrorDetails = null,
  ) {
    super({ code, message, details }, status);
  }
}
