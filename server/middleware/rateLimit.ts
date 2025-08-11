import { Request, Response, NextFunction } from 'express';
import { RateLimitError } from './errorHandler';
import { logger } from './logger';

interface RateLimitConfig {
  windowMs: number;
  max: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

class RateLimiter {
  private store: RateLimitStore = {};
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = {
      keyGenerator: (req) => req.ip || 'unknown',
      message: 'Too many requests',
      skipSuccessfulRequests: false,
      skipFailedRequests: false,
      ...config
    };

    // Cleanup expired entries every minute
    setInterval(() => this.cleanup(), 60 * 1000);
  }

  private cleanup(): void {
    const now = Date.now();
    for (const key in this.store) {
      if (this.store[key].resetTime <= now) {
        delete this.store[key];
      }
    }
  }

  private getKey(req: Request): string {
    return this.config.keyGenerator!(req);
  }

  middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const key = this.getKey(req);
      const now = Date.now();

      // Initialize or reset if window expired
      if (!this.store[key] || this.store[key].resetTime <= now) {
        this.store[key] = {
          count: 0,
          resetTime: now + this.config.windowMs
        };
      }

      const record = this.store[key];

      // Check if limit exceeded
      if (record.count >= this.config.max) {
        logger.warn('🚫 Rate limit exceeded', {
          ip: req.ip,
          key,
          count: record.count,
          max: this.config.max,
          resetTime: new Date(record.resetTime).toISOString()
        });

        const error = new RateLimitError(this.config.message);
        return next(error);
      }

      // Increment counter
      record.count++;

      // Add rate limit headers
      res.set({
        'X-RateLimit-Limit': this.config.max.toString(),
        'X-RateLimit-Remaining': (this.config.max - record.count).toString(),
        'X-RateLimit-Reset': new Date(record.resetTime).toISOString(),
        'X-RateLimit-Window': this.config.windowMs.toString()
      });

      // Log high usage
      if (record.count > this.config.max * 0.8) {
        logger.warn('⚠️ High rate limit usage', {
          ip: req.ip,
          key,
          count: record.count,
          max: this.config.max,
          usage: `${((record.count / this.config.max) * 100).toFixed(1)}%`
        });
      }

      next();
    };
  }

  // Get current stats
  getStats() {
    const now = Date.now();
    const activeKeys = Object.keys(this.store).filter(
      key => this.store[key].resetTime > now
    );

    return {
      activeClients: activeKeys.length,
      totalRequests: activeKeys.reduce((sum, key) => sum + this.store[key].count, 0),
      averageUsage: activeKeys.length > 0 
        ? (activeKeys.reduce((sum, key) => sum + (this.store[key].count / this.config.max), 0) / activeKeys.length * 100).toFixed(1) + '%'
        : '0%'
    };
  }
}

// Pre-configured rate limiters
export const createRateLimit = (config: RateLimitConfig) => new RateLimiter(config);

// Common rate limiters
export const generalLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // 1000 requests per 15 minutes
  message: 'Too many requests from this IP, please try again later'
});

export const authLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 login attempts per 15 minutes
  message: 'Too many authentication attempts, please try again later',
  keyGenerator: (req) => `auth:${req.ip}:${req.body?.email || req.body?.phone || 'unknown'}`
});

export const apiLimit = createRateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 API calls per minute
  message: 'API rate limit exceeded, please slow down your requests'
});

export const uploadLimit = createRateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // 50 uploads per hour
  message: 'Upload rate limit exceeded, please try again later'
});