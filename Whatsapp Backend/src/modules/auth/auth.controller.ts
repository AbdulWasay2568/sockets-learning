import { Request, Response, NextFunction } from "express";
import {
  registerUser,
  loginUser,
  getUserProfile,
  checkEmailExists
} from "./auth.service";

// Registration Controller
export const registerUserController = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { username, phone, email, password, role } = req.body;

  if (!username || !phone || !email || !password) {
    res.status(400).json({ message: "Username, phone, email, and password are required" });
    return;
  }

  try {
    const result = await registerUser({ username, phone, email, password, role });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

// Login Controller
export const loginUserController = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ message: "Email and password are required" });
    return;
  }

  try {
    const result = await loginUser({ email, password });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// Profile Controller
export const getUserProfileController = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const userId = (req as any).user?.id;

  if (!userId) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }

  try {
    const result = await getUserProfile(userId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// Utility Controller
export const checkEmailController = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { email } = req.query;

  if (!email) {
    res.status(400).json({ message: "Email parameter is required" });
    return;
  }

  try {
    const result = await checkEmailExists(email as string);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
