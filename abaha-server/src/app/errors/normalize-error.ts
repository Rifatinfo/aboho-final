import { MulterError } from "multer";
import { ZodError } from "zod";
import { Prisma } from "../../generated/prisma/client.js";
import { HttpStatus, type HttpStatusCode } from "../constants/http-status.js";
import { MAX_AUDIO_SIZE_BYTES, MAX_IMAGE_SIZE_BYTES, MAX_IMAGES_PER_REQUEST } from "../constants/upload.constants.js";
import { AppError } from "./app-error.js";

const MULTER_ERRORS: Partial<Record<MulterError["code"], { status: HttpStatusCode; message: string }>> = {
  LIMIT_FILE_SIZE: {
    status: HttpStatus.PAYLOAD_TOO_LARGE,
    message: `Each image must be ${Math.round(MAX_IMAGE_SIZE_BYTES / 1024 / 1024)} MB or smaller`,
  },
  LIMIT_FILE_COUNT: {
    status: HttpStatus.BAD_REQUEST,
    message: `You can upload at most ${MAX_IMAGES_PER_REQUEST} images per request`,
  },
  LIMIT_UNEXPECTED_FILE: { status: HttpStatus.BAD_REQUEST, message: "Unexpected file field" },
};

function isBodyParserError(error: unknown): error is { type: string; status: number } {
  return typeof error === "object" && error !== null && "type" in error && "status" in error;
}

/**
 * Converts any thrown value into an AppError so the error handler can respond
 * uniformly. Returns null for unknown (programmer) errors, which become a 500.
 */
export function normalizeError(error: unknown): AppError | null {
  if (error instanceof AppError) return error;

  if (error instanceof ZodError) {
    return AppError.badRequest(
      "Validation failed",
      error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return AppError.conflict("A record with this value already exists");
      case "P2025":
        return AppError.notFound();
      case "P2003":
        return AppError.badRequest("Related record does not exist");
      default:
        return null;
    }
  }

  if (error instanceof MulterError) {
    if (error.code === "LIMIT_FILE_SIZE" && error.field === "audio") {
      return new AppError(HttpStatus.PAYLOAD_TOO_LARGE, `Audio files must be ${Math.round(MAX_AUDIO_SIZE_BYTES / 1024 / 1024)} MB or smaller`);
    }
    const mapped = MULTER_ERRORS[error.code];
    return mapped ? new AppError(mapped.status, mapped.message) : AppError.badRequest(error.message);
  }

  // express.json(): malformed JSON or oversized body.
  if (isBodyParserError(error)) {
    if (error.type === "entity.parse.failed") return AppError.badRequest("Malformed JSON body");
    if (error.type === "entity.too.large") {
      return new AppError(HttpStatus.PAYLOAD_TOO_LARGE, "Request body is too large");
    }
  }

  return null;
}
