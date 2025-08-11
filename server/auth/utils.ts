import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import validator from 'validator';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

export interface JWTPayload {
  userId: number;
  email?: string;
  phone?: string;
}

export interface GoogleUserInfo {
  googleId: string;
  email: string;
  fullName: string;
  profileImage?: string;
}

export class AuthUtils {
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  static async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  static generateToken(payload: JWTPayload): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }

  static verifyToken(token: string): JWTPayload {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  }

  static isValidEmail(email: string): boolean {
    return validator.isEmail(email);
  }

  static isValidPhone(phone: string): boolean {
    // Basic phone validation - you can customize this based on your requirements
    const phoneRegex = /^[+]?[\d\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone);
  }

  static async verifyGoogleToken(idToken: string): Promise<GoogleUserInfo> {
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new Error('Invalid Google token payload');
      }

      return {
        googleId: payload.sub,
        email: payload.email || '',
        fullName: payload.name || '',
        profileImage: payload.picture,
      };
    } catch (error) {
      throw new Error('Invalid Google token');
    }
  }

  static sanitizeUser(user: any) {
    // Remove sensitive fields before sending to client
    const { password, ...sanitizedUser } = user;
    return sanitizedUser;
  }
}