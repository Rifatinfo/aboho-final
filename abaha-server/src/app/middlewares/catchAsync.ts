import type { NextFunction, Request, RequestHandler, Response } from "express";

type AsyncHandler<P, ReqBody> = (
  req: Request<P, unknown, ReqBody>,
  res: Response,
  next: NextFunction,
) => Promise<void>;

/**
 * Wraps an async controller so a rejected promise is forwarded to the
 * centralized error handler. Generic over params and body so controllers keep
 * typed `req.params` / `req.body`.
 */
export const catchAsync =
  <P = Request["params"], ReqBody = unknown>(fn: AsyncHandler<P, ReqBody>): RequestHandler<P, unknown, ReqBody> =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch((err: unknown) => {
      next(err);
    });
  };
