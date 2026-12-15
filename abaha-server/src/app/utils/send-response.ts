import type { Response } from "express";
import { HttpStatus, type HttpStatusCode } from "../constants/http-status.js";
import type { ApiSuccessResponse, PaginationMeta } from "../types/api.types.js";

interface SendResponseOptions<T> {
  statusCode?: HttpStatusCode;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

/** Every successful response has the same envelope: { success, message, data, meta? }. */
export function sendResponse<T>(
  res: Response,
  { statusCode = HttpStatus.OK, message, data, meta }: SendResponseOptions<T>,
) {
  const body: ApiSuccessResponse<T> = { success: true, message, data, ...(meta && { meta }) };
  return res.status(statusCode).json(body);
}
