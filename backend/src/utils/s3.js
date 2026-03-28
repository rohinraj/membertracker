import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';
import path from 'path';

// Initialize S3 client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;
const ID_CARDS_PREFIX = 'id-cards/';

/**
 * Generate a unique filename with original extension
 * @param {string} originalFilename - Original file name
 * @returns {string} Unique filename
 */
function generateUniqueFilename(originalFilename) {
  const timestamp = Date.now();
  const randomString = crypto.randomBytes(8).toString('hex');
  const extension = path.extname(originalFilename);
  return `${timestamp}-${randomString}${extension}`;
}

/**
 * Upload file to S3
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} originalFilename - Original filename
 * @param {string} mimetype - File MIME type
 * @param {string} [folder='id-cards'] - S3 folder (prefix)
 * @returns {Promise<Object>} Upload result with key and location
 */
export async function uploadFileToS3(fileBuffer, originalFilename, mimetype, folder = ID_CARDS_PREFIX) {
  if (!BUCKET_NAME) {
    throw new Error('AWS_S3_BUCKET_NAME environment variable is not set');
  }

  const filename = generateUniqueFilename(originalFilename);
  const key = `${folder}${filename}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    Body: fileBuffer,
    ContentType: mimetype,
    // Uncomment for public-read access (not recommended for sensitive data)
    // ACL: 'public-read',
  });

  try {
    await s3Client.send(command);

    const location = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${key}`;

    return {
      key,
      location,
      bucket: BUCKET_NAME,
    };
  } catch (error) {
    console.error('S3 upload error:', error);
    throw new Error(`Failed to upload file to S3: ${error.message}`);
  }
}

/**
 * Get a signed URL for private S3 object access
 * @param {string} key - S3 object key
 * @param {number} [expiresIn=3600] - URL expiration in seconds (default 1 hour)
 * @returns {Promise<string>} Signed URL
 */
export async function getSignedUrlForS3Object(key, expiresIn = 3600) {
  if (!BUCKET_NAME) {
    throw new Error('AWS_S3_BUCKET_NAME environment variable is not set');
  }

  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  try {
    const signedUrl = await getSignedUrl(s3Client, command, { expiresIn });
    return signedUrl;
  } catch (error) {
    console.error('S3 signed URL error:', error);
    throw new Error(`Failed to generate signed URL: ${error.message}`);
  }
}

/**
 * Delete file from S3
 * @param {string} key - S3 object key
 * @returns {Promise<boolean>} True if deleted successfully
 */
export async function deleteFileFromS3(key) {
  if (!BUCKET_NAME) {
    throw new Error('AWS_S3_BUCKET_NAME environment variable is not set');
  }

  const command = new DeleteObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  try {
    await s3Client.send(command);
    return true;
  } catch (error) {
    console.error('S3 delete error:', error);
    throw new Error(`Failed to delete file from S3: ${error.message}`);
  }
}

/**
 * Extract S3 key from full URL
 * @param {string} s3Url - Full S3 URL
 * @returns {string|null} S3 key or null if invalid URL
 */
export function extractS3KeyFromUrl(s3Url) {
  if (!s3Url) return null;

  try {
    const url = new URL(s3Url);
    // Remove leading slash
    return url.pathname.substring(1);
  } catch (error) {
    console.error('Invalid S3 URL:', s3Url);
    return null;
  }
}

/**
 * Upload ID card image
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} originalFilename - Original filename
 * @param {string} mimetype - File MIME type
 * @param {string} orgEmpId - Organization employee ID (for organizing files)
 * @returns {Promise<Object>} Upload result
 */
export async function uploadIdCard(fileBuffer, originalFilename, mimetype, orgEmpId) {
  // Validate file type (only images)
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedMimeTypes.includes(mimetype)) {
    throw new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
  }

  // Validate file size (max 5MB)
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (fileBuffer.length > maxSize) {
    throw new Error('File size exceeds 5MB limit.');
  }

  // Use org_emp_id as subfolder for organization
  const folder = `${ID_CARDS_PREFIX}${orgEmpId}/`;

  return uploadFileToS3(fileBuffer, originalFilename, mimetype, folder);
}

export default {
  uploadFileToS3,
  getSignedUrlForS3Object,
  deleteFileFromS3,
  extractS3KeyFromUrl,
  uploadIdCard,
};
