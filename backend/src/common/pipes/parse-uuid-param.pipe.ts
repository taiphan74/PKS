import { HttpStatus, Injectable, PipeTransform } from '@nestjs/common';
import { validate as isUuid } from 'uuid';
import { DomainException } from '../exceptions/domain.exception';

@Injectable()
export class ParseUuidParamPipe implements PipeTransform<string, string> {
  constructor(private readonly paramName = 'id') {}

  transform(value: string): string {
    if (!isUuid(value)) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Validation failed',
        HttpStatus.BAD_REQUEST,
        [
          {
            field: this.paramName,
            messages: [`${this.paramName} must be a valid UUID`],
          },
        ],
      );
    }
    return value;
  }
}
