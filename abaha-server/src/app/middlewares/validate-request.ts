import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

interface RequestSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/** Route params type for handlers on routes without path parameters. */
export type NoParams = Record<string, never>;

/**
 * Bangla letters such as য় can be typed as one character or two that look the
 * same. Storing and searching one standard form (NFC) makes them match.
 * Passwords are left exactly as typed.
 */
function normalizeText(value: unknown, key = ""): unknown {
  if (typeof value === "string") return /password/i.test(key) ? value : value.normalize("NFC");
  if (Array.isArray(value)) return value.map((item) => normalizeText(item, key));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalizeText(v, k)]));
  }
  return value;
}

/**
 * Validates and replaces req.body / req.query / req.params with the parsed
 * (coerced, defaulted, stripped) values. A ZodError is turned into a 400 by the
 * error handler.
 */
export const validateRequest =
  (schemas: RequestSchemas) => async (req: Request, _res: Response, next: NextFunction) => {
    if (schemas.params) req.params = (await schemas.params.parseAsync(req.params)) as Request["params"];
    if (schemas.body) req.body = await schemas.body.parseAsync(normalizeText(req.body ?? {}));
    if (schemas.query) {
      // Express 5 exposes req.query as a getter, so it is redefined instead of assigned.
      const query: unknown = await schemas.query.parseAsync(normalizeText(req.query));
      Object.defineProperty(req, "query", { value: query, writable: true, enumerable: true, configurable: true });
    }
    next();
  };

/**
 * Typed access to req.query after `validateRequest({ query: schema })` ran.
 * Express types req.query as raw strings (ParsedQs), so parsed values such as
 * numbers and booleans need this single, contained cast.
 */
export const validatedQuery = <T>(req: Request): T => req.query as unknown as T;
