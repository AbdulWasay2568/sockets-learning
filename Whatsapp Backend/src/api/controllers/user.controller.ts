import { Request, Response, NextFunction } from "express";
import { fetchUsers, createUser, readUser, updateUser, deleteUser } from "../services/user.service";
import { CreateUserDto, UpdateUserDto } from "../interfaces/user.interface";
import { asyncHandler } from '../utils/asyncHandler';

export const fetchUsersController = asyncHandler(async (req: Request, res: Response) => {
    const users = await fetchUsers();
    res.status(200).json(users);
});

export const createUserController = asyncHandler(async (req: Request, res: Response) => {
    const userData: CreateUserDto = req.body;
    const newUser = await createUser(userData);
    res.status(201).json(newUser);
});

export const readUserController = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const user = await readUser(Number(id));
    if (user) {
        res.status(200).json(user);
    } else {
        res.status(404).json({ error: "User not found" });
    }
});

export const updateUserController = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userData: UpdateUserDto = req.body;
    const updatedUser = await updateUser(Number(id), userData);
    res.status(200).json(updatedUser);
}
);

export const deleteUserController = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    await deleteUser(Number(id));
    res.status(204).send();
});

// Admin only endpoint - Get all users
export const getAllUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { isAdmin } = req.body;

    if (!isAdmin) {
        res.status(403).json({ error: 'Forbidden: Admin access required' });
        return;
    }

    try {
        const users = await fetchUsers();
        res.status(200).json({
            success: true,
            data: users
        });
    } catch (error) {
        next(error);
    }
};
