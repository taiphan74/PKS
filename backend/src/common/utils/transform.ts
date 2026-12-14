export function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export function toIntNumber(value: unknown): unknown {
  if (value === undefined || value === null || value === '') {
    return value;
  }
  return typeof value === 'number' || typeof value === 'string' ? Number(value) : value;
}
