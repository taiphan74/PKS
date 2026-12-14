import { formatVietnamDate } from './date';

describe('formatVietnamDate', () => {
  it('converts UTC late-evening instants (00:00-06:59 Vietnam time) to the next calendar day in Asia/Ho_Chi_Minh', () => {
    // 2026-12-14T16:59:59.999Z is 2026-12-14 23:59:59.999 +07:00
    expect(formatVietnamDate(new Date('2026-12-14T16:59:59.999Z'))).toBe('2026-12-14');

    // 2026-12-14T17:00:00.000Z is 2026-12-15 00:00:00.000 +07:00
    expect(formatVietnamDate(new Date('2026-12-14T17:00:00.000Z'))).toBe('2026-12-15');

    // 2026-12-14T23:30:00.000Z is 2026-12-15 06:30:00.000 +07:00
    expect(formatVietnamDate(new Date('2026-12-14T23:30:00.000Z'))).toBe('2026-12-15');
  });
});
