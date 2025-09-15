import { Pool } from 'pg';
import { AuthService } from '@/services/AuthService';
import { RegisterRequest, LoginRequest } from '@/types/auth';

// Mock the database pool
const mockPool = {
  query: jest.fn(),
} as unknown as Pool;

// Mock the models
jest.mock('@/models/User');
jest.mock('@/models/Citizen');
jest.mock('@/models/Officer');
jest.mock('@/utils/auth');

import { UserModel } from '@/models/User';
import { CitizenModel } from '@/models/Citizen';
import { OfficerModel } from '@/models/Officer';
import { AuthUtils } from '@/utils/auth';

describe('AuthService', () => {
  let authService: AuthService;
  let mockUserModel: jest.Mocked<UserModel>;
  let mockCitizenModel: jest.Mocked<CitizenModel>;
  let mockOfficerModel: jest.Mocked<OfficerModel>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    authService = new AuthService(mockPool);
    
    // Setup mocks
    mockUserModel = {
      createUser: jest.fn(),
      findByEmail: jest.fn(),
      findById: jest.fn(),
      updateUser: jest.fn(),
      deleteUser: jest.fn(),
    } as any;

    mockCitizenModel = {
      createCitizen: jest.fn(),
      findByUserId: jest.fn(),
      updateCitizen: jest.fn(),
    } as any;

    mockOfficerModel = {
      createOfficer: jest.fn(),
      findByUserId: jest.fn(),
      findByBadgeNumber: jest.fn(),
    } as any;

    // Mock constructor calls
    (UserModel as jest.Mock).mockImplementation(() => mockUserModel);
    (CitizenModel as jest.Mock).mockImplementation(() => mockCitizenModel);
    (OfficerModel as jest.Mock).mockImplementation(() => mockOfficerModel);
  });

  describe('register', () => {
    const validCitizenRegister: RegisterRequest = {
      email: 'citizen@example.com',
      password: 'StrongPass123!',
      role: 'citizen'
    };

    const validOfficerRegister: RegisterRequest = {
      email: 'officer@example.com',
      password: 'StrongPass123!',
      role: 'officer',
      badgeNumber: 'BADGE123',
      department: 'Police Department'
    };

    beforeEach(() => {
      (AuthUtils.validateEmail as jest.Mock).mockReturnValue(true);
      (AuthUtils.validatePassword as jest.Mock).mockReturnValue({ isValid: true, errors: [] });
      (AuthUtils.sanitizeInput as jest.Mock).mockImplementation((input) => input);
      (AuthUtils.hashPassword as jest.Mock).mockResolvedValue('hashed-password');
      (AuthUtils.generateAccessToken as jest.Mock).mockReturnValue('access-token');
      (AuthUtils.generateRefreshToken as jest.Mock).mockReturnValue('refresh-token');
    });

    it('should register a citizen successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'citizen@example.com',
        role: 'citizen',
        isActive: true,
        isVerified: false
      };

      const mockCitizen = {
        ...mockUser,
        verificationStatus: 'pending',
        reportCount: 0,
        reputation: 0
      };

      mockUserModel.findByEmail.mockResolvedValue(null);
      mockUserModel.createUser.mockResolvedValue(mockUser as any);
      mockCitizenModel.createCitizen.mockResolvedValue(mockCitizen as any);

      const result = await authService.register(validCitizenRegister);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('refreshToken');
      expect(mockUserModel.findByEmail).toHaveBeenCalledWith('citizen@example.com');
      expect(mockUserModel.createUser).toHaveBeenCalled();
      expect(mockCitizenModel.createCitizen).toHaveBeenCalledWith('user-id');
    });

    it('should register an officer successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'officer@example.com',
        role: 'officer',
        isActive: true,
        isVerified: false
      };

      const mockOfficer = {
        ...mockUser,
        badgeNumber: 'BADGE123',
        department: 'Police Department',
        onDutyStatus: false,
        assignedCases: []
      };

      mockUserModel.findByEmail.mockResolvedValue(null);
      mockUserModel.createUser.mockResolvedValue(mockUser as any);
      mockOfficerModel.findByBadgeNumber.mockResolvedValue(null);
      mockOfficerModel.createOfficer.mockResolvedValue(mockOfficer as any);

      const result = await authService.register(validOfficerRegister);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('refreshToken');
      expect(mockOfficerModel.findByBadgeNumber).toHaveBeenCalledWith('BADGE123');
      expect(mockOfficerModel.createOfficer).toHaveBeenCalled();
    });

    it('should throw error for invalid email', async () => {
      (AuthUtils.validateEmail as jest.Mock).mockReturnValue(false);

      await expect(authService.register(validCitizenRegister))
        .rejects.toThrow('Invalid email format');
    });

    it('should throw error for weak password', async () => {
      (AuthUtils.validatePassword as jest.Mock).mockReturnValue({
        isValid: false,
        errors: ['Password too weak']
      });

      await expect(authService.register(validCitizenRegister))
        .rejects.toThrow('Password validation failed: Password too weak');
    });

    it('should throw error for existing user', async () => {
      mockUserModel.findByEmail.mockResolvedValue({ id: 'existing-user' } as any);

      await expect(authService.register(validCitizenRegister))
        .rejects.toThrow('User with this email already exists');
    });

    it('should throw error for officer without badge number', async () => {
      const invalidOfficerRegister = {
        ...validOfficerRegister,
        badgeNumber: undefined
      };

      await expect(authService.register(invalidOfficerRegister))
        .rejects.toThrow('Badge number and department are required for officers');
    });

    it('should throw error for existing badge number', async () => {
      mockUserModel.findByEmail.mockResolvedValue(null);
      mockOfficerModel.findByBadgeNumber.mockResolvedValue({ id: 'existing-officer' } as any);

      await expect(authService.register(validOfficerRegister))
        .rejects.toThrow('Officer with this badge number already exists');
    });
  });

  describe('login', () => {
    const validLogin: LoginRequest = {
      email: 'user@example.com',
      password: 'StrongPass123!'
    };

    beforeEach(() => {
      (AuthUtils.validateEmail as jest.Mock).mockReturnValue(true);
      (AuthUtils.verifyPassword as jest.Mock).mockResolvedValue(true);
      (AuthUtils.generateAccessToken as jest.Mock).mockReturnValue('access-token');
      (AuthUtils.generateRefreshToken as jest.Mock).mockReturnValue('refresh-token');
    });

    it('should login citizen successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'user@example.com',
        role: 'citizen',
        isActive: true,
        passwordHash: 'hashed-password'
      };

      const mockCitizen = {
        ...mockUser,
        verificationStatus: 'verified',
        reportCount: 5,
        reputation: 100
      };

      mockUserModel.findByEmail.mockResolvedValue(mockUser as any);
      mockCitizenModel.findByUserId.mockResolvedValue(mockCitizen as any);

      const result = await authService.login(validLogin);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('refreshToken');
      expect(mockUserModel.findByEmail).toHaveBeenCalledWith('user@example.com');
      expect(AuthUtils.verifyPassword).toHaveBeenCalledWith('StrongPass123!', 'hashed-password');
    });

    it('should login officer successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'user@example.com',
        role: 'officer',
        isActive: true,
        passwordHash: 'hashed-password'
      };

      const mockOfficer = {
        ...mockUser,
        badgeNumber: 'BADGE123',
        department: 'Police Department',
        onDutyStatus: true
      };

      mockUserModel.findByEmail.mockResolvedValue(mockUser as any);
      mockOfficerModel.findByUserId.mockResolvedValue(mockOfficer as any);

      const result = await authService.login(validLogin);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw error for invalid email format', async () => {
      (AuthUtils.validateEmail as jest.Mock).mockReturnValue(false);

      await expect(authService.login(validLogin))
        .rejects.toThrow('Invalid email format');
    });

    it('should throw error for non-existent user', async () => {
      mockUserModel.findByEmail.mockResolvedValue(null);

      await expect(authService.login(validLogin))
        .rejects.toThrow('Invalid credentials');
    });

    it('should throw error for inactive user', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'user@example.com',
        isActive: false,
        passwordHash: 'hashed-password'
      };

      mockUserModel.findByEmail.mockResolvedValue(mockUser as any);

      await expect(authService.login(validLogin))
        .rejects.toThrow('Account is deactivated. Please contact support.');
    });

    it('should throw error for incorrect password', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'user@example.com',
        isActive: true,
        passwordHash: 'hashed-password'
      };

      mockUserModel.findByEmail.mockResolvedValue(mockUser as any);
      (AuthUtils.verifyPassword as jest.Mock).mockResolvedValue(false);

      await expect(authService.login(validLogin))
        .rejects.toThrow('Invalid credentials');
    });
  });

  describe('refreshToken', () => {
    beforeEach(() => {
      (AuthUtils.verifyRefreshToken as jest.Mock).mockReturnValue({
        userId: 'user-id',
        email: 'user@example.com',
        role: 'citizen'
      });
      (AuthUtils.generateAccessToken as jest.Mock).mockReturnValue('new-access-token');
      (AuthUtils.generateRefreshToken as jest.Mock).mockReturnValue('new-refresh-token');
    });

    it('should refresh token successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'user@example.com',
        role: 'citizen',
        isActive: true
      };

      mockUserModel.findById.mockResolvedValue(mockUser as any);

      const result = await authService.refreshToken('valid-refresh-token');

      expect(result).toHaveProperty('token', 'new-access-token');
      expect(result).toHaveProperty('refreshToken', 'new-refresh-token');
      expect(AuthUtils.verifyRefreshToken).toHaveBeenCalledWith('valid-refresh-token');
    });

    it('should throw error for invalid refresh token', async () => {
      (AuthUtils.verifyRefreshToken as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(authService.refreshToken('invalid-token'))
        .rejects.toThrow('Invalid refresh token');
    });

    it('should throw error for non-existent user', async () => {
      mockUserModel.findById.mockResolvedValue(null);

      await expect(authService.refreshToken('valid-refresh-token'))
        .rejects.toThrow('User not found or inactive');
    });

    it('should throw error for inactive user', async () => {
      const mockUser = {
        id: 'user-id',
        isActive: false
      };

      mockUserModel.findById.mockResolvedValue(mockUser as any);

      await expect(authService.refreshToken('valid-refresh-token'))
        .rejects.toThrow('User not found or inactive');
    });
  });

  describe('getProfile', () => {
    it('should get citizen profile successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'citizen@example.com',
        role: 'citizen'
      };

      const mockCitizen = {
        ...mockUser,
        verificationStatus: 'verified',
        reportCount: 10,
        reputation: 150
      };

      mockUserModel.findById.mockResolvedValue(mockUser as any);
      mockCitizenModel.findByUserId.mockResolvedValue(mockCitizen as any);

      const result = await authService.getProfile('user-id');

      expect(result).toEqual(expect.objectContaining({
        id: 'user-id',
        email: 'citizen@example.com',
        role: 'citizen',
        verificationStatus: 'verified',
        reportCount: 10,
        reputation: 150
      }));
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should throw error for non-existent user', async () => {
      mockUserModel.findById.mockResolvedValue(null);

      await expect(authService.getProfile('non-existent-id'))
        .rejects.toThrow('User not found');
    });
  });

  describe('changePassword', () => {
    beforeEach(() => {
      (AuthUtils.verifyPassword as jest.Mock).mockResolvedValue(true);
      (AuthUtils.validatePassword as jest.Mock).mockReturnValue({ isValid: true, errors: [] });
      (AuthUtils.hashPassword as jest.Mock).mockResolvedValue('new-hashed-password');
    });

    it('should change password successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'old-hashed-password'
      };

      mockUserModel.findById.mockResolvedValue(mockUser as any);
      mockPool.query = jest.fn().mockResolvedValue({ rowCount: 1 });

      await authService.changePassword('user-id', 'oldPassword', 'NewPassword123!');

      expect(AuthUtils.verifyPassword).toHaveBeenCalledWith('oldPassword', 'old-hashed-password');
      expect(AuthUtils.validatePassword).toHaveBeenCalledWith('NewPassword123!');
      expect(AuthUtils.hashPassword).toHaveBeenCalledWith('NewPassword123!');
      expect(mockPool.query).toHaveBeenCalled();
    });

    it('should throw error for incorrect current password', async () => {
      const mockUser = {
        id: 'user-id',
        passwordHash: 'hashed-password'
      };

      mockUserModel.findById.mockResolvedValue(mockUser as any);
      (AuthUtils.verifyPassword as jest.Mock).mockResolvedValue(false);

      await expect(authService.changePassword('user-id', 'wrongPassword', 'NewPassword123!'))
        .rejects.toThrow('Current password is incorrect');
    });

    it('should throw error for weak new password', async () => {
      const mockUser = {
        id: 'user-id',
        passwordHash: 'hashed-password'
      };

      mockUserModel.findById.mockResolvedValue(mockUser as any);
      (AuthUtils.validatePassword as jest.Mock).mockReturnValue({
        isValid: false,
        errors: ['Password too weak']
      });

      await expect(authService.changePassword('user-id', 'oldPassword', 'weak'))
        .rejects.toThrow('Password validation failed: Password too weak');
    });
  });
});