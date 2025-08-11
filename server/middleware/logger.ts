import { Request, Response, NextFunction } from 'express';
import { performance } from 'perf_hooks';

interface LogEntry {
  timestamp: string;
  level?: string;
  message?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  responseTime?: string;
  userAgent?: string;
  ip?: string;
  userId?: number;
  error?: string;
  requestBody?: any;
  responseBody?: any;
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs = 1000; // Keep last 1000 logs in memory

  private formatTime(ms: number): string {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  }

  private getClientIp(req: Request): string {
    return (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
           req.connection.remoteAddress ||
           req.socket.remoteAddress ||
           'unknown';
  }

  log(level: 'info' | 'warn' | 'error', message: string, meta?: any): void {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...meta
    };

    // Console output dengan warna
    const colors = {
      info: '\x1b[36m',    // Cyan
      warn: '\x1b[33m',    // Yellow
      error: '\x1b[31m',   // Red
      reset: '\x1b[0m'
    };

    console.log(
      `${colors[level]}[${timestamp}] ${level.toUpperCase()}: ${message}${colors.reset}`,
      meta ? JSON.stringify(meta, null, 2) : ''
    );

    // Store in memory
    this.logs.unshift(logEntry as any);
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(0, this.maxLogs);
    }
  }

  info(message: string, meta?: any): void {
    this.log('info', message, meta);
  }

  warn(message: string, meta?: any): void {
    this.log('warn', message, meta);
  }

  error(message: string, meta?: any): void {
    this.log('error', message, meta);
  }

  // Request logging middleware
  requestLogger() {
    return (req: Request, res: Response, next: NextFunction) => {
      const start = performance.now();
      const ip = this.getClientIp(req);
      const userAgent = req.headers['user-agent'] || 'unknown';

      // Log incoming request
      this.info('📥 Incoming Request', {
        method: req.method,
        url: req.originalUrl,
        ip,
        userAgent,
        body: req.method === 'POST' || req.method === 'PUT' ? req.body : undefined
      });

      // Override res.json to log response
      const originalJson = res.json;
      res.json = function(data: any) {
        const duration = performance.now() - start;
        
        // Log outgoing response
        logger.info('📤 Outgoing Response', {
          method: req.method,
          url: req.originalUrl,
          statusCode: res.statusCode,
          responseTime: logger.formatTime(duration),
          ip,
          responseData: data
        });

        return originalJson.call(this, data);
      };

      next();
    };
  }

  // Get recent logs for admin dashboard
  getRecentLogs(limit: number = 100): LogEntry[] {
    return this.logs.slice(0, limit);
  }

  // System health metrics
  getSystemHealth() {
    const now = Date.now();
    const oneHour = 60 * 60 * 1000;
    
    const recentLogs = this.logs.filter(log => 
      new Date(log.timestamp).getTime() > now - oneHour
    );

    const errorCount = recentLogs.filter(log => log.level === 'error').length;
    const requestCount = recentLogs.filter(log => log.message?.includes('Incoming Request')).length;
    
    return {
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      requestsLastHour: requestCount,
      errorsLastHour: errorCount,
      errorRate: requestCount > 0 ? (errorCount / requestCount * 100).toFixed(2) + '%' : '0%',
      timestamp: new Date().toISOString()
    };
  }
}

export const logger = new Logger();