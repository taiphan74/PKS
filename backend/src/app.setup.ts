import { HttpStatus, INestApplication, ValidationError, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DomainException } from './common/exceptions/domain.exception';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

function formatValidationErrors(errors: ValidationError[]): Array<{ field: string; messages: string[] }> {
  const result: Array<{ field: string; messages: string[] }> = [];

  for (const error of errors) {
    if (error.constraints) {
      result.push({
        field: error.property,
        messages: Object.values(error.constraints),
      });
    }
    if (error.children && error.children.length > 0) {
      for (const child of formatValidationErrors(error.children)) {
        result.push({
          field: `${error.property}.${child.field}`,
          messages: child.messages,
        });
      }
    }
  }

  return result;
}

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');

  const configService = app.get(ConfigService, { strict: false });
  const rawCorsOrigin =
    configService?.get<string>('CORS_ORIGIN') ?? process.env.CORS_ORIGIN ?? 'http://localhost:5173';
  const configuredOrigins = rawCorsOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.enableCors({
    origin: [...configuredOrigins, /^https:\/\/pks-frontend(-[a-z0-9-]+)?\.vercel\.app$/],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors: ValidationError[]) => {
        const details = formatValidationErrors(errors);
        return new DomainException(
          'VALIDATION_ERROR',
          'Validation failed',
          HttpStatus.BAD_REQUEST,
          details,
        );
      },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
}
