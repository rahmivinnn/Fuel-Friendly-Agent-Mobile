import { logger } from '../middleware/logger';
import { storage } from '../storage';

interface ScheduledTask {
  id: string;
  name: string;
  cronPattern: string;
  lastRun?: Date;
  nextRun?: Date;
  isRunning: boolean;
  enabled: boolean;
  runCount: number;
  errorCount: number;
  lastError?: string;
}

interface TaskFunction {
  (): Promise<void>;
}

class TaskScheduler {
  private tasks: Map<string, ScheduledTask & { fn: TaskFunction }> = new Map();
  private intervals: Map<string, NodeJS.Timeout> = new Map();
  private running: boolean = false;

  constructor() {
    this.setupDefaultTasks();
  }

  // Add a scheduled task
  addTask(
    id: string, 
    name: string, 
    intervalMs: number, 
    taskFunction: TaskFunction,
    enabled: boolean = true
  ) {
    const task: ScheduledTask & { fn: TaskFunction } = {
      id,
      name,
      cronPattern: `every ${intervalMs}ms`,
      isRunning: false,
      enabled,
      runCount: 0,
      errorCount: 0,
      fn: taskFunction
    };

    this.tasks.set(id, task);

    if (enabled) {
      this.scheduleTask(id, intervalMs);
    }

    logger.info(`📅 Task scheduled: ${name}`, {
      id,
      interval: intervalMs,
      enabled
    });
  }

  private scheduleTask(id: string, intervalMs: number) {
    // Clear existing interval if any
    const existingInterval = this.intervals.get(id);
    if (existingInterval) {
      clearInterval(existingInterval);
    }

    const interval = setInterval(async () => {
      await this.runTask(id);
    }, intervalMs);

    this.intervals.set(id, interval);
  }

  private async runTask(id: string) {
    const task = this.tasks.get(id);
    if (!task || !task.enabled || task.isRunning) {
      return;
    }

    task.isRunning = true;
    task.lastRun = new Date();
    const startTime = Date.now();

    logger.info(`🔄 Running scheduled task: ${task.name}`, { id });

    try {
      await task.fn();
      task.runCount++;
      const duration = Date.now() - startTime;
      
      logger.info(`✅ Task completed: ${task.name}`, {
        id,
        duration: `${duration}ms`,
        runCount: task.runCount
      });
    } catch (error: any) {
      task.errorCount++;
      task.lastError = error.message;
      
      logger.error(`❌ Task failed: ${task.name}`, {
        id,
        error: error.message,
        errorCount: task.errorCount,
        runCount: task.runCount
      });
    } finally {
      task.isRunning = false;
    }
  }

