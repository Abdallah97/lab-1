import { ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { ParsePositiveIntPipe } from './parse-positive-int.pipe.js';

describe('ParsePositiveIntPipe', () => {
  const pipe = new ParsePositiveIntPipe();
  const metadata: ArgumentMetadata = { type: 'param', data: 'id' };

  it('parses valid positive integer strings', () => {
    expect(pipe.transform('1', metadata)).toBe(1);
    expect(pipe.transform('42', metadata)).toBe(42);
  });

  it.each(['0', '-1', '1.5', 'abc', '', '12abc'])(
    'rejects invalid value "%s" with BadRequestException',
    (invalid) => {
      expect(() => pipe.transform(invalid, metadata)).toThrow(
        BadRequestException,
      );
    },
  );
});
