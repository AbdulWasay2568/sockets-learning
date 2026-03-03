import { apiClient } from './axios';
import { UpdateUserDto, UserResponse } from '../../interfaces/user.interface';

/**
 * GET /user - Fetch all users
 */
export const fetchAllUsers = async (): Promise<UserResponse[]> => {
  const res = await apiClient.get('/user');
  return res.data;
};

/**
 * GET /user/:id - Get user by ID
 */
export const getUserById = async (userId: number): Promise<UserResponse> => {
  const res = await apiClient.get(`/user/${userId}`);
  return res.data;
};

/**
 * PUT /user/:id - Update user
 */
export const updateUser = async (userId: number, data: UpdateUserDto): Promise<UserResponse> => {
  const res = await apiClient.put(`/user/${userId}`, data);
  return res.data;
};

/**
 * DELETE /user/:id - Delete user
 */
export const deleteUser = async (userId: number): Promise<void> => {
  await apiClient.delete(`/user/${userId}`);
};

/**
 * GET /user/search?query= - Search users
 */
export const searchUsers = async (query: string): Promise<UserResponse[]> => {
  const res = await apiClient.get(`/user/search`, { params: { query } });
  return res.data;
};
