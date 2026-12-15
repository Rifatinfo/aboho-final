import type { NextFunction, Request, Response } from "express";
import { isProduction } from "../config/env.js";
import { HttpStatus } from "../constants/http-status.js";
import { AppError } from "../errors/app-error.js";
import { normalizeError } from "../errors/normalize-error.js";
import type { ApiErrorResponse } from "../types/api.types.js";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

/** Centralized error handler: every error leaves the API in the same shape. */
// Express identifies error handlers by their four parameters.
export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction) {
  const appError = normalizeError(error);
  const statusCode = appError?.statusCode ?? HttpStatus.INTERNAL_SERVER_ERROR;

  if (statusCode >= 500) {
    req.log.error({ err: error }, "Unhandled error");
  } else {
    req.log.debug({ err: error, statusCode }, "Request failed");
  }

  const body: ApiErrorResponse = {
    success: false,
    message: appError?.message ?? "Internal server error",
    ...(appError?.errors && { errors: appError.errors }),
    ...(!isProduction && !appError && error instanceof Error && { stack: error.stack }),
  };

  res.status(statusCode).json(body);
}
