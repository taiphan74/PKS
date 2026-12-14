import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { DomainException, ErrorDetails } from '../exceptions/domain.exception';

interface ErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details: ErrorDetails;
  };
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'Internal server error';
    let details: ErrorDetails = null;

    if (exception instanceof DomainException) {
      status = exception.getStatus();
      code = exception.code;
      message = exception.message;
      details = exception.details;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const resBody = exception.getResponse();

      if (typeof resBody === 'object' && resBody !== null) {
        const record = resBody as Record<string, unknown>;
        if (typeof record.code === 'string') {
          code = record.code;
        } else {
          code = this.mapStatusToCode(status);
        }

        if (typeof record.message === 'string') {
          message = record.message;
        } else if (Array.isArray(record.message)) {
          message = 'Validation failed';
          details = record.message.map((item) => ({
            field: 'general',
            messages: [String(item)],
          }));
        } else {
          message = exception.message;
        }

        if (record.details !== undefined) {
          details = record.details as ErrorDetails;
        }
      } else if (typeof resBody === 'string') {
        code = this.mapStatusToCode(status);
        message = resBody;
      }
    } else {
      const errMessage = exception instanceof Error ? exception.message : 'Unknown error';
      this.logger.error(
        `Unhandled error on ${request.method} ${request.url}: ${errMessage}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const payload: ErrorEnvelope = {
      success: false,
      error: {
        code,
        message,
        details,
      },
    };

    response.status(status).json(payload);
  }

  private mapStatusToCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'VALIDATION_ERROR';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      default:
        return status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'BAD_REQUEST';
    }
  }
}
