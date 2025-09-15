import request from 'supertest';
import { Express } from 'express';
import { Pool } from 'pg';
import { createAuthRoutes } from '@/routes/auth';
import express from 'express';

// Mock the database pool
const mockPool = {
  query: jest.fn(),
} as unknown as Pool;

// Mock the models and services
jest.mock('@/models/User');
jest.mock('@/models/Citizen');
jest.mock('@/models/Officer');
jest.mock('@/services/AuthService');
jest.mock('@/utils/auth');

import { AuthService } from '@/services/AuthService';
import { AuthUtils } from '@/utils/auth';

describe('Authentication Integration Tests', () => {
  let app: Express;
  let mockAuthService: jest.Mocked<AuthService>;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup Express app
    app = express();
    app.use(express.json());
    app.use('/auth', createAuthRoutes(mockPool));

    // Mock AuthService
    mockAuthService = {
      register: jest.fn(),
      login: jest.fn(),
      refreshToken: jest.fn(),
      getProfile: jest.fn(),
      updateProfile: jest.fn(),
      changePassword: jest.fn(),
      deactivateAccount: jest.fn(),
    } as any;

    (AuthService as jest.Mock).mockImplementation(() => mockAuthService);

    // Mock AuthUtils for middleware
    (AuthUtils.verifyAccessToken as jest.Mock).mockReturnValue({
      userId: 'test-user-id',
      email: 'test@example.com',
      role: 'citizen'
    });
    (AuthUtils.sanitizeInput as jest.Mock).mockImplementation((input) => input);
  });

  describe('POST /auth/register', () => {
    const validCitizenData = {
      email: 'citizen@example.com',
      password: 'StrongPass123!',
      role: 'citizen'
    };

    const validOfficerData = {
      email: 'officer@example.com',
      password: 'StrongPass123!',
      role: 'officer',
      badgeNumber: 'BADGE123',
      department: 'Police Department'
    };

    it('should register citizen successfully', async () => {
      const mockResponse = {
        user: { id: 'user-id', email: 'citizen@example.com', role: 'citizen' },
        token: 'access-token',
        refreshToken: 'refresh-token'
      };

      mockAuthService.register.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/auth/register')
        .send(validCitizenData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockResponse);
      expect(mockAuthService.register).toHaveBeenCalledWith(validCitizenData);
    });

    it('should register officer successfully', async () => {
      const mockResponse = {
        user: { id: 'user-id', email: 'officer@example.com', role: 'officer' },
        token: 'access-token',
        refreshToken: 'refresh-token'
      };

      mockAuthService.register.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/auth/register')
        .send(validOfficerData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockResponse);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({ email: 'test@example.com' }); // Missing password and role

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Email, password, and role are required');
    });

    it('should return 400 for officer missing badge number', async () => {
      const invalidOfficerData = {
        email: 'officer@example.com',
        password: 'StrongPass123!',
        role: 'officer'
        // Missing badgeNumber and department
      };

      const response = await request(app)
        .post('/auth/register')
        .send(invalidOfficerData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Badge number and department are required for officers');
    });

    it('should return 409 for existing user', async () => {
      mockAuthService.register.mockRejectedValue(new Error('User with this email already exists'));

      const response = await request(app)
        .post('/auth/register')
        .send(validCitizenData);

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for validation errors', async () => {
      mockAuthService.register.mockRejectedValue(new Error('Password validation failed'));

      const response = await request(app)
        .post('/auth/register')
        .send(validCitizenData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /auth/login', () => {
    const validLoginData = {
      email: 'user@example.com',
      password: 'StrongPass123!'
    };

    it('should login successfully', async () => {
      const mockResponse = {
        user: { id: 'user-id', email: 'user@example.com', role: 'citizen' },
        token: 'access-token',
        refreshToken: 'refresh-token'
      };

      mockAuthService.login.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/auth/login')
        .send(validLoginData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockResponse);
      expect(mockAuthService.login).toHaveBeenCalledWith(validLoginData);
    });

    it('should return 400 for missing credentials', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com' }); // Missing password

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Email and password are required');
    });

    it('should return 401 for invalid credentials', async () => {
      mockAuthService.login.mockRejectedValue(new Error('Invalid credentials'));

      const response = await request(app)
        .post('/auth/login')
        .send(validLoginData);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /auth/refresh-token', () => {
    it('should refresh token successfully', async () => {
      const mockResponse = {
        token: 'new-access-token',
        refreshToken: 'new-refresh-token'
      };

      mockAuthService.refreshToken.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/auth/refresh-token')
        .send({ refreshToken: 'valid-refresh-token' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockResponse);
    });

    it('should return 400 for missing refresh token', async () => {
      const response = await request(app)
        .post('/auth/refresh-token')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Refresh token is required');
    });

    it('should return 401 for invalid refresh token', async () => {
      mockAuthService.refreshToken.mockRejectedValue(new Error('Invalid refresh token'));

      const response = await request(app)
        .post('/auth/refresh-token')
        .send({ refreshToken: 'invalid-token' });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /auth/profile', () => {
    it('should get profile successfully', async () => {
      const mockProfile = {
        id: 'user-id',
        email: 'user@example.com',
        role: 'citizen',
        verificationStatus: 'verified'
      };

      mockAuthService.getProfile.mockResolvedValue(mockProfile as any);

      const response = await request(app)
        .get('/auth/profile')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockProfile);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/auth/profile');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should return 404 for non-existent user', async () => {
      mockAuthService.getProfile.mockRejectedValue(new Error('User not found'));

      const response = await request(app)
        .get('/auth/profile')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /auth/profile', () => {
    it('should update profile successfully', async () => {
      const updateData = { phone: '+1234567890' };
      const mockUpdatedProfile = {
        id: 'user-id',
        email: 'user@example.com',
        phone: '+1234567890',
        role: 'citizen'
      };

      mockAuthService.updateProfile.mockResolvedValue(mockUpdatedProfile as any);

      const response = await request(app)
        .put('/auth/profile')
        .set('Authorization', 'Bearer valid-token')
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockUpdatedProfile);
      expect(mockAuthService.updateProfile).toHaveBeenCalledWith('test-user-id', updateData);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .put('/auth/profile')
        .send({ phone: '+1234567890' });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /auth/change-password', () => {
    it('should change password successfully', async () => {
      mockAuthService.changePassword.mockResolvedValue(undefined);

      const response = await request(app)
        .post('/auth/change-password')
        .set('Authorization', 'Bearer valid-token')
        .send({
          currentPassword: 'OldPassword123!',
          newPassword: 'NewPassword123!'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Password changed successfully');
    });

    it('should return 400 for missing passwords', async () => {
      const response = await request(app)
        .post('/auth/change-password')
        .set('Authorization', 'Bearer valid-token')
        .send({ currentPassword: 'OldPassword123!' }); // Missing newPassword

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 401 for incorrect current password', async () => {
      mockAuthService.changePassword.mockRejectedValue(new Error('Current password is incorrect'));

      const response = await request(app)
        .post('/auth/change-password')
        .set('Authorization', 'Bearer valid-token')
        .send({
          currentPassword: 'WrongPassword',
          newPassword: 'NewPassword123!'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /auth/logout', () => {
    it('should logout successfully', async () => {
      const response = await request(app)
        .post('/auth/logout')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Logout successful');
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/auth/logout');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /auth/validate-token', () => {
    it('should validate token successfully', async () => {
      const response = await request(app)
        .get('/auth/validate-token')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'citizen'
      });
    });

    it('should return 401 for invalid token', async () => {
      (AuthUtils.verifyAccessToken as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      const response = await request(app)
        .get('/auth/validate-token')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Rate Limiting', () => {
    it('should apply rate limiting to registration', async () => {
      mockAuthService.register.mockResolvedValue({
        user: { id: 'user-id', email: 'test@example.com', role: 'citizen' },
        token: 'token',
        refreshToken: 'refresh-token'
      });

      // Make multiple requests quickly
      const requests = Array(6).fill(null).map(() =>
        request(app)
          .post('/auth/register')
          .send({
            email: 'test@example.com',
            password: 'StrongPass123!',
            role: 'citizen'
          })
      );

      const responses = await Promise.all(requests);
      
      // Some requests should be rate limited (429 status)
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });
});