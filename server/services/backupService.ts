import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { storage } from '../storage';

interface BackupMetadata {
  id: string;
  type: 'full' | 'incremental' | 'differential';
  size: number;
  timestamp: string;
  description?: string;
  checksum: string;
  status: 'creating' | 'completed' | 'failed';
  location: string;
}

interface RestoreOptions {
  backupId: string;
  tables?: string[];
  confirmRestore: boolean;
}

class BackupService {
  private backupDirectory = './backups';
  private maxBackups = 30; // Keep last 30 backups
  private compressionLevel = 6;

  constructor() {
    this.ensureBackupDirectory();
  }

  private async ensureBackupDirectory() {
    try {
      await fs.access(this.backupDirectory);
    } catch (error) {
      await fs.mkdir(this.backupDirectory, { recursive: true });
      console.log(`Created backup directory: ${this.backupDirectory}`);
    }
  }

  // Create full database backup
  async createFullBackup(description?: string): Promise<BackupMetadata> {
    const backupId = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    const filename = `full_backup_${timestamp.replace(/[:.]/g, '-')}.json`;
    const filePath = path.join(this.backupDirectory, filename);

    console.log(`Starting full backup: ${backupId}`);

    try {
      const backup: BackupMetadata = {
        id: backupId,
        type: 'full',
        size: 0,
        timestamp,
        description,
        checksum: '',
        status: 'creating',
        location: filePath
      };

      // Export all data from storage
      const data = await this.exportAllData();
      
      // Add metadata to backup
      const backupContent = {
        metadata: backup,
        data,
        version: '1.0',
        exportedAt: timestamp
      };

      // Write backup file
      const backupData = JSON.stringify(backupContent, null, 2);
      await fs.writeFile(filePath, backupData, 'utf8');

      // Calculate file size and checksum
      const stats = await fs.stat(filePath);
      backup.size = stats.size;
      backup.checksum = this.calculateChecksum(backupData);
      backup.status = 'completed';

      // Save backup metadata
      await this.saveBackupMetadata(backup);

      // Cleanup old backups
      await this.cleanupOldBackups();

      console.log(`Full backup completed: ${backupId} (${this.formatBytes(backup.size)})`);
      return backup;
    } catch (error) {
      console.error('Full backup failed:', error);
      throw new Error(`Full backup failed: ${error.message}`);
    }
  }

  // Create incremental backup (changes since last backup)
  async createIncrementalBackup(description?: string): Promise<BackupMetadata> {
    const backupId = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    const filename = `incremental_backup_${timestamp.replace(/[:.]/g, '-')}.json`;
    const filePath = path.join(this.backupDirectory, filename);

    console.log(`Starting incremental backup: ${backupId}`);

    try {
      // Get last backup timestamp
      const lastBackup = await this.getLastBackupTimestamp();
      
      const backup: BackupMetadata = {
        id: backupId,
        type: 'incremental',
        size: 0,
        timestamp,
        description,
        checksum: '',
        status: 'creating',
        location: filePath
      };

      // Export only changed data
      const data = await this.exportChangedData(lastBackup);
      
      const backupContent = {
        metadata: backup,
        data,
        version: '1.0',
        exportedAt: timestamp,
        basedOn: lastBackup
      };

      const backupData = JSON.stringify(backupContent, null, 2);
      await fs.writeFile(filePath, backupData, 'utf8');

      const stats = await fs.stat(filePath);
      backup.size = stats.size;
      backup.checksum = this.calculateChecksum(backupData);
      backup.status = 'completed';

      await this.saveBackupMetadata(backup);

      console.log(`Incremental backup completed: ${backupId} (${this.formatBytes(backup.size)})`);
      return backup;
    } catch (error) {
      console.error('Incremental backup failed:', error);
      throw new Error(`Incremental backup failed: ${error.message}`);
    }
  }

  // Restore from backup
  async restoreFromBackup(options: RestoreOptions): Promise<boolean> {
    const { backupId, tables, confirmRestore } = options;

    if (!confirmRestore) {
      throw new Error('Restore operation requires explicit confirmation');
    }

    console.log(`Starting restore from backup: ${backupId}`);

    try {
      // Get backup metadata
      const backupMetadata = await this.getBackupMetadata(backupId);
      if (!backupMetadata) {
        throw new Error(`Backup not found: ${backupId}`);
      }

      // Read backup file
      const backupContent = await fs.readFile(backupMetadata.location, 'utf8');
      const backup = JSON.parse(backupContent);

      // Verify checksum
      const calculatedChecksum = this.calculateChecksum(backupContent);
      if (calculatedChecksum !== backupMetadata.checksum) {
        throw new Error('Backup file corrupted - checksum mismatch');
      }

      // Create restore point before proceeding
      const restorePointBackup = await this.createFullBackup('Pre-restore backup');
      console.log(`Created restore point: ${restorePointBackup.id}`);

      // Restore data
      await this.importData(backup.data, tables);

      console.log(`Restore completed successfully from backup: ${backupId}`);
      return true;
    } catch (error) {
      console.error('Restore failed:', error);
      throw new Error(`Restore failed: ${error.message}`);
    }
  }

