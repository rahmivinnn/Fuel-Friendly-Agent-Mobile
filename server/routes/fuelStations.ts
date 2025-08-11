import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { authenticateToken, AuthenticatedRequest } from '../auth/middleware';
import { insertFuelStationSchema } from '@shared/schema';

const router = Router();

// GET /api/fuel-stations - Search and filter fuel stations
router.get('/', async (req: Request, res: Response) => {
  try {
    const { country, latitude, longitude, radius, search } = req.query;
    
    let stations;
    
    if (search && typeof search === 'string') {
      stations = await storage.searchFuelStations(search, country as string);
    } else {
      stations = await storage.getFuelStations(
        country as string,
        latitude ? parseFloat(latitude as string) : undefined,
        longitude ? parseFloat(longitude as string) : undefined,
        radius ? parseInt(radius as string) : undefined
      );
    }

    res.json({
      success: true,
      data: { stations }
    });
  } catch (error) {
    console.error('Get fuel stations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch fuel stations'
    });
  }
});

// GET /api/fuel-stations/:id - Get specific fuel station
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const station = await storage.getFuelStation(req.params.id);
    
    if (!station) {
      return res.status(404).json({
        success: false,
        message: 'Fuel station not found'
      });
    }

    res.json({
      success: true,
      data: { station }
    });
  } catch (error) {
    console.error('Get fuel station error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch fuel station'
    });
  }
});

// POST /api/fuel-stations - Create new fuel station (admin only)
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validatedData = insertFuelStationSchema.parse(req.body);
    
    const station = await storage.createFuelStation(validatedData);

    res.status(201).json({
      success: true,
      message: 'Fuel station created successfully',
      data: { station }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Create fuel station error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create fuel station'
    });
  }
});

// GET /api/fuel-stations/:id/reviews - Get station reviews
router.get('/:id/reviews', async (req: Request, res: Response) => {
  try {
    const reviews = await storage.getStationReviews(req.params.id);

    res.json({
      success: true,
      data: { reviews }
    });
  } catch (error) {
    console.error('Get station reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch station reviews'
    });
  }
});

export default router;