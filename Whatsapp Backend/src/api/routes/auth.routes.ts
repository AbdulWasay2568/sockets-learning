import { Router } from "express";
import {
  registerUserController,
  loginUserController,
  getUserProfileController,
  checkEmailController
} from "../controllers/auth.controller";
import { authenticateToken } from "../middleware/auth";
import { validate } from "../middleware/validation.middleware";
import { registerSchema, loginSchema } from "../validations/schemas";

const authRouter: Router = Router();

// Registration & Login (with Zod validation)
authRouter.post('/register', validate(registerSchema), registerUserController);
authRouter.post('/login', validate(loginSchema), loginUserController);

// Profile (requires authentication)
authRouter.get('/profile', authenticateToken, getUserProfileController);

// Utility
authRouter.get('/check-email', checkEmailController);

export default authRouter;
