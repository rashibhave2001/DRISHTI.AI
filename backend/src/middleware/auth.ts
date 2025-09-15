import { Request, Response, NextFunction } from 'express';
import { AuthUtils } from '@/utils/auth';
import { AuthTokenPayload, UserRole } from '@/types/auth';
import { logger } from '@/utils/logger';

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

/**
 * Middleware to authenticate JWT tokens
 */
export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      res.status(401).json({
        success: false,
        message: 'Access token is required'
      });
      return;
    }

    const token = authHeader.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : authHeader;

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token is required'
      });
      return;
    }

    // Verify token
    const payload = AuthUtils.verifyAccessToken(token);
    
    // Add user info to request
    req.user = payload;
    
    next();
  } catch (error) {
    logger.error('Authentication failed:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid or expired access token'
    });
  }
};

/**
 * Middleware to authorize specific roles
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn(`Unauthorized access attempt by user ${req.user.userId} with role ${req.user.role}`);
      res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
      return;
    }

    next();
  };
};

/**
 * Middleware to check if user is active (requires database check)
 */
export const requireActiveUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
    return;
  }

  try {
    // This would typically check the database for user status
    // For now, we'll assume the token is valid means user is active
    // In a real implementation, you might want to add a database check here
    next();
  } catch (error) {
    logger.error('User status check failed:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify user status'
    });
  }
};

/**
 * Middleware for optional authentication (doesn't fail if no token)
 */
export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader) {
      const token = authHeader.startsWith('Bearer ') 
        ? authHeader.substring(7) 
        : authHeader;

      if (token) {
        try {
          const payload = AuthUtils.verifyAccessToken(token);
          req.user = payload;
        } catch (error) {
          // Token is invalid, but we don't fail the request
          logger.debug('Optional auth failed, continuing without user:', error);
        }
      }
    }
    
    next();
  } catch (error) {
    // Don't fail the request for optional auth
    logger.debug('Optional authentication error:', error);
    next();
  }
};

/**
 * Middleware to validate request body against common injection attacks
 */
export const validateInput = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // Sanitize string inputs in request body
    if (req.body && typeof req.body === 'object') {
      const sanitizeObject = (obj: any): any => {
        if (typeof obj === 'string') {
          return AuthUtils.sanitizeInput(obj);
        } else if (Array.isArray(obj)) {
          return obj.map(sanitizeObject);
        } else if (obj && typeof obj === 'object') {
          const sanitized: any = {};
          for (const [key, value] of Object.entries(obj)) {
            sanitized[key] = sanitizeObject(value);
          }
          return sanitized;
        }
        return obj;
      };

      req.body = sanitizeObject(req.body);
    }

    next();
  } catch (error) {
    logger.error('Input validation failed:', error);
    res.status(400).json({
      success: false,
      message: 'Invalid input data'
    });
  }
};

/**
 * Rate limiting middleware (basic implementation)
 */
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export const rateLimit = (maxRequests: number = 100, windowMs: number = 15 * 60 * 1000) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const identifier = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    
    // Clean up expired entries
    for (const [key, value] of rateLimitStore.entries()) {
      if (now > value.resetTime) {
        rateLimitStore.delete(key);
      }
    }
    
    const current = rateLimitStore.get(identifier);
    
    if (!current) {
      rateLimitStore.set(identifier, {
        count: 1,
        resetTime: now + windowMs
      });
      next();
      return;
    }
    
    if (now > current.resetTime) {
      rateLimitStore.set(identifier, {
        count: 1,
        resetTime: now + windowMs
      });
      next();
      return;
    }
    
    if (current.count >= maxRequests) {
      res.status(429).json({
        success: false,
        message: 'Too many requests, please try again later',
        retryAfter: Math.ceil((current.resetTime - now) / 1000)
      });
      return;
    }
    
    current.count++;
    next();
  };
};

/**
 * Middleware to log authentication events
 */
export const logAuthEvents = (req: Request, res: Response, next: NextFunction): void => {
  const originalSend = res.send;
  
  res.send = function(data: any) {
    // Log successful authentication
    if (res.statusCode === 200 && req.path.includes('/auth/')) {
      logger.info(`Authentication event: ${req.method} ${req.path} - Success`, {
        userId: req.user?.userId,
        userAgent: req.headers['user-agent'],
        ip: req.ip
      });
    }
    
    // Log failed authentication
    if (res.statusCode === 401 || res.statusCode === 403) {
      logger.warn(`Authentication event: ${req.method} ${req.path} - Failed`, {
        statusCode: res.statusCode,
        userAgent: req.headers['user-agent'],
        ip: req.ip
      });
    }
    
    return originalSend.call(this, data);
  };
  
  next();
};