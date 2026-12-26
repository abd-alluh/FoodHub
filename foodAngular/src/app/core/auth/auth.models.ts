export type UserRole = 'CUSTOMER' | 'OWNER';

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  restaurantId: number | null;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  user: UserProfile;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}
