const vndFormatter = new Intl.NumberFormat('vi-VN');

export function formatTuitionFee(amount: number): string {
  if (amount <= 0) {
    return 'Miễn phí';
  }
  return `${vndFormatter.format(amount)} ₫`;
}

export function sanitizeReturnTo(raw: string | null | undefined, fallback = '/'): string {
  if (!raw) {
    return fallback;
  }
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  if (trimmed.startsWith('/login') || trimmed.startsWith('/register')) {
    return fallback;
  }
  return trimmed;
}
