import { Request, Response, NextFunction } from 'express';
import { AuthUtils } from './utils';
import { storage } from '../storage';

export interface AuthenticatedRequest extends Request {
  user?: any;
  userId?: number;
}

export const authenticateToken = async (
  req: AuthenticatedRequest, 
  res: Response, 
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access token required' 
    });
  }

  try {
    const decoded = AuthUtils.verifyToken(token);
    const user = await storage.getUser(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    req.user = AuthUtils.sanitizeUser(user);
    req.userId = user.id;
    next();
  } catch (error) {
    return res.status(403).json({ 
      success: false, 
      message: 'Invalid or expired token' 
    });
  }
};

export const optionalAuth = async (
  req: AuthenticatedRequest, 
  res: Response, 
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    try {
      const decoded = AuthUtils.verifyToken(token);
      const user = await storage.getUser(decoded.userId);
      
      if (user) {
        req.user = AuthUtils.sanitizeUser(user);
        req.userId = user.id;
      }
    } catch (error) {
      // Optional auth - ignore errors
    }
  }

  next();
};