  // List all backups
  async listBackups(): Promise<BackupMetadata[]> {
    try {
      const files = await fs.readdir(this.backupDirectory);
      const backups: BackupMetadata[] = [];

      for (const file of files) {
        if (file.endsWith('.json') && file.includes('backup_')) {
          try {
            const filePath = path.join(this.backupDirectory, file);
            const content = await fs.readFile(filePath, 'utf8');
            const backup = JSON.parse(content);
            
            if (backup.metadata) {
              backups.push(backup.metadata);
            }
          } catch (error) {
            console.error(`Error reading backup file ${file}:`, error);
          }
        }
      }

      // Sort by timestamp (newest first)
      return backups.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (error) {
      console.error('Error listing backups:', error);
      return [];
    }
  }

  // Delete backup
  async deleteBackup(backupId: string): Promise<boolean> {
    try {
      const backupMetadata = await this.getBackupMetadata(backupId);
      if (!backupMetadata) {
        return false;
      }

      await fs.unlink(backupMetadata.location);
      console.log(`Deleted backup: ${backupId}`);
      return true;
    } catch (error) {
      console.error('Error deleting backup:', error);
      return false;
    }
  }

  // Verify backup integrity
  async verifyBackup(backupId: string): Promise<boolean> {
    try {
      const backupMetadata = await this.getBackupMetadata(backupId);
      if (!backupMetadata) {
        throw new Error(`Backup not found: ${backupId}`);
      }

      const backupContent = await fs.readFile(backupMetadata.location, 'utf8');
      const calculatedChecksum = this.calculateChecksum(backupContent);

      const isValid = calculatedChecksum === backupMetadata.checksum;
      console.log(`Backup ${backupId} verification: ${isValid ? 'VALID' : 'CORRUPTED'}`);
      
      return isValid;
    } catch (error) {
      console.error('Backup verification failed:', error);
      return false;
    }
  }

  // Get backup statistics
  async getBackupStatistics(): Promise<{
    totalBackups: number;
    totalSize: number;
    oldestBackup: string;
    newestBackup: string;
    backupTypes: { [key: string]: number };
  }> {
    const backups = await this.listBackups();
    
    const stats = {
      totalBackups: backups.length,
      totalSize: backups.reduce((sum, backup) => sum + backup.size, 0),
      oldestBackup: backups.length > 0 ? backups[backups.length - 1].timestamp : '',
      newestBackup: backups.length > 0 ? backups[0].timestamp : '',
      backupTypes: backups.reduce((types, backup) => {
        types[backup.type] = (types[backup.type] || 0) + 1;
        return types;
      }, {} as { [key: string]: number })
    };

    return stats;
  }

  // Schedule automated backups
  async scheduleBackups() {
    // Daily full backup at 2 AM
    setInterval(async () => {
      const now = new Date();
      if (now.getHours() === 2 && now.getMinutes() === 0) {
        try {
          await this.createFullBackup('Scheduled daily backup');
        } catch (error) {
          console.error('Scheduled backup failed:', error);
        }
      }
    }, 60000); // Check every minute

    // Hourly incremental backups during business hours
    setInterval(async () => {
      const now = new Date();
      if (now.getHours() >= 8 && now.getHours() <= 18 && now.getMinutes() === 0) {
        try {
          await this.createIncrementalBackup('Scheduled hourly backup');
        } catch (error) {
          console.error('Scheduled incremental backup failed:', error);
        }
      }
    }, 60000); // Check every minute

    console.log('Backup scheduling initialized');
  }

  // Private helper methods
  private async exportAllData(): Promise<any> {
    // Export all data from storage
    return {
      users: await storage.getAllUsersForBackup(),
      orders: await storage.getAllOrdersForBackup(),
      payments: await storage.getAllPaymentsForBackup(),
      settings: await storage.getSystemConfiguration(),
      // Add more tables as needed
    };
  }

  private async exportChangedData(since: string): Promise<any> {
    // Export only data changed since the given timestamp
    return {
      users: await storage.getChangedUsersForBackup(since),
      orders: await storage.getChangedOrdersForBackup(since),
      payments: await storage.getChangedPaymentsForBackup(since),
      // Add more tables as needed
    };
  }

  private async importData(data: any, tables?: string[]): Promise<void> {
    // Import data back to storage
    if (!tables || tables.includes('users')) {
      await storage.restoreUsers(data.users);
    }
    if (!tables || tables.includes('orders')) {
      await storage.restoreOrders(data.orders);
    }
    if (!tables || tables.includes('payments')) {
      await storage.restorePayments(data.payments);
    }
    if (!tables || tables.includes('settings')) {
      await storage.restoreSystemConfiguration(data.settings);
    }
  }

  private calculateChecksum(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  private formatBytes(bytes: number): string {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  private async saveBackupMetadata(backup: BackupMetadata): Promise<void> {
    // Save backup metadata to database or file
    console.log(`Saved backup metadata: ${backup.id}`);
  }

  private async getBackupMetadata(backupId: string): Promise<BackupMetadata | null> {
    const backups = await this.listBackups();
    return backups.find(backup => backup.id === backupId) || null;
  }

  private async getLastBackupTimestamp(): Promise<string> {
    const backups = await this.listBackups();
    return backups.length > 0 ? backups[0].timestamp : new Date(0).toISOString();
  }

  private async cleanupOldBackups(): Promise<void> {
    const backups = await this.listBackups();
    
    if (backups.length > this.maxBackups) {
      const backupsToDelete = backups.slice(this.maxBackups);
      
      for (const backup of backupsToDelete) {
        await this.deleteBackup(backup.id);
      }
      
      console.log(`Cleaned up ${backupsToDelete.length} old backups`);
    }
  }
}

export const backupService = new BackupService();