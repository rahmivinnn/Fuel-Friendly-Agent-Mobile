import express, { type Request, Response, NextFunction } from "express";
import cors from "cors";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

// Backend Services and Routes
import { securityHeaders, corsOptions, requestLogger, ipFilter, generalLimiter } from "./middleware/security";
import { sanitizeInput } from "./middleware/validation";
import { taskScheduler } from "./background/scheduler";
import adminRoutes from "./routes/adminRoutes";
import authRoutes from "./routes/authRoutes";
import customerRoutes from "./routes/customerRoutes";
import paymentRoutes from "./routes/paymentRoutes";
import fileRoutes from "./routes/fileRoutes";
import webhookRoutes from "./routes/webhookRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import analyticsRoutes from "./routes/analyticsRoutes";
import monitoringRoutes from "./routes/monitoringRoutes";
import inventoryRoutes from "./routes/inventoryRoutes";
import schedulingRoutes from "./routes/schedulingRoutes";
import locationRoutes from "./routes/locationRoutes";
import reportingRoutes from "./routes/reportingRoutes";

const app = express();

// PRODUCTION-READY BACKEND SETUP
console.log('Starting FuelFriend Backend Server...');

// Security & Request Processing Middleware
app.use(securityHeaders); // Security headers
app.use(cors(corsOptions)); // CORS with configuration
app.use(requestLogger); // Request logging
app.use(ipFilter); // IP filtering

// Rate Limiting
app.use('/api', generalLimiter);

// Request parsing with size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

// Input sanitization
app.use(sanitizeInput);

// Health Check Endpoints
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});
app.get('/health/ready', (req, res) => {
  res.json({ status: 'ready', timestamp: new Date().toISOString() });
});
app.get('/health/live', (req, res) => {
  res.json({ status: 'live', timestamp: new Date().toISOString() });
});

// Core API Routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/scheduling', schedulingRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/reporting', reportingRoutes);

// API Metrics endpoint
app.get('/api/metrics', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    }
  });
});

(async () => {
  console.log('Setting up API routes...');
  const server = await registerRoutes(app);
  
  // Frontend serving (MUST be before 404 handler)
  if (app.get("env") === "development") {
    console.log('Setting up development environment...');
    await setupVite(app, server);
  } else {
    console.log('Setting up production static serving...');
    serveStatic(app);
  }
  
  // Error handling
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  });

  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      message: 'Route not found'
    });
  });

  // Start Background Task Scheduler
  console.log('Starting background task scheduler...');
  taskScheduler.start();
  
  // Start Server
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    console.log('FuelFriend Backend Server Started Successfully!');
    console.log('Server Features Enabled:', {
      security: true,
      rateLimiting: true,
      healthChecks: true,
      backgroundTasks: true,
      adminDashboard: true,
      requestValidation: true,
      ipSecurity: true
    });
    
    // Legacy log for compatibility
    log(`serving on port ${port}`);
  });
  
  // Graceful shutdown handling
  process.on('SIGTERM', () => {
    logger.info('🛑 Received SIGTERM, shutting down gracefully...');
    taskScheduler.stop();
    server.close(() => {
      logger.info('✅ Server shutdown complete');
      process.exit(0);
    });
  });
  
  process.on('SIGINT', () => {
    logger.info('🛑 Received SIGINT, shutting down gracefully...');
    taskScheduler.stop();
    server.close(() => {
      logger.info('✅ Server shutdown complete');
      process.exit(0);
    });
  });
  
  // Handle unhandled promise rejections
  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Promise Rejection:', {
      reason: String(reason),
      promise: String(promise)
    });
  });
  
  // Handle uncaught exceptions
  process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', {
      error: error.message,
      stack: error.stack
    });
    // Exit process after logging
    process.exit(1);
  });
})();
