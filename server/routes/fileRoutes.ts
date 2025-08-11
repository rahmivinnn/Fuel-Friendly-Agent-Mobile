import { Router } from 'express';
import path from 'path';
import { authenticateUser, requireRole } from '../middleware/auth';
import { validateFileUpload } from '../middleware/validation';
import { fileUploadService } from '../services/fileUploadService';
import { storage } from '../storage';

const router = Router();

// Upload profile picture
router.post('/upload/profile-picture',
  authenticateUser,
  fileUploadService.getProfilePictureUpload().single('profilePicture'),
  validateFileUpload({
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png'],
    required: true
  }),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const uploadedFile = await fileUploadService.processUploadedFile(req.file, req.user.userId);
      
      // Update user profile with new picture URL
      // await storage.updateUserProfilePicture(req.user.userId, uploadedFile.url);
      
      res.json({
        success: true,
        message: 'Profile picture uploaded successfully',
        data: {
          file: {
            id: uploadedFile.id,
            url: uploadedFile.url,
            filename: uploadedFile.filename,
            size: uploadedFile.size
          }
        }
      });
    } catch (error) {
      console.error('Profile picture upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload profile picture'
      });
    }
  }
);

// Upload vehicle documents
router.post('/upload/vehicle-documents',
  authenticateUser,
  requireRole(['agent']),
  fileUploadService.getVehicleDocumentUpload().array('documents', 5),
  validateFileUpload({
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    required: true
  }),
  async (req, res) => {
    try {
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No documents uploaded'
        });
      }

      const uploadedFiles = [];
      for (const file of files) {
        const uploadedFile = await fileUploadService.processUploadedFile(file, req.user.userId);
        uploadedFiles.push(uploadedFile);
      }
      
      // Save document references to user profile
      // await storage.saveVehicleDocuments(req.user.userId, uploadedFiles);
      
      res.json({
        success: true,
        message: 'Vehicle documents uploaded successfully',
        data: {
          files: uploadedFiles.map(file => ({
            id: file.id,
            url: file.url,
            filename: file.filename,
            size: file.size,
            originalName: file.originalName
          }))
        }
      });
    } catch (error) {
      console.error('Vehicle documents upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload vehicle documents'
      });
    }
  }
);

// Upload order receipt
router.post('/upload/receipt/:orderId',
  authenticateUser,
  fileUploadService.getReceiptUpload().single('receipt'),
  validateFileUpload({
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    required: true
  }),
  async (req, res) => {
    try {
      const { orderId } = req.params;
      
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No receipt uploaded'
        });
      }

      // Verify order belongs to user or agent
      const order = await storage.getOrderById(orderId);
      if (!order || (order.customerId !== req.user.userId && order.agentId !== req.user.userId)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const uploadedFile = await fileUploadService.processUploadedFile(req.file, req.user.userId);
      
      // Associate receipt with order
      // await storage.saveOrderReceipt(orderId, uploadedFile);
      
      res.json({
        success: true,
        message: 'Receipt uploaded successfully',
        data: {
          file: {
            id: uploadedFile.id,
            url: uploadedFile.url,
            filename: uploadedFile.filename,
            size: uploadedFile.size
          }
        }
      });
    } catch (error) {
      console.error('Receipt upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload receipt'
      });
    }
  }
);

// Download file with secure token
router.get('/download/:token', async (req, res) => {
  try {
    const { token } = req.params;
    
    const { fileId, valid } = fileUploadService.validateDownloadToken(token);
    
    if (!valid) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired download token'
      });
    }

    const fileMetadata = await fileUploadService.getFileMetadata(fileId);
    
    if (!fileMetadata) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Set appropriate headers
    res.setHeader('Content-Type', fileMetadata.mimetype);
    res.setHeader('Content-Disposition', `attachment; filename="${fileMetadata.originalName}"`);
    res.setHeader('Content-Length', fileMetadata.size);
    
    // Stream file
    res.sendFile(path.resolve(fileMetadata.path));
  } catch (error) {
    console.error('File download error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download file'
    });
  }
});

// Get user files
router.get('/my-files', authenticateUser, async (req, res) => {
  try {
    const { type, page = 1, limit = 20 } = req.query;
    
    const files = await fileUploadService.getUserFiles(req.user.userId, type as string);
    
    const startIndex = (parseInt(page as string) - 1) * parseInt(limit as string);
    const endIndex = startIndex + parseInt(limit as string);
    const paginatedFiles = files.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      data: {
        files: paginatedFiles.map(file => ({
          id: file.id,
          originalName: file.originalName,
          filename: file.filename,
          mimetype: file.mimetype,
          size: fileUploadService.formatFileSize(file.size),
          url: file.url,
          uploadedAt: file.uploadedAt
        })),
        pagination: {
          currentPage: parseInt(page as string),
          totalPages: Math.ceil(files.length / parseInt(limit as string)),
          totalFiles: files.length,
          hasNext: endIndex < files.length,
          hasPrev: startIndex > 0
        }
      }
    });
  } catch (error) {
    console.error('Get user files error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user files'
    });
  }
});

// Delete file
router.delete('/:fileId', authenticateUser, async (req, res) => {
  try {
    const { fileId } = req.params;
    
    const fileMetadata = await fileUploadService.getFileMetadata(fileId);
    
    if (!fileMetadata) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check if user owns the file
    if (fileMetadata.uploadedBy !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const deleted = await fileUploadService.deleteFile(fileId);
    
    if (deleted) {
      res.json({
        success: true,
        message: 'File deleted successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to delete file'
      });
    }
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete file'
    });
  }
});

// Generate secure download URL
router.post('/:fileId/download-url', authenticateUser, async (req, res) => {
  try {
    const { fileId } = req.params;
    const { expiresInMinutes = 60 } = req.body;
    
    const fileMetadata = await fileUploadService.getFileMetadata(fileId);
    
    if (!fileMetadata) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check if user has access to the file
    if (fileMetadata.uploadedBy !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const downloadUrl = fileUploadService.createSecureDownloadUrl(fileId, expiresInMinutes);
    
    res.json({
      success: true,
      data: {
        downloadUrl: `${req.protocol}://${req.get('host')}${downloadUrl}`,
        expiresAt: new Date(Date.now() + expiresInMinutes * 60 * 1000).toISOString()
      }
    });
  } catch (error) {
    console.error('Generate download URL error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate download URL'
    });
  }
});

// Get file info
router.get('/:fileId/info', authenticateUser, async (req, res) => {
  try {
    const { fileId } = req.params;
    
    const fileMetadata = await fileUploadService.getFileMetadata(fileId);
    
    if (!fileMetadata) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check if user has access to the file
    if (fileMetadata.uploadedBy !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: {
        file: {
          id: fileMetadata.id,
          originalName: fileMetadata.originalName,
          filename: fileMetadata.filename,
          mimetype: fileMetadata.mimetype,
          size: fileMetadata.size,
          formattedSize: fileUploadService.formatFileSize(fileMetadata.size),
          url: fileMetadata.url,
          uploadedAt: fileMetadata.uploadedAt
        }
      }
    });
  } catch (error) {
    console.error('Get file info error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get file information'
    });
  }
});

export default router;