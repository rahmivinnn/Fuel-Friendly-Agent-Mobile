import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { authenticateToken, AuthenticatedRequest } from '../auth/middleware';
import { insertUserSettingsSchema } from '@shared/schema';

const router = Router();

// GET /api/settings - Get user settings
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    let settings = await storage.getUserSettings(req.userId!);
    
    // Create default settings if they don't exist
    if (!settings) {
      settings = await storage.createUserSettings({
        userId: req.userId!
      });
    }

    res.json({
      success: true,
      data: { settings }
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settings'
    });
  }
});

// PUT /api/settings - Update user settings
router.put('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validatedData = insertUserSettingsSchema.partial().parse(req.body);
    
    let settings = await storage.getUserSettings(req.userId!);
    
    if (!settings) {
      // Create new settings
      settings = await storage.createUserSettings({
        ...validatedData,
        userId: req.userId!
      });
    } else {
      // Update existing settings
      settings = await storage.updateUserSettings(req.userId!, validatedData);
    }

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: { settings }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Update settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings'
    });
  }
});

// PUT /api/settings/notifications - Update notification settings
router.put('/notifications', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { notificationSettings } = req.body;
    
    if (!notificationSettings || typeof notificationSettings !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Valid notification settings are required'
      });
    }

    const settings = await storage.updateUserSettings(req.userId!, {
      notificationSettings
    });

    res.json({
      success: true,
      message: 'Notification settings updated successfully',
      data: { settings }
    });
  } catch (error) {
    console.error('Update notification settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update notification settings'
    });
  }
});

// PUT /api/settings/location - Update default location
router.put('/location', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { address, latitude, longitude } = req.body;
    
    if (!address || typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'Address, latitude and longitude are required'
      });
    }

    const settings = await storage.updateUserSettings(req.userId!, {
      defaultDeliveryAddress: address,
      defaultLatitude: latitude.toString(),
      defaultLongitude: longitude.toString()
    });

    res.json({
      success: true,
      message: 'Default location updated successfully',
      data: { settings }
    });
  } catch (error) {
    console.error('Update location settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update location settings'
    });
  }
});

export default router;