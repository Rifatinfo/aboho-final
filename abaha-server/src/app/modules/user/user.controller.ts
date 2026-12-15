import type { Request, Response } from "express";
import { AppError } from "../../errors/app-error.js";
import { requireUser } from "../../middlewares/auth.js";
import { catchAsync } from "../../middlewares/catchAsync.js";
import { type NoParams, validatedQuery } from "../../middlewares/validate-request.js";
import { sendResponse } from "../../utils/send-response.js";
import { userService } from "./user.service.js";
import type { ListUsersQuery, UpdateProfileBody, UpdateUserStatusBody, UserIdParams } from "./user.validation.js";

const listUsers = catchAsync(async (req: Request, res: Response) => {
  const { items, meta } = await userService.listUsers(validatedQuery<ListUsersQuery>(req));
  sendResponse(res, { message: "Users retrieved", data: items, meta });
});

const getUser = catchAsync(async (req: Request<UserIdParams>, res: Response) => {
  const user = await userService.getUserForRequester(req.params.id, requireUser(req));
  sendResponse(res, { message: "User retrieved", data: user });
});

const updateMe = catchAsync(async (req: Request<NoParams, unknown, UpdateProfileBody>, res: Response) => {
  const user = await userService.updateProfile(requireUser(req).id, req.body);
  sendResponse(res, { message: "Profile updated", data: user });
});

const updateMyAvatar = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) throw AppError.badRequest('Attach an image in the "avatar" field');
  const user = await userService.updateAvatar(requireUser(req).id, req.file);
  sendResponse(res, { message: "Avatar updated", data: user });
});

const removeMyAvatar = catchAsync(async (req: Request, res: Response) => {
  const user = await userService.removeAvatar(requireUser(req).id);
  sendResponse(res, { message: "Avatar removed", data: user });
});

const updateStatus = catchAsync(async (req: Request<UserIdParams, unknown, UpdateUserStatusBody>, res: Response) => {
  const user = await userService.setUserStatus(req.params.id, req.body.isActive, requireUser(req));
  sendResponse(res, { message: `User ${user.isActive ? "activated" : "deactivated"}`, data: user });
});

export const userController = { listUsers, getUser, updateMe, updateMyAvatar, removeMyAvatar, updateStatus };
