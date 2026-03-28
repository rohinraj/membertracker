import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRY = process.env.JWT_EXPIRY || '24h';

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined in environment variables');
}

/**
 * Generate a JWT token for a user
 * @param {Object} payload - User data to encode in token
 * @param {number} payload.userId - User ID
 * @param {string} payload.email - User email
 * @param {string} payload.role - User role (Admin, OrgLead, TeamCaptain, Member)
 * @param {number} payload.orgId - Organization ID
 * @returns {string} JWT token
 */
export function signToken(payload) {
  const { userId, email, role, orgId } = payload;
  
  return jwt.sign(
    {
      userId,
      email,
      role,
      orgId,
    },
    JWT_SECRET,
    {
      expiresIn: JWT_EXPIRY,
      issuer: 'membertracker',
    }
  );
}

/**
 * Verify and decode a JWT token
 * @param {string} token - JWT token to verify
 * @returns {Object} Decoded token payload
 * @throws {Error} If token is invalid or expired
 */
export function verifyToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      issuer: 'membertracker',
    });
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token has expired');
    } else if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid token');
    } else {
      throw new Error('Token verification failed');
    }
  }
}

/**
 * Decode a token without verification (use with caution)
 * @param {string} token - JWT token to decode
 * @returns {Object|null} Decoded token payload or null if invalid
 */
export function decodeToken(token) {
  try {
    return jwt.decode(token);
  } catch (error) {
    return null;
  }
}
