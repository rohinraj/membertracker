import { verifyToken } from '../utils/jwt.js';

/**
 * Middleware to verify JWT token from Authorization header
 * Attaches decoded user info to req.user
 */
export function authenticate(req, res, next) {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({
        error: 'No authorization header provided',
        message: 'Authentication required',
      });
    }

    // Check if header follows "Bearer <token>" format
    const parts = authHeader.split(' ');
    
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({
        error: 'Invalid authorization header format',
        message: 'Format should be: Bearer <token>',
      });
    }

    const token = parts[1];

    // Verify token
    const decoded = verifyToken(token);

    // Attach user info to request object
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      orgId: decoded.orgId,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      error: 'Authentication failed',
      message: error.message,
    });
  }
}

/**
 * Optional authentication middleware
 * Attaches user info if token is present, but doesn't fail if missing
 */
export function optionalAuthenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader) {
      const parts = authHeader.split(' ');
      
      if (parts.length === 2 && parts[0] === 'Bearer') {
        const token = parts[1];
        const decoded = verifyToken(token);
        
        req.user = {
          userId: decoded.userId,
          email: decoded.email,
          role: decoded.role,
          orgId: decoded.orgId,
        };
      }
    }
    
    next();
  } catch (error) {
    // Don't fail, just proceed without user info
    next();
  }
}
