import { HttpStatus, type HttpStatusCode } from "../constants/http-status.js";
import type { ErrorDetail } from "../types/api.types.js";

/** Operational error with an HTTP status. Anything else is treated as a 500. */
export class AppError extends Error {
  constructor(
    public readonly statusCode: HttpStatusCode,
    message: string,
    public readonly errors?: ErrorDetail[],
  ) {
    super(message);
    this.name = "AppError";
  }

  static badRequest(message: string, errors?: ErrorDetail[]) {
    return new AppError(HttpStatus.BAD_REQUEST, message, errors);
  }
  static unauthorized(message = "Authentication required") {
    return new AppError(HttpStatus.UNAUTHORIZED, message);
  }
  static forbidden(message = "You do not have permission to perform this action") {
    return new AppError(HttpStatus.FORBIDDEN, message);
  }
  static notFound(message = "Resource not found") {
    return new AppError(HttpStatus.NOT_FOUND, message);
  }
  static conflict(message: string) {
    return new AppError(HttpStatus.CONFLICT, message);
  }
}
