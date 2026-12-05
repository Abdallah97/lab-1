import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

/**
 * Validates and transforms route/query string parameters into strictly positive safe integers.
 */
@Injectable()
export class ParsePositiveIntPipe implements PipeTransform<string, number> {
  transform(value: string, metadata: ArgumentMetadata): number {
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(
        `Validation failed: "${metadata.data ?? 'id'}" must be a positive integer`,
      );
    }

    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      throw new BadRequestException(
        `Validation failed: "${metadata.data ?? 'id'}" must be greater than 0`,
      );
    }

    return parsed;
  }
}
