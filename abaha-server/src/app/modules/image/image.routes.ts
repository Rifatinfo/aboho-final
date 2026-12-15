import { Router } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { uploadImages } from "../../middlewares/upload.js";
import { validateRequest } from "../../middlewares/validate-request.js";
import { imageController } from "./image.controller.js";
import { imageIdParamsSchema, listImagesQuerySchema, uploadImagesBodySchema } from "./image.validation.js";

export const ImageRoutes = Router();

ImageRoutes.use(authenticate);

// Multer must run before validation so the multipart text fields exist on req.body.
ImageRoutes.post("/", uploadImages("images"), validateRequest({ body: uploadImagesBodySchema }), imageController.upload);
ImageRoutes.get("/", validateRequest({ query: listImagesQuerySchema }), imageController.list);
ImageRoutes.get("/:id", validateRequest({ params: imageIdParamsSchema }), imageController.getOne);
ImageRoutes.delete("/:id", validateRequest({ params: imageIdParamsSchema }), imageController.remove);
