/** A query param as one string: `?tab=a&tab=b` → "a", missing → undefined. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
