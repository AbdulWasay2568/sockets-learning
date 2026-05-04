import { Response, NextFunction } from "express";
import { AuthRequest } from "../../modules/auth/auth";

// Middleware to authorize based on role (Legacy - kept as shell to avoid breaking imports)
export const authorizeRole = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    next();
  };
};

// Middleware to check if user is accessing their own resource
export const authorizeSelfOrAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const userId = req.params.id || req.params.userId;

  if (!req.user) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  if (req.user.id === Number(userId)) {
    next();
    return;
  }

  res.status(403).json({ message: "Forbidden: Can only access your own resources" });
};
