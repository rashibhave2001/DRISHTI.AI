import { AuthUtils } from '@/utils/auth';
import { AuthTokenPayload } from '@/types/auth';

describe('AuthUtils', () => {
  describe('Password Hashing', () => {
    it('should hash a password', async () => {
      const password = 'TestPassword123!';
      const hash = await AuthUtils.hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(50);
    });

    it('should verify a correct password', async () => {
      const password = 'TestPassword123!';
      const hash = await AuthUtils.hashPassword(password);
      
      const isValid = await AuthUtils.verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should reject an incorrect password', async () => {
      const password = 'TestPassword123!';
      const wrongPassword = 'WrongPassword123!';
      const hash = await AuthUtils.hashPassword(password);
      
      const isValid = await AuthUtils.verifyPassword(wrongPassword, hash);
      expect(isValid).toBe(false);
    });
  });

  describe('JWT Token Generation and Verification', () => {
    const mockPayload: AuthTokenPayload = {
      userId: 'test-user-id',
      email: 'test@example.com',
      role: 'citizen'
    };

    it('should generate and verify access token', () => {
      const token = AuthUtils.generateAccessToken(mockPayload);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');

      const decoded = AuthUtils.verifyAccessToken(token);
      expect(decoded.userId).toBe(mockPayload.userId);
      expect(decoded.email).toBe(mockPayload.email);
      expect(decoded.role).toBe(mockPayload.role);
    });

    it('should generate and verify refresh token', () => {
      const token = AuthUtils.generateRefreshToken(mockPayload);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');

      const decoded = AuthUtils.verifyRefreshToken(token);
      expect(decoded.userId).toBe(mockPayload.userId);
      expect(decoded.email).toBe(mockPayload.email);
      expect(decoded.role).toBe(mockPayload.role);
    });

    it('should throw error for invalid access token', () => {
      const invalidToken = 'invalid.token.here';
      
      expect(() => {
        AuthUtils.verifyAccessToken(invalidToken);
      }).toThrow('Invalid or expired access token');
    });

    it('should throw error for invalid refresh token', () => {
      const invalidToken = 'invalid.token.here';
      
      expect(() => {
        AuthUtils.verifyRefreshToken(invalidToken);
      }).toThrow('Invalid or expired refresh token');
    });
  });

  describe('Password Validation', () => {
    it('should validate a strong password', () => {
      const strongPassword = 'StrongPass123!';
      const result = AuthUtils.validatePassword(strongPassword);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject password that is too short', () => {
      const shortPassword = 'Short1!';
      const result = AuthUtils.validatePassword(shortPassword);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 8 characters long');
    });

    it('should reject password without lowercase letter', () => {
      const password = 'PASSWORD123!';
      const result = AuthUtils.validatePassword(password);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one lowercase letter');
    });

    it('should reject password without uppercase letter', () => {
      const password = 'password123!';
      const result = AuthUtils.validatePassword(password);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
    });

    it('should reject password without number', () => {
      const password = 'Password!';
      const result = AuthUtils.validatePassword(password);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one number');
    });

    it('should reject password without special character', () => {
      const password = 'Password123';
      const result = AuthUtils.validatePassword(password);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one special character');
    });

    it('should reject password with common patterns', () => {
      const commonPassword = 'password123';
      const result = AuthUtils.validatePassword(commonPassword);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password contains common patterns and is not secure');
    });

    it('should reject password that is too long', () => {
      const longPassword = 'A'.repeat(130) + '1!';
      const result = AuthUtils.validatePassword(longPassword);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be less than 128 characters long');
    });
  });

  describe('Email Validation', () => {
    it('should validate correct email formats', () => {
      const validEmails = [
        'test@example.com',
        'user.name@domain.co.uk',
        'user+tag@example.org',
        'user123@test-domain.com'
      ];

      validEmails.forEach(email => {
        expect(AuthUtils.validateEmail(email)).toBe(true);
      });
    });

    it('should reject invalid email formats', () => {
      const invalidEmails = [
        'invalid-email',
        '@example.com',
        'user@',
        'user..name@example.com',
        'user@.com',
        ''
      ];

      invalidEmails.forEach(email => {
        expect(AuthUtils.validateEmail(email)).toBe(false);
      });
    });

    it('should reject email that is too long', () => {
      const longEmail = 'a'.repeat(250) + '@example.com';
      expect(AuthUtils.validateEmail(longEmail)).toBe(false);
    });
  });

  describe('Input Sanitization', () => {
    it('should remove dangerous characters', () => {
      const dangerousInput = '<script>alert("xss")</script>Hello World';
      const sanitized = AuthUtils.sanitizeInput(dangerousInput);
      
      expect(sanitized).not.toContain('<');
      expect(sanitized).not.toContain('>');
      expect(sanitized).toContain('Hello World');
    });

    it('should trim whitespace', () => {
      const input = '  Hello World  ';
      const sanitized = AuthUtils.sanitizeInput(input);
      
      expect(sanitized).toBe('Hello World');
    });

    it('should limit input length', () => {
      const longInput = 'a'.repeat(1500);
      const sanitized = AuthUtils.sanitizeInput(longInput);
      
      expect(sanitized.length).toBe(1000);
    });
  });

  describe('Secure Token Generation', () => {
    it('should generate secure random token', () => {
      const token = AuthUtils.generateSecureToken();
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.length).toBe(64); // 32 bytes = 64 hex characters
    });

    it('should generate tokens of specified length', () => {
      const token = AuthUtils.generateSecureToken(16);
      
      expect(token.length).toBe(32); // 16 bytes = 32 hex characters
    });

    it('should generate different tokens each time', () => {
      const token1 = AuthUtils.generateSecureToken();
      const token2 = AuthUtils.generateSecureToken();
      
      expect(token1).not.toBe(token2);
    });
  });

  describe('Password Reset Token', () => {
    it('should generate password reset token', () => {
      const result = AuthUtils.generatePasswordResetToken();
      
      expect(result.token).toBeDefined();
      expect(result.hashedToken).toBeDefined();
      expect(result.expiresAt).toBeDefined();
      expect(result.expiresAt).toBeInstanceOf(Date);
      expect(result.token).not.toBe(result.hashedToken);
    });

    it('should verify correct password reset token', () => {
      const { token, hashedToken } = AuthUtils.generatePasswordResetToken();
      
      const isValid = AuthUtils.verifyPasswordResetToken(token, hashedToken);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password reset token', () => {
      const { hashedToken } = AuthUtils.generatePasswordResetToken();
      const wrongToken = 'wrong-token';
      
      const isValid = AuthUtils.verifyPasswordResetToken(wrongToken, hashedToken);
      expect(isValid).toBe(false);
    });
  });

  describe('Rate Limiting', () => {
    it('should not rate limit within normal usage', () => {
      const attempts = 3;
      const windowStart = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
      
      const isLimited = AuthUtils.isRateLimited(attempts, windowStart);
      expect(isLimited).toBe(false);
    });

    it('should rate limit when exceeding max attempts', () => {
      const attempts = 6;
      const windowStart = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
      
      const isLimited = AuthUtils.isRateLimited(attempts, windowStart);
      expect(isLimited).toBe(true);
    });

    it('should not rate limit when window has expired', () => {
      const attempts = 6;
      const windowStart = new Date(Date.now() - 20 * 60 * 1000); // 20 minutes ago
      
      const isLimited = AuthUtils.isRateLimited(attempts, windowStart);
      expect(isLimited).toBe(false);
    });
  });
});