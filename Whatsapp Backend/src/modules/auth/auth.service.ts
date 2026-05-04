import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../../prisma/prisma.client";
import {
    RegisterUserDto,
    LoginUserDto,
    AuthResponse,
} from "./auth.interface";
import { Role } from "../../shared/interfaces/enum.interface";
import { ConflictError, UnauthorizedError, NotFoundError } from "../../shared/utils/errors.utils";

export const registerUser = async (input: RegisterUserDto): Promise<AuthResponse> => {
    const { username, phone, email, password } = input;

    // Check if email already exists
    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
        throw new ConflictError("Email is already registered.");
    }

    // Check if phone already exists
    const existingPhone = await prisma.user.findUnique({ where: { phone } });
    if (existingPhone) {
        throw new ConflictError("Phone number is already registered.");
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create the user directly
    const newUser = await prisma.user.create({
        data: {
            username,
            phone,
            email,
            password: hashedPassword,
            role: input.role || Role.USER,
        }
    });

    // Generate JWT token
    const token = jwt.sign(
        { id: newUser.id, email: newUser.email },
        process.env.JWT_SECRET!,
        { expiresIn: "24h" }
    );

    return {
        token,
        message: "Registration successful!",
        user: {
            id: newUser.id,
            username: newUser.username,
            phone: newUser.phone,
            email: newUser.email,
            role: newUser.role as Role,
        }
    };
};

export const loginUser = async (input: LoginUserDto): Promise<AuthResponse> => {
    const { email, password } = input;

    // Find the user by email
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
        throw new UnauthorizedError("Invalid email or password.");
    }

    // Generate JWT token
    const token = jwt.sign(
        { id: user.id, email: user.email },
        process.env.JWT_SECRET!,
        { expiresIn: "24h" }
    );

    return {
        token,
        message: "Login successful.",
        user: {
            id: user.id,
            username: user.username,
            phone: user.phone,
            email: user.email,
            role: user.role as Role,
        }
    };
};

export const getUserProfile = async (userId: number): Promise<AuthResponse> => {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        throw new NotFoundError("User not found.");
    }

    // Generate token
    const token = jwt.sign(
        { id: user.id, email: user.email },
        process.env.JWT_SECRET!,
        { expiresIn: "24h" }
    );

    return {
        token,
        message: "Profile retrieved successfully.",
        user: {
            id: user.id,
            username: user.username,
            phone: user.phone,
            email: user.email,
            role: user.role as Role,
        }
    };
};

export const checkEmailExists = async (email: string): Promise<{ exists: boolean }> => {
    const user = await prisma.user.findUnique({ where: { email } });
    return { exists: !!user };
};
