import { Prisma } from "../../generated/prisma/client.js";

/**
 * Converts an optional/nullable value for a nullable JSON column:
 * undefined → leave unchanged, null → SQL NULL, anything else → stored as JSON.
 */
export function nullableJson(value: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull | undefined {
  if (value === undefined) return undefined;
  if (value === null) return Prisma.DbNull;
  return value as Prisma.InputJsonValue;
}

export const asJson = (value: unknown) => value as Prisma.InputJsonValue;

/** Reads a JSON column as a plain object (anything else → {}). */
export function jsonObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function jsonArray<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}
