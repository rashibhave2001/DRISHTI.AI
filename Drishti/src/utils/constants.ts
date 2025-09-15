// App constants
export const APP_NAME = 'DRISHTI';

export const COLORS = {
  primary: '#8B5CF6', // Purple
  secondary: '#EC4899', // Pink
  accent: '#F59E0B', // Yellow
  background: '#1F2937', // Dark background
  surface: '#374151', // Dark surface
  text: '#F9FAFB', // Light text
  textSecondary: '#D1D5DB', // Secondary text
  error: '#EF4444',
  success: '#10B981',
  warning: '#F59E0B',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const API_ENDPOINTS = {
  BASE_URL: __DEV__ ? 'http://localhost:3000/api' : 'https://api.drishti.app',
  AUTH: '/auth',
  REPORTS: '/reports',
  USERS: '/users',
  MAPS: '/maps',
};
