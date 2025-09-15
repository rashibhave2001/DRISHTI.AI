import { Pool } from 'pg';
import { UserModel } from '@/models/User';
import { CitizenModel } from '@/models/Citizen';
import { OfficerModel } from '@/models/Officer';
import { AuthUtils } from '@/utils/auth';
import { 
  User, 
  Citizen, 
  Officer, 
  LoginRequest, 
  RegisterRequest, 
  AuthResponse,
  AuthTokenPayload 
} from '@/types/auth';
import { logger } from '@/utils/logger';

export class AuthService {
  private userModel: UserModel;
  private citizenModel: CitizenModel;
  private officerModel: OfficerModel;

  constructor(private db: Pool) {
    this.userModel = new UserModel(db);
    this.citizenModel = new CitizenModel(db);
    this.officerModel = new OfficerModel(db);
  }

  /**
   * Register a new user
   */
  async register(registerData: RegisterRequest): Promise<AuthResponse> {
    const { email, password, phone, role, badgeNumber, department } = registerData;

    // Validate input
    if (!AuthUtils.validateEmail(email)) {
      throw new Error('Invalid email format');
    }

    const passwordValidation = AuthUtils.validatePassword(password);
    if (!passwordValidation.isValid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }

    // Check if user already exists
    const existingUser = await this.userModel.findByEmail(email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // For officers, validate badge number uniqueness
    if (role === 'officer') {
      if (!badgeNumber || !department) {
        throw new Error('Badge number and department are required for officers');
      }

      const existingOfficer = await this.officerModel.findByBadgeNumber(badgeNumber);
      if (existingOfficer) {
        throw new Error('Officer with this badge number already exists');
      }
    }

    try {
      // Hash password
      const passwordHash = await AuthUtils.hashPassword(password);

      // Create user
      const user = await this.userModel.createUser({
        email: AuthUtils.sanitizeInput(email.toLowerCase()),
        passwordHash,
        phone: phone ? AuthUtils.sanitizeInput(phone) : undefined,
        role,
        isActive: true,
        isVerified: false
      });

      // Create role-specific record
      let roleSpecificUser: Citizen | Officer;
      
      if (role === 'citizen') {
        roleSpecificUser = await this.citizenModel.createCitizen(user.id);
      } else if (role === 'officer') {
        roleSpecificUser = await this.officerModel.createOfficer(user.id, {
          badgeNumber: badgeNumber!,
          department: AuthUtils.sanitizeInput(department!)
        });
      } else {
        roleSpecificUser = user as any; // For admin role
      }

      // Generate tokens
      const tokenPayload: AuthTokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role
      };

      const accessToken = AuthUtils.generateAccessToken(tokenPayload);
      const refreshToken = AuthUtils.generateRefreshToken(tokenPayload);

      logger.info(`User registered successfully: ${user.email} (${user.role})`);

      return {
        user: this.sanitizeUser(roleSpecificUser),
        token: accessToken,
        refreshToken
      };
    } catch (error) {
      logger.error('Registration failed:', error);
      throw new Error('Registration failed. Please try again.');
    }
  }

  /**
   * Login user
   */
  async login(loginData: LoginRequest): Promise<AuthResponse> {
    const { email, password } = loginData;

    // Validate input
    if (!AuthUtils.validateEmail(email)) {
      throw new Error('Invalid email format');
    }

    try {
      // Find user
      const user = await this.userModel.findByEmail(email.toLowerCase());
      if (!user) {
        throw new Error('Invalid credentials');
      }

      // Check if user is active
      if (!user.isActive) {
        throw new Error('Account is deactivated. Please contact support.');
      }

      // Verify password
      const isPasswordValid = await AuthUtils.verifyPassword(password, user.passwordHash);
      if (!isPasswordValid) {
        throw new Error('Invalid credentials');
      }

      // Get role-specific user data
      let roleSpecificUser: User | Citizen | Officer = user;
      
      if (user.role === 'citizen') {
        const citizen = await this.citizenModel.findByUserId(user.id);
        if (citizen) roleSpecificUser = citizen;
      } else if (user.role === 'officer') {
        const officer = await this.officerModel.findByUserId(user.id);
        if (officer) roleSpecificUser = officer;
      }

      // Generate tokens
      const tokenPayload: AuthTokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role
      };

      const accessToken = AuthUtils.generateAccessToken(tokenPayload);
      const refreshToken = AuthUtils.generateRefreshToken(tokenPayload);

      logger.info(`User logged in successfully: ${user.email} (${user.role})`);

      return {
        user: this.sanitizeUser(roleSpecificUser),
        token: accessToken,
        refreshToken
      };
    } catch (error) {
      logger.error('Login failed:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<{ token: string; refreshToken: string }> {
    try {
      // Verify refresh token
      const payload = AuthUtils.verifyRefreshToken(refreshToken);

      // Check if user still exists and is active
      const user = await this.userModel.findById(payload.userId);
      if (!user || !user.isActive) {
        throw new Error('User not found or inactive');
      }

      // Generate new tokens
      const tokenPayload: AuthTokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role
      };

      const newAccessToken = AuthUtils.generateAccessToken(tokenPayload);
      const newRefreshToken = AuthUtils.generateRefreshToken(tokenPayload);

      return {
        token: newAccessToken,
        refreshToken: newRefreshToken
      };
    } catch (error) {
      logger.error('Token refresh failed:', error);
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Get user profile
   */
  async getProfile(userId: string): Promise<User | Citizen | Officer> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Get role-specific user data
    let roleSpecificUser: User | Citizen | Officer = user;
    
    if (user.role === 'citizen') {
      const citizen = await this.citizenModel.findByUserId(user.id);
      if (citizen) roleSpecificUser = citizen;
    } else if (user.role === 'officer') {
      const officer = await this.officerModel.findByUserId(user.id);
      if (officer) roleSpecificUser = officer;
    }

    return this.sanitizeUser(roleSpecificUser);
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, updates: any): Promise<User | Citizen | Officer> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Update base user data
    const userUpdates: any = {};
    if (updates.email && AuthUtils.validateEmail(updates.email)) {
      userUpdates.email = AuthUtils.sanitizeInput(updates.email.toLowerCase());
    }
    if (updates.phone) {
      userUpdates.phone = AuthUtils.sanitizeInput(updates.phone);
    }

    if (Object.keys(userUpdates).length > 0) {
      await this.userModel.updateUser(userId, userUpdates);
    }

    // Update role-specific data
    if (user.role === 'citizen' && updates.citizen) {
      await this.citizenModel.updateCitizen(userId, updates.citizen);
    } else if (user.role === 'officer' && updates.officer) {
      await this.officerModel.updateOfficer(userId, updates.officer);
    }

    return this.getProfile(userId);
  }

  /**
   * Change password
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await AuthUtils.verifyPassword(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Validate new password
    const passwordValidation = AuthUtils.validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }

    // Hash new password
    const newPasswordHash = await AuthUtils.hashPassword(newPassword);

    // Update password in database
    await this.db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [newPasswordHash, userId]
    );

    logger.info(`Password changed for user: ${user.email}`);
  }

  /**
   * Deactivate user account
   */
  async deactivateAccount(userId: string): Promise<void> {
    await this.userModel.updateUser(userId, { isActive: false });
    logger.info(`User account deactivated: ${userId}`);
  }

  /**
   * Remove sensitive data from user object
   */
  private sanitizeUser(user: User | Citizen | Officer): any {
    const { passwordHash, ...sanitizedUser } = user;
    return sanitizedUser;
  }
}