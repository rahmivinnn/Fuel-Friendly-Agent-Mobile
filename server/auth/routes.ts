import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { 
  loginSchema, 
  registerSchema, 
  googleLoginSchema,
  forgotPasswordSchema,
  verifyResetCodeSchema,
  resetPasswordSchema,
  type LoginRequest,
  type RegisterRequest,
  type GoogleLoginRequest,
  type ForgotPasswordRequest,
  type VerifyResetCodeRequest,
  type ResetPasswordRequest
} from '@shared/schema';
import { AuthUtils } from './utils';
import { authenticateToken, AuthenticatedRequest } from './middleware';
import { storage } from '../storage';
import { EmailService } from '../utils/emailService';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const validatedData = registerSchema.parse(req.body) as RegisterRequest;
    
    // Check if user already exists
    let existingUser = null;
    if (validatedData.email) {
      existingUser = await storage.getUserByEmail(validatedData.email);
    }
    if (!existingUser && validatedData.phone) {
      existingUser = await storage.getUserByPhone(validatedData.phone);
    }
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email or phone number'
      });
    }

    // Hash password
    const hashedPassword = await AuthUtils.hashPassword(validatedData.password);

    // Create user
    const newUser = await storage.createUser({
      fullName: validatedData.fullName,
      email: validatedData.email || null,
      phone: validatedData.phone || null,
      password: hashedPassword,
      isEmailVerified: false,
      isPhoneVerified: false,
    });

    // Generate token
    const token = AuthUtils.generateToken({
      userId: newUser.id,
      email: newUser.email || undefined,
      phone: newUser.phone || undefined,
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: AuthUtils.sanitizeUser(newUser),
        token,
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const validatedData = loginSchema.parse(req.body) as LoginRequest;
    
    // Find user by email or phone
    const user = await storage.getUserByEmailOrPhone(validatedData.identifier);
    
    if (!user || !user.password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Verify password
    const isPasswordValid = await AuthUtils.comparePassword(
      validatedData.password, 
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = AuthUtils.generateToken({
      userId: user.id,
      email: user.email || undefined,
      phone: user.phone || undefined,
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: AuthUtils.sanitizeUser(user),
        token,
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/auth/google-login
router.post('/google-login', async (req: Request, res: Response) => {
  try {
    const validatedData = googleLoginSchema.parse(req.body) as GoogleLoginRequest;
    
    // Verify Google token
    const googleUserInfo = await AuthUtils.verifyGoogleToken(validatedData.idToken);
    
    // Check if user exists with this Google ID
    let user = await storage.getUserByGoogleId(googleUserInfo.googleId);
    
    if (!user) {
      // Check if user exists with this email
      user = await storage.getUserByEmail(googleUserInfo.email);
      
      if (user) {
        // Link Google account to existing user
        user = await storage.updateUser(user.id, {
          googleId: googleUserInfo.googleId,
          profileImage: googleUserInfo.profileImage,
        });
      } else {
        // Create new user
        user = await storage.createUser({
          fullName: googleUserInfo.fullName,
          email: googleUserInfo.email,
          googleId: googleUserInfo.googleId,
          profileImage: googleUserInfo.profileImage,
          isEmailVerified: true, // Google accounts are considered verified
        });
      }
    }

    if (!user) {
      throw new Error('Failed to create or update user');
    }

    // Generate token
    const token = AuthUtils.generateToken({
      userId: user.id,
      email: user.email || undefined,
      phone: user.phone || undefined,
    });

    res.json({
      success: true,
      message: 'Google login successful',
      data: {
        user: AuthUtils.sanitizeUser(user),
        token,
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Google login error:', error);
    res.status(500).json({
      success: false,
      message: 'Google authentication failed'
    });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await storage.getUser(req.userId!);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: {
        user: AuthUtils.sanitizeUser(user)
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const validatedData = forgotPasswordSchema.parse(req.body) as ForgotPasswordRequest;
    
    // Check if user exists
    const user = await storage.getUserByEmailOrPhone(validatedData.identifier);
    
    
    if (!user) {
      // Don't reveal if user exists or not for security
      return res.json({
        success: true,
        message: 'If the email/phone exists, a reset code has been sent'
      });
    }
    

    // Generate 4-digit reset code
    const resetCode = Math.floor(1000 + Math.random() * 9000).toString();
    
    // Save reset code to database
    await storage.createPasswordReset(
      user.email, 
      user.phone, 
      resetCode
    );

    // Send email if user has email
    let emailSent = false;
    if (user.email) {
      console.log(`🚀 Attempting to send reset email to ${user.email}...`);
      emailSent = await EmailService.sendPasswordResetEmail(user.email, resetCode);
      console.log(`📧 Email delivery status: ${emailSent ? 'SUCCESS' : 'FAILED'} for ${user.email}`);
    }

    // Log for debugging
    console.log(`Reset code generated: ${resetCode} | Email sent: ${emailSent}`);
    
    res.json({
      success: true,
      message: emailSent ? 'Reset code sent to your email' : 'Reset code generated successfully'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/auth/verify-reset-code
router.post('/verify-reset-code', async (req: Request, res: Response) => {
  try {
    const validatedData = verifyResetCodeSchema.parse(req.body) as VerifyResetCodeRequest;
    
    const isValid = await storage.verifyResetCode(
      validatedData.identifier, 
      validatedData.code
    );
    
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset code'
      });
    }

    res.json({
      success: true,
      message: 'Reset code verified successfully'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Verify reset code error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const validatedData = resetPasswordSchema.parse(req.body) as ResetPasswordRequest;
    
    // Hash the new password
    const hashedPassword = await AuthUtils.hashPassword(validatedData.newPassword);
    
    const success = await storage.resetPassword(
      validatedData.identifier,
      validatedData.code,
      hashedPassword
    );
    
    if (!success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset code'
      });
    }

    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/auth/logout (optional - just for completeness)
router.post('/logout', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  // With JWT, logout is handled on the client side by removing the token
  // This endpoint is just for consistency and could be used for token blacklisting if needed
  res.json({
    success: true,
    message: 'Logout successful'
  });
});

export default router;