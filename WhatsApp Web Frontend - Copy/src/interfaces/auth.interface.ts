export interface RegisterUserDto {
  username: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginUserDto {
  email: string;
  password: string;
}
