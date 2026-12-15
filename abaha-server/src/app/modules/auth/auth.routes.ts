import { Router } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { authRateLimiter } from "../../middlewares/rate-limit.js";
import { validateRequest } from "../../middlewares/validate-request.js";
import { authController } from "./auth.controller.js";
import {
  changePasswordBodySchema,
  forgotPasswordBodySchema,
  googleCallbackQuerySchema,
  googleStartQuerySchema,
  loginBodySchema,
  registerBodySchema,
  resetPasswordBodySchema,
} from "./auth.validation.js";

export const AuthRoutes = Router();

AuthRoutes.post("/register", authRateLimiter, validateRequest({ body: registerBodySchema }), authController.register);
AuthRoutes.post("/login", authRateLimiter, validateRequest({ body: loginBodySchema }), authController.login);
AuthRoutes.post("/refresh", authRateLimiter, authController.refresh);
AuthRoutes.post("/logout", authController.logout);
AuthRoutes.get("/me", authenticate, authController.me);
AuthRoutes.post(
  "/forgot-password",
  authRateLimiter,
  validateRequest({ body: forgotPasswordBodySchema }),
  authController.forgotPassword,
);
AuthRoutes.post("/reset-password", authRateLimiter, validateRequest({ body: resetPasswordBodySchema }), authController.resetPassword);
AuthRoutes.post(
  "/change-password",
  authenticate,
  authRateLimiter,
  validateRequest({ body: changePasswordBodySchema }),
  authController.changePassword,
);

// Google sign-in: browser navigations (not fetch), so both answer with redirects.
AuthRoutes.get("/google", authRateLimiter, validateRequest({ query: googleStartQuerySchema }), authController.googleStart);
AuthRoutes.get(
  "/google/callback",
  authRateLimiter,
  validateRequest({ query: googleCallbackQuerySchema }),
  authController.googleCallback,
);
