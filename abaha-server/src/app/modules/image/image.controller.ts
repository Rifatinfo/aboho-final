import type { Request, Response } from "express";
import { HttpStatus } from "../../constants/http-status.js";
import { requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validatedQuery } from "../../middlewares/validate-request.js";
import { sendResponse } from "../../utils/send-response.js";
import { imageService } from "./image.service.js";
import type { ImageIdParams, ListImagesQuery, UploadImagesBody } from "./image.validation.js";

const upload = catchAsync(async (req: Request<NoParams, unknown, UploadImagesBody>, res: Response) => {
  const files = Array.isArray(req.files) ? req.files : [];
  const images = await imageService.uploadImages(files, req.body.category, requireUser(req).id);
  sendResponse(res, {
    statusCode: HttpStatus.CREATED,
    message: `${images.length} image${images.length === 1 ? "" : "s"} uploaded`,
    data: images,
  });
});

const list = catchAsync(async (req: Request, res: Response) => {
  const { items, meta } = await imageService.listImages(validatedQuery<ListImagesQuery>(req), requireUser(req));
  sendResponse(res, { message: "Images retrieved", data: items, meta });
});

const getOne = catchAsync(async (req: Request<ImageIdParams>, res: Response) => {
  const image = await imageService.getImage(req.params.id, requireUser(req));
  sendResponse(res, { message: "Image retrieved", data: image });
});

const remove = catchAsync(async (req: Request<ImageIdParams>, res: Response) => {
  await imageService.deleteImage(req.params.id, requireUser(req));
  sendResponse(res, { message: "Image deleted", data: null });
});

export const imageController = { upload, list, getOne, remove };
