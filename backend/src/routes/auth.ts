import { Router } from 'express';
import { Pool } from 'pg';
import { AuthController } from '@/controllers/AuthController';
import { 
  authenticate, 
  authorize, 
  validateInput, 
  rateLimit, 
  logAuthEvents 
} from '@/middleware/auth';

export function createAuthRoutes(db: Pool): Router {
  const router = Router();
  const authController = new AuthController(db);

  // Apply middleware to all auth routes
  router.use(logAuthEvents);
  router.use(validateInput);

  // Public routes (no authentication required)
  router.post('/register', 
    rateLimit(5, 15 * 60 * 1000), // 5 requests per 15 minutes
    authController.register
  );

  router.post('/login', 
    rateLimit(10, 15 * 60 * 1000), // 10 requests per 15 minutes
    authController.login
  );

  router.post('/refresh-token', 
    rateLimit(20, 15 * 60 * 1000), // 20 requests per 15 minutes
    authController.refreshToken
  );

  // Protected routes (authentication required)
  router.get('/profile', 
    authenticate, 
    authController.getProfile
  );

  router.put('/profile', 
    authenticate, 
    rateLimit(10, 15 * 60 * 1000), // 10 requests per 15 minutes
    authController.updateProfile
  );

  router.post('/change-password', 
    authenticate, 
    rateLimit(5, 15 * 60 * 1000), // 5 requests per 15 minutes
    authController.changePassword
  );

  router.post('/logout', 
    authenticate, 
    authController.logout
  );

  router.post('/deactivate', 
    authenticate, 
    rateLimit(2, 60 * 60 * 1000), // 2 requests per hour
    authController.deactivateAccount
  );

  router.get('/validate-token', 
    authenticate, 
    authController.validateToken
  );

  // Admin-only routes (for future use)
  router.get('/users', 
    authenticate, 
    authorize('admin'), 
    (req, res) => {
      res.status(501).json({
        success: false,
        message: 'Not implemented yet'
      });
    }
  );

  return router;
}