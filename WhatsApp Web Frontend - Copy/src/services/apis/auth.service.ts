import { apiClient } from './axios';
import { RegisterUserDto, LoginUserDto } from '../../interfaces/auth.interface';
import { jwtDecode } from "jwt-decode";

interface JwtPayload {
  id: string; // Or number if backend sends it as number
  // You can include more fields if needed (exp, email, role, etc.)
}


// Type guard to check if error is an AxiosError
function isAxiosError(error: unknown): error is { response: { data: { message?: string; error?: string; details?: string[] } } } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    (typeof (error as any).response?.data?.message === 'string' ||
      typeof (error as any).response?.data?.error === 'string')
  );
}

// Inside your service
export const registerUser = async (data: RegisterUserDto) => {
  try {
    const response = await apiClient.post('/auth/register', data);
    return response.data;
  } catch (error: unknown) {
    if (isAxiosError(error)) {
      const serverError = error.response.data;
      const errorMessage = serverError.message || serverError.error || 'Registration failed';
      const details = serverError.details ? ` Details: ${serverError.details.join(', ')}` : '';
      console.error('Error during registration:', errorMessage, details);
      throw new Error(errorMessage + details);
    } else {
      console.error('Unexpected error:', error); // Handle non-Axios errors
      throw new Error('An unexpected error occurred during registration.');
    }
  }
};

// Function to log in a user

export const loginUser = async (data: LoginUserDto) => {
  try {
    const response = await apiClient.post('/auth/login', data);
    const { token } = response.data;

    if (!token) {
      throw new Error("No token received from server");
    }

    const decoded = jwtDecode<JwtPayload>(token);

    return {
      token,
      userId: decoded.id,
    };
  } catch (error: unknown) {
    if (isAxiosError(error)) {
      const serverError = error.response.data;
      const errorMessage = serverError.message || serverError.error || 'Login failed';
      throw new Error(errorMessage);
    } else {
      throw error;
    }
  }
};

//Function to fetch user profile or data if needed
export const fetchUserProfile = async (userID: number) => {
  try {
    const response = await apiClient.get(`/users/${userID}`);
    return response.data; // Contains user profile data
  } catch (error) {
    console.error("Error fetching user profile:", error);
    throw error;
  }
};