  // Setup default background tasks
  private setupDefaultTasks() {
    // Clean old logs task
    this.addTask(
      'cleanup-logs',
      'Clean Old Logs',
      6 * 60 * 60 * 1000, // Every 6 hours
      async () => {
        logger.info('🧹 Starting log cleanup...');
        // This would implement log cleanup logic
        // For now, just log the action
        logger.info('🧹 Log cleanup completed');
      }
    );

    // Update driver locations (simulate real-time updates)
    this.addTask(
      'update-driver-locations',
      'Update Driver Locations',
      5 * 60 * 1000, // Every 5 minutes
      async () => {
        try {
          // Get all active drivers and simulate location updates
          const drivers = await storage.getDriversByCountry('Indonesia');
          
          for (const driver of drivers.slice(0, 5)) { // Update first 5 drivers
            // Simulate small location changes
            const latChange = (Math.random() - 0.5) * 0.01; // ±0.005 degrees
            const lngChange = (Math.random() - 0.5) * 0.01;
            
            const newLat = parseFloat(driver.currentLatitude || '0') + latChange;
            const newLng = parseFloat(driver.currentLongitude || '0') + lngChange;
            
            await storage.updateDriverLocation(driver.id, newLat, newLng);
          }
          
          logger.info(`🚗 Updated locations for ${Math.min(drivers.length, 5)} drivers`);
        } catch (error: any) {
          logger.error('❌ Driver location update failed', error);
        }
      }
    );

    // Database health check
    this.addTask(
      'db-health-check',
      'Database Health Check',
      10 * 60 * 1000, // Every 10 minutes
      async () => {
        try {
          // Simple database connectivity test
          await storage.getUser(1);
          logger.info('💗 Database health check passed');
        } catch (error: any) {
          logger.error('💔 Database health check failed', error);
        }
      }
    );

    // Order status updates (simulate delivery progress)
    this.addTask(
      'update-order-status',
      'Update Order Status',
      2 * 60 * 1000, // Every 2 minutes
      async () => {
        try {
          // This would implement real order status updates
          // For demo, just log that we're checking
          logger.info('📦 Checking order status updates...');
        } catch (error: any) {
          logger.error('❌ Order status update failed', error);
        }
      }
    );

    // Generate system metrics
    this.addTask(
      'system-metrics',
      'Collect System Metrics',
      1 * 60 * 1000, // Every 1 minute
      async () => {
        const metrics = {
          memory: process.memoryUsage(),
          uptime: process.uptime(),
          cpu: process.cpuUsage(),
          timestamp: new Date().toISOString()
        };
        
        // In a real app, this would store metrics in a time-series database
        logger.info('📊 System metrics collected', {
          memoryMB: Math.round(metrics.memory.heapUsed / 1024 / 1024),
          uptimeMinutes: Math.round(metrics.uptime / 60)
        });
      }
    );
  }

  start() {
    if (this.running) {
      logger.warn('⚠️ Task scheduler already running');
      return;
    }

    this.running = true;
    logger.info('🚀 Task scheduler started', {
      taskCount: this.tasks.size,
      enabledTasks: Array.from(this.tasks.values()).filter(t => t.enabled).length
    });

    // Start all enabled tasks
    for (const [id, task] of Array.from(this.tasks)) {
      if (task.enabled) {
        // Extract interval from cron pattern (simplified)
        const intervalMatch = task.cronPattern.match(/every (\d+)ms/);
        if (intervalMatch) {
          const intervalMs = parseInt(intervalMatch[1]);
          this.scheduleTask(id, intervalMs);
        }
      }
    }
  }

  stop() {
    if (!this.running) {
      logger.warn('⚠️ Task scheduler not running');
      return;
    }

    this.running = false;
    
    // Clear all intervals
    for (const interval of Array.from(this.intervals.values())) {
      clearInterval(interval);
    }
    this.intervals.clear();

    logger.info('🛑 Task scheduler stopped');
  }

  enableTask(id: string) {
    const task = this.tasks.get(id);
    if (!task) {
      throw new Error(`Task ${id} not found`);
    }

    task.enabled = true;
    logger.info(`✅ Task enabled: ${task.name}`, { id });

    if (this.running) {
      const intervalMatch = task.cronPattern.match(/every (\d+)ms/);
      if (intervalMatch) {
        const intervalMs = parseInt(intervalMatch[1]);
        this.scheduleTask(id, intervalMs);
      }
    }
  }

  disableTask(id: string) {
    const task = this.tasks.get(id);
    if (!task) {
      throw new Error(`Task ${id} not found`);
    }

    task.enabled = false;
    
    const interval = this.intervals.get(id);
    if (interval) {
      clearInterval(interval);
      this.intervals.delete(id);
    }

    logger.info(`🚫 Task disabled: ${task.name}`, { id });
  }

  // Get task status
  getTaskStatus(): ScheduledTask[] {
    return Array.from(this.tasks.values()).map(task => ({
      id: task.id,
      name: task.name,
      cronPattern: task.cronPattern,
      lastRun: task.lastRun,
      nextRun: task.nextRun,
      isRunning: task.isRunning,
      enabled: task.enabled,
      runCount: task.runCount,
      errorCount: task.errorCount,
      lastError: task.lastError
    }));
  }

  // Run a task immediately
  async runTaskNow(id: string) {
    logger.info(`🔄 Manual task execution requested: ${id}`);
    await this.runTask(id);
  }
}

export const taskScheduler = new TaskScheduler();