import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { authenticateToken, AuthenticatedRequest } from '../auth/middleware';
import { insertDriverSchema } from '@shared/schema';

const router = Router();

// GET /api/drivers - Get drivers by country
router.get('/', async (req: Request, res: Response) => {
  try {
    const { country } = req.query;
    
    if (!country || typeof country !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Country parameter is required'
      });
    }

    const drivers = await storage.getDriversByCountry(country);

    res.json({
      success: true,
      data: { drivers }
    });
  } catch (error) {
    console.error('Get drivers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch drivers'
    });
  }
});

// GET /api/drivers/:id - Get specific driver
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const driver = await storage.getDriver(req.params.id);
    
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }

    // Get driver reviews
    const reviews = await storage.getDriverReviews(req.params.id);

    res.json({
      success: true,
      data: { driver, reviews }
    });
  } catch (error) {
    console.error('Get driver error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch driver'
    });
  }
});

// POST /api/drivers - Create new driver (admin only)
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validatedData = insertDriverSchema.parse(req.body);
    
    const driver = await storage.createDriver(validatedData);

    res.status(201).json({
      success: true,
      message: 'Driver created successfully',
      data: { driver }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Create driver error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create driver'
    });
  }
});

// PUT /api/drivers/:id/location - Update driver location
router.put('/:id/location', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { latitude, longitude } = req.body;
    
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'Valid latitude and longitude are required'
      });
    }

    await storage.updateDriverLocation(req.params.id, latitude, longitude);

    res.json({
      success: true,
      message: 'Driver location updated successfully'
    });
  } catch (error) {
    console.error('Update driver location error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update driver location'
    });
  }
});

// GET /api/drivers/:id/reviews - Get driver reviews
router.get('/:id/reviews', async (req: Request, res: Response) => {
  try {
    const reviews = await storage.getDriverReviews(req.params.id);

    res.json({
      success: true,
      data: { reviews }
    });
  } catch (error) {
    console.error('Get driver reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch driver reviews'
    });
  }
});

export default router;