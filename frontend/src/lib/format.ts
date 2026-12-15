const vndFormatter = new Intl.NumberFormat('vi-VN');

export function formatTuitionFee(amount: number): string {
  if (amount <= 0) {
    return 'Miễn phí';
  }
  return `${vndFormatter.format(amount)} ₫`;
}
