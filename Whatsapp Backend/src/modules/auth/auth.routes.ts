import { Router } from "express";
import {
  registerUserController,
  loginUserController,
  getUserProfileController,
  checkEmailController
} from "./auth.controller";
import { authenticateToken } from "../../shared/middlewares/auth.middleware";
import { validate } from "../../shared/middlewares/validation.middleware";
import { registerSchema, loginSchema } from "./auth.validation";

const authRouter: Router = Router();

// Registration & Login (with Zod validation)
authRouter.post('/register', validate(registerSchema), registerUserController);
authRouter.post('/login', validate(loginSchema), loginUserController);

// Profile (requires authentication)
authRouter.get('/profile', authenticateToken, getUserProfileController);

// Utility
authRouter.get('/check-email', checkEmailController);

export default authRouter;
