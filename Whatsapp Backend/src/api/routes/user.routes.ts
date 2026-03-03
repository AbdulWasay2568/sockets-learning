import { Router } from "express";
import {
    fetchUsersController,
    createUserController,
    readUserController,
    updateUserController,
    deleteUserController,
    getAllUsers,
} from "../controllers/user.controller";

const userRouter: Router = Router();

userRouter.get("/", fetchUsersController);
userRouter.post("/", createUserController);
userRouter.get("/:id", readUserController);
userRouter.put("/:id", updateUserController);
userRouter.delete("/:id", deleteUserController);

// Admin routes
userRouter.get("/admin/all", getAllUsers);

export default userRouter;
