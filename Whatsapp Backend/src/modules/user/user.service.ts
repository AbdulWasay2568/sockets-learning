import { prisma } from "../../prisma/prisma.client";
import { CreateUserDto, UpdateUserDto } from "./user.interface";
import { ConflictError, NotFoundError } from "../../shared/utils/errors.utils";

export const fetchUsers = async (): Promise<any[]> => {
    return await prisma.user.findMany({});
};

export const createUser = async (userData: CreateUserDto): Promise<any> => {
    const { email } = userData;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
        throw new ConflictError("Email already taken.");
    }

    return await prisma.user.create({
        data: {
            username: userData.username,
            phone: userData.phone,
            email: userData.email,
            password: userData.password,
            role: userData.role || "USER"
        },
    });
};

export const readUser = async (id: number): Promise<any | null> => {
    return await prisma.user.findUnique({
        where: { id },
    });
};

export const updateUser = async (id: number, userData: UpdateUserDto): Promise<any> => {
    return await prisma.user.update({
        where: { id },
        data: userData,
    });
};

export const deleteUser = async (id: number): Promise<void> => {
    await prisma.user.delete({
        where: { id },
    });
};
