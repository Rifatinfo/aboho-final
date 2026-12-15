import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { authenticate, authorize } from "../../middlewares/auth.js";
import { uploadSingleImage } from "../../middlewares/upload.js";
import { validateRequest } from "../../middlewares/validate-request.js";
import { userController } from "./user.controller.js";
import {
  listUsersQuerySchema,
  updateProfileBodySchema,
  updateUserStatusBodySchema,
  userIdParamsSchema,
} from "./user.validation.js";

export const UserRoutes = Router();

UserRoutes.use(authenticate);

// /me routes are declared before /:id so "me" is never parsed as an id.
UserRoutes.patch("/me", validateRequest({ body: updateProfileBodySchema }), userController.updateMe);
UserRoutes.patch("/me/avatar", uploadSingleImage("avatar"), userController.updateMyAvatar);
UserRoutes.delete("/me/avatar", userController.removeMyAvatar);

UserRoutes.get("/", authorize(Role.ADMIN), validateRequest({ query: listUsersQuerySchema }), userController.listUsers);
UserRoutes.get("/:id", validateRequest({ params: userIdParamsSchema }), userController.getUser);
UserRoutes.patch(
  "/:id/status",
  authorize(Role.ADMIN),
  validateRequest({ params: userIdParamsSchema, body: updateUserStatusBodySchema }),
  userController.updateStatus,
);
