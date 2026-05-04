import { Role } from "../../shared/interfaces/enum.interface";

export interface CreateUserDto {
    username: string;
    phone: string;
    email: string;
    password: string;
    role?: Role;
}

export interface UpdateUserDto {
    username?: string;
    phone?: string;
    email?: string;
    password?: string;
    role?: Role;
}

export interface UserResponse {
    id: number;
    username: string;
    phone: string;
    email: string;
    role: Role;
    createdAt: Date;
}
