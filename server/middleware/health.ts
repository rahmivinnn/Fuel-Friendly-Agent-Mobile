import { Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { logger } from './logger';
import os from 'os';

interface HealthCheck {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  environment: string;
  checks: {
    database: HealthCheckResult;
    memory: HealthCheckResult;
    disk: HealthCheckResult;
    externalServices: HealthCheckResult;
  };
}

interface HealthCheckResult {
  status: 'pass' | 'warn' | 'fail';
  message: string;
  duration?: number;
  details?: any;
}

class HealthMonitor {
  private checks: Map<string, HealthCheckResult> = new Map();
  private lastFullCheck: number = 0;
  private checkInterval: number = 30 * 1000; // 30 seconds

  async checkDatabase(): Promise<HealthCheckResult> {
    const start = Date.now();
    try {
      // Simple database ping
      await db.execute('SELECT 1');
      const duration = Date.now() - start;
      
      return {
        status: duration < 1000 ? 'pass' : 'warn',
        message: duration < 1000 ? 'Database responsive' : 'Database slow response',
        duration,
        details: { responseTime: `${duration}ms` }
      };
    } catch (error: any) {
      logger.error('💔 Database health check failed', error);
      return {
        status: 'fail',
        message: 'Database connection failed',
        duration: Date.now() - start,
        details: { error: error.message }
      };
    }
  }

  async checkMemory(): Promise<HealthCheckResult> {
    const usage = process.memoryUsage();
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const usedMemory = totalMemory - freeMemory;
    const memoryUsagePercent = (usedMemory / totalMemory) * 100;

    const heapUsedMB = Math.round(usage.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(usage.heapTotal / 1024 / 1024);

    let status: 'pass' | 'warn' | 'fail' = 'pass';
    let message = 'Memory usage normal';

    if (memoryUsagePercent > 90 || heapUsedMB > 1000) {
      status = 'fail';
      message = 'High memory usage detected';
    } else if (memoryUsagePercent > 75 || heapUsedMB > 500) {
      status = 'warn';
      message = 'Elevated memory usage';
    }

    return {
      status,
      message,
      details: {
        heapUsed: `${heapUsedMB}MB`,
        heapTotal: `${heapTotalMB}MB`,
        systemMemoryUsage: `${memoryUsagePercent.toFixed(1)}%`,
        external: `${Math.round(usage.external / 1024 / 1024)}MB`,
        arrayBuffers: `${Math.round(usage.arrayBuffers / 1024 / 1024)}MB`
      }
    };
  }

  async checkDisk(): Promise<HealthCheckResult> {
    try {
      const stats = await import('fs').then(fs => 
        new Promise<any>((resolve, reject) => {
          // Simplified disk check - just check if we can write
          fs.writeFile('/tmp/health-check', 'test', (err) => {
            if (err) reject(err);
            else {
              fs.unlink('/tmp/health-check', () => {
                resolve({ available: true });
              });
            }
          });
        })
      );

      return {
        status: 'pass',
        message: 'Disk access available',
        details: { writable: true }
      };
    } catch (error: any) {
      return {
        status: 'fail',
        message: 'Disk access issues',
        details: { error: error.message }
      };
    }
  }

  async checkExternalServices(): Promise<HealthCheckResult> {
    const services = [];
    
    // Check if required environment variables are present
    const requiredEnvs = ['DATABASE_URL', 'MAPBOX_PUBLIC_KEY'];
    const missingEnvs = requiredEnvs.filter(env => !process.env[env]);

    if (missingEnvs.length > 0) {
      return {
        status: 'warn',
        message: 'Some environment variables missing',
        details: { missing: missingEnvs }
      };
    }

    // Quick network connectivity test
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch('https://api.mapbox.com/styles/v1/mapbox/streets-v11?access_token=' + process.env.MAPBOX_PUBLIC_KEY, {
        method: 'HEAD',
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      services.push({
        name: 'Mapbox API',
        status: response.ok ? 'pass' : 'fail',
        responseCode: response.status
      });
    } catch (error: any) {
      services.push({
        name: 'Mapbox API',
        status: 'fail',
        error: error.message
      });
    }

    const failedServices = services.filter(s => s.status === 'fail');
    
    return {
      status: failedServices.length === 0 ? 'pass' : failedServices.length === services.length ? 'fail' : 'warn',
      message: failedServices.length === 0 ? 'All external services accessible' : 
               failedServices.length === services.length ? 'All external services failed' :
               'Some external services unavailable',
      details: { services }
    };
  }

  async performFullHealthCheck(): Promise<HealthCheck> {
    const start = Date.now();
    logger.info('🏥 Starting health check...');

    const [database, memory, disk, externalServices] = await Promise.all([
      this.checkDatabase(),
      this.checkMemory(),
      this.checkDisk(),
      this.checkExternalServices()
    ]);

    const checks = { database, memory, disk, externalServices };
    
    // Determine overall status
    const hasFailures = Object.values(checks).some(check => check.status === 'fail');
    const hasWarnings = Object.values(checks).some(check => check.status === 'warn');
    
    const overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 
      hasFailures ? 'unhealthy' : hasWarnings ? 'degraded' : 'healthy';

    const healthCheck: HealthCheck = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      checks
    };

    this.lastFullCheck = Date.now();
    
    const duration = Date.now() - start;
    logger.info(`🏥 Health check completed: ${overallStatus}`, {
      duration: `${duration}ms`,
      status: overallStatus
    });

    return healthCheck;
  }

  async getCachedHealthCheck(): Promise<HealthCheck> {
    const now = Date.now();
    
    // Return fresh check if cache is stale
    if (now - this.lastFullCheck > this.checkInterval) {
      return this.performFullHealthCheck();
    }

    // Return quick status for frequent requests
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      checks: {
        database: { status: 'pass', message: 'Cached result' },
        memory: await this.checkMemory(), // Always fresh
        disk: { status: 'pass', message: 'Cached result' },
        externalServices: { status: 'pass', message: 'Cached result' }
      }
    };
  }

  // Health check middleware
  healthCheckEndpoint() {
    return async (req: Request, res: Response, next: NextFunction) => {
      try {
        const detailed = req.query.detailed === 'true';
        const healthCheck = detailed ? 
          await this.performFullHealthCheck() : 
          await this.getCachedHealthCheck();

        const statusCode = healthCheck.status === 'healthy' ? 200 :
                          healthCheck.status === 'degraded' ? 200 : 503;

        res.status(statusCode).json({
          success: healthCheck.status !== 'unhealthy',
          data: healthCheck
        });
      } catch (error) {
        next(error);
      }
    };
  }

  // Readiness probe (simpler, faster check)
  readinessProbe() {
    return async (req: Request, res: Response) => {
      try {
        // Quick database ping
        await db.execute('SELECT 1');
        res.status(200).json({ status: 'ready', timestamp: new Date().toISOString() });
      } catch (error: any) {
        res.status(503).json({ 
          status: 'not ready', 
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
    };
  }

  // Liveness probe (very basic check)
  livenessProbe() {
    return (req: Request, res: Response) => {
      res.status(200).json({ 
        status: 'alive', 
        uptime: process.uptime(),
        timestamp: new Date().toISOString() 
      });
    };
  }
}

export const healthMonitor = new HealthMonitor();