import { Role } from "../../shared/interfaces/enum.interface";

export interface RegisterUserDto {
    username: string;
    phone: string;
    email: string;
    password: string;
    role?: Role;
}

export interface LoginUserDto {
    email: string;
    password: string;
}

export interface AuthResponse {
    token?: string;
    message: string;
    user?: {
        id: number;
        username: string;
        phone: string;
        email: string;
        role: Role;
    };
}
