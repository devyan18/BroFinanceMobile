export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  errors?: Array<{ path: string; message: string }>;
}

export interface User {
  _id: string;
  username: string;
  email: string;
  avatarUrl?: string;
  provider: string[];
  balance: number;
  cbu?: string;
  showCbu?: boolean;
  showEmail?: boolean;
  needsPasswordSetup?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  tokens: { accessToken: string; refreshToken: string };
}

export interface LoginCredentials {
  identifier: string; // email or username
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
}
