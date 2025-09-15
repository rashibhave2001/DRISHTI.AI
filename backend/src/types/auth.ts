export interface User {
  id: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Citizen extends User {
  role: 'citizen';
  verificationStatus: 'pending' | 'verified';
  reportCount: number;
  reputation: number;
}

export interface Officer extends User {
  role: 'officer';
  badgeNumber: string;
  department: string;
  currentLocation?: {
    latitude: number;
    longitude: number;
  };
  onDutyStatus: boolean;
  assignedCases: string[];
  mcpChannelId?: string;
}

export type UserRole = 'citizen' | 'officer' | 'admin';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  phone?: string;
  role: UserRole;
  // Officer-specific fields
  badgeNumber?: string;
  department?: string;
}

export interface AuthResponse {
  user: Omit<User, 'passwordHash'>;
  token: string;
  refreshToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}