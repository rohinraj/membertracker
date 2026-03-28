import multer from 'multer';

/**
 * File Upload Middleware
 * Configures multer for memory storage (buffer to S3, not disk)
 */

// Memory storage configuration - stores file in buffer for S3 upload
const storage = multer.memoryStorage();

/**
 * File filter for image uploads
 * @param {Object} req - Express request
 * @param {Object} file - Multer file object
 * @param {Function} cb - Callback
 */
const imageFileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'), false);
  }
};

/**
 * Multer configuration for ID card uploads
 * - Memory storage (buffer)
 * - Max file size: 5MB
 * - Only image files (JPEG, PNG, WebP)
 */
export const uploadIdCard = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  },
  fileFilter: imageFileFilter,
});

/**
 * Multer configuration for generic file uploads
 * - Memory storage (buffer)
 * - Max file size: 10MB
 */
export const uploadFile = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max file size
  },
});

/**
 * Error handler for multer errors
 * @param {Error} err - Error object
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Next middleware
 */
export function handleMulterError(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File size too large',
        message: 'Maximum file size is 5MB for images.',
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        error: 'Unexpected file field',
        message: err.message,
      });
    }
    return res.status(400).json({
      error: 'File upload error',
      message: err.message,
    });
  }

  if (err) {
    return res.status(400).json({
      error: 'File upload error',
      message: err.message,
    });
  }

  next();
}

export default {
  uploadIdCard,
  uploadFile,
  handleMulterError,
};
