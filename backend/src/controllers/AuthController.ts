import { Request, Response } from 'express';
import { Pool } from 'pg';
import { AuthService } from '@/services/AuthService';
import { LoginRequest, RegisterRequest, RefreshTokenRequest } from '@/types/auth';
import { logger } from '@/utils/logger';

export class AuthController {
  private authService: AuthService;

  constructor(private db: Pool) {
    this.authService = new AuthService(db);
  }

  /**
   * Register a new user
   */
  register = async (req: Request, res: Response): Promise<void> => {
    try {
      const registerData: RegisterRequest = req.body;

      // Validate required fields
      if (!registerData.email || !registerData.password || !registerData.role) {
        res.status(400).json({
          success: false,
          message: 'Email, password, and role are required'
        });
        return;
      }

      // Validate role-specific fields
      if (registerData.role === 'officer') {
        if (!registerData.badgeNumber || !registerData.department) {
          res.status(400).json({
            success: false,
            message: 'Badge number and department are required for officers'
          });
          return;
        }
      }

      const result = await this.authService.register(registerData);

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: result
      });
    } catch (error) {
      logger.error('Registration error:', error);
      
      const message = error instanceof Error ? error.message : 'Registration failed';
      const statusCode = message.includes('already exists') ? 409 : 400;

      res.status(statusCode).json({
        success: false,
        message
      });
    }
  };

  /**
   * Login user
   */
  login = async (req: Request, res: Response): Promise<void> => {
    try {
      const loginData: LoginRequest = req.body;

      // Validate required fields
      if (!loginData.email || !loginData.password) {
        res.status(400).json({
          success: false,
          message: 'Email and password are required'
        });
        return;
      }

      const result = await this.authService.login(loginData);

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: result
      });
    } catch (error) {
      logger.error('Login error:', error);
      
      const message = error instanceof Error ? error.message : 'Login failed';
      const statusCode = message.includes('Invalid credentials') ? 401 : 400;

      res.status(statusCode).json({
        success: false,
        message
      });
    }
  };

  /**
   * Refresh access token
   */
  refreshToken = async (req: Request, res: Response): Promise<void> => {
    try {
      const { refreshToken }: RefreshTokenRequest = req.body;

      if (!refreshToken) {
        res.status(400).json({
          success: false,
          message: 'Refresh token is required'
        });
        return;
      }

      const result = await this.authService.refreshToken(refreshToken);

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully',
        data: result
      });
    } catch (error) {
      logger.error('Token refresh error:', error);
      
      res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }
  };

  /**
   * Get user profile
   */
  getProfile = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
        return;
      }

      const profile = await this.authService.getProfile(req.user.userId);

      res.status(200).json({
        success: true,
        message: 'Profile retrieved successfully',
        data: profile
      });
    } catch (error) {
      logger.error('Get profile error:', error);
      
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
  };

  /**
   * Update user profile
   */
  updateProfile = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
        return;
      }

      const updates = req.body;
      const profile = await this.authService.updateProfile(req.user.userId, updates);

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: profile
      });
    } catch (error) {
      logger.error('Update profile error:', error);
      
      const message = error instanceof Error ? error.message : 'Profile update failed';
      res.status(400).json({
        success: false,
        message
      });
    }
  };

  /**
   * Change password
   */
  changePassword = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
        return;
      }

      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        res.status(400).json({
          success: false,
          message: 'Current password and new password are required'
        });
        return;
      }

      await this.authService.changePassword(req.user.userId, currentPassword, newPassword);

      res.status(200).json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      logger.error('Change password error:', error);
      
      const message = error instanceof Error ? error.message : 'Password change failed';
      const statusCode = message.includes('incorrect') ? 401 : 400;

      res.status(statusCode).json({
        success: false,
        message
      });
    }
  };

  /**
   * Logout user (client-side token invalidation)
   */
  logout = async (req: Request, res: Response): Promise<void> => {
    try {
      // In a JWT-based system, logout is typically handled client-side
      // by removing the token from storage. However, we can log the event.
      
      if (req.user) {
        logger.info(`User logged out: ${req.user.email} (${req.user.userId})`);
      }

      res.status(200).json({
        success: true,
        message: 'Logout successful'
      });
    } catch (error) {
      logger.error('Logout error:', error);
      
      res.status(500).json({
        success: false,
        message: 'Logout failed'
      });
    }
  };

  /**
   * Deactivate user account
   */
  deactivateAccount = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
        return;
      }

      await this.authService.deactivateAccount(req.user.userId);

      res.status(200).json({
        success: true,
        message: 'Account deactivated successfully'
      });
    } catch (error) {
      logger.error('Deactivate account error:', error);
      
      res.status(500).json({
        success: false,
        message: 'Account deactivation failed'
      });
    }
  };

  /**
   * Validate token (for client-side token validation)
   */
  validateToken = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Token is valid',
        data: {
          userId: req.user.userId,
          email: req.user.email,
          role: req.user.role
        }
      });
    } catch (error) {
      logger.error('Token validation error:', error);
      
      res.status(401).json({
        success: false,
        message: 'Token validation failed'
      });
    }
  };
}