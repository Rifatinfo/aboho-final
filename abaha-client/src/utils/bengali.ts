const digits = '০১২৩৪৫৬৭৮৯';

export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => digits[Number(d)]);
}

export function formatCount(n: number): string {
  return toBengaliDigits(n.toLocaleString('en-IN'));
}
