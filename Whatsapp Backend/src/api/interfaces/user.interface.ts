export interface CreateUserDto {
    username: string;
    phone: string;
    email: string;
    password: string;
}

export interface UpdateUserDto {
    username?: string;
    phone?: string;
    email?: string;
    password?: string;
}

export interface UserResponse {
    id: number;
    username: string;
    phone: string;
    email: string;
    createdAt: Date;
}
