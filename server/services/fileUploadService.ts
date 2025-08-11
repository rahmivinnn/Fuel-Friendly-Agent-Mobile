import { Request } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';

interface UploadedFile {
  id: string;
  originalName: string;
  filename: string;
  mimetype: string;
  size: number;
  path: string;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
}

interface FileUploadOptions {
  destination: string;
  maxSize: number;
  allowedMimeTypes: string[];
  generateThumbnail?: boolean;
}

class FileUploadService {
  private uploadDirectory = './uploads';
  private maxFileSize = 10 * 1024 * 1024; // 10MB default
  private allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];

  constructor() {
    this.ensureUploadDirectory();
  }

  private async ensureUploadDirectory() {
    try {
      await fs.access(this.uploadDirectory);
    } catch (error) {
      await fs.mkdir(this.uploadDirectory, { recursive: true });
    }
  }

  // Configure multer for different upload types
  getMulterConfig(options: Partial<FileUploadOptions> = {}) {
    const config = {
      destination: options.destination || this.uploadDirectory,
      maxSize: options.maxSize || this.maxFileSize,
      allowedMimeTypes: options.allowedMimeTypes || this.allowedTypes
    };

    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, config.destination);
      },
      filename: (req, file, cb) => {
        const fileExtension = path.extname(file.originalname);
        const filename = `${uuidv4()}${fileExtension}`;
        cb(null, filename);
      }
    });

    const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
      if (config.allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error(`File type ${file.mimetype} not allowed`));
      }
    };

    return multer({
      storage,
      fileFilter,
      limits: {
        fileSize: config.maxSize
      }
    });
  }

  // Handle profile picture uploads
  getProfilePictureUpload() {
    return this.getMulterConfig({
      destination: path.join(this.uploadDirectory, 'profile-pictures'),
      maxSize: 5 * 1024 * 1024, // 5MB
      allowedMimeTypes: ['image/jpeg', 'image/png']
    });
  }

  // Handle vehicle document uploads
  getVehicleDocumentUpload() {
    return this.getMulterConfig({
      destination: path.join(this.uploadDirectory, 'vehicle-documents'),
      maxSize: 10 * 1024 * 1024, // 10MB
      allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf']
    });
  }

  // Handle order receipt uploads
  getReceiptUpload() {
    return this.getMulterConfig({
      destination: path.join(this.uploadDirectory, 'receipts'),
      maxSize: 5 * 1024 * 1024, // 5MB
      allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf']
    });
  }

  // Process uploaded file and save metadata
  async processUploadedFile(file: Express.Multer.File, uploadedBy: string): Promise<UploadedFile> {
    const uploadedFile: UploadedFile = {
      id: uuidv4(),
      originalName: file.originalname,
      filename: file.filename,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path,
      url: `/uploads/${path.relative(this.uploadDirectory, file.path)}`,
      uploadedAt: new Date().toISOString(),
      uploadedBy
    };

    // Save file metadata to database (implement in storage)
    // await storage.saveFileMetadata(uploadedFile);

    return uploadedFile;
  }

  // Generate thumbnail for images
  async generateThumbnail(filePath: string, width: number = 200, height: number = 200): Promise<string> {
    // In production, use sharp or similar image processing library
    // For now, return the original path
    console.log(`Generating thumbnail for ${filePath} (${width}x${height})`);
    return filePath;
  }

  // Delete file
  async deleteFile(fileId: string): Promise<boolean> {
    try {
      // Get file metadata from database
      // const fileMetadata = await storage.getFileMetadata(fileId);
      
      // For now, simulate file deletion
      console.log(`Deleting file: ${fileId}`);
      
      // Delete physical file
      // await fs.unlink(fileMetadata.path);
      
      // Delete metadata from database
      // await storage.deleteFileMetadata(fileId);
      
      return true;
    } catch (error) {
      console.error('File deletion error:', error);
      return false;
    }
  }

  // Clean up old temporary files
  async cleanupTempFiles(olderThanHours: number = 24): Promise<void> {
    try {
      const tempDir = path.join(this.uploadDirectory, 'temp');
      const files = await fs.readdir(tempDir);
      const cutoffTime = Date.now() - (olderThanHours * 60 * 60 * 1000);

      for (const file of files) {
        const filePath = path.join(tempDir, file);
        const stats = await fs.stat(filePath);
        
        if (stats.mtime.getTime() < cutoffTime) {
          await fs.unlink(filePath);
          console.log(`Cleaned up temp file: ${file}`);
        }
      }
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  }

  // Validate file type
  isValidFileType(mimetype: string, allowedTypes: string[]): boolean {
    return allowedTypes.includes(mimetype);
  }

  // Get file size in human readable format
  formatFileSize(bytes: number): string {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  // Scan file for malware (placeholder)
  async scanFile(filePath: string): Promise<boolean> {
    // In production, integrate with antivirus service
    console.log(`Scanning file for malware: ${filePath}`);
    return true; // Assume clean for now
  }

  // Get file metadata
  async getFileMetadata(fileId: string): Promise<UploadedFile | null> {
    // Implement database query
    // return await storage.getFileMetadata(fileId);
    return null;
  }

  // List user files
  async getUserFiles(userId: string, fileType?: string): Promise<UploadedFile[]> {
    // Implement database query
    // return await storage.getUserFiles(userId, fileType);
    return [];
  }

  // Compress images
  async compressImage(inputPath: string, outputPath: string, quality: number = 80): Promise<void> {
    // In production, use sharp or similar library
    console.log(`Compressing image: ${inputPath} -> ${outputPath} (quality: ${quality})`);
  }

  // Create file download URL with expiration
  createSecureDownloadUrl(fileId: string, expiresInMinutes: number = 60): string {
    const expiry = Date.now() + (expiresInMinutes * 60 * 1000);
    const token = Buffer.from(`${fileId}:${expiry}`).toString('base64');
    return `/api/files/download/${token}`;
  }

  // Validate secure download token
  validateDownloadToken(token: string): { fileId: string; valid: boolean } {
    try {
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      const [fileId, expiry] = decoded.split(':');
      
      if (Date.now() > parseInt(expiry)) {
        return { fileId, valid: false };
      }
      
      return { fileId, valid: true };
    } catch (error) {
      return { fileId: '', valid: false };
    }
  }
}

export const fileUploadService = new FileUploadService();