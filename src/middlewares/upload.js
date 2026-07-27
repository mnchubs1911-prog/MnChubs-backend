import path from 'path';
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary.js';

/**
 * Sanitize a filename base (no extension) for use as a Cloudinary public_id.
 * Replaces special characters with underscores, trims leading/trailing underscores.
 */
const sanitizeBase = (value = 'file') => {
  // Remove extension first
  const withoutExt = String(value).replace(/\.[^/.]+$/, '');
  return (
    withoutExt
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .replace(/_+/g, '_') || 'file'
  );
};

/**
 * Configure Cloudinary Storage for resource files (PDF, Docs, Images).
 *
 * IMPORTANT:
 * - For image resources, public_id must NOT include the extension when `format` is set.
 *   Cloudinary appends the format as the URL extension automatically.
 * - For raw resources (PDF, DOCX, ZIP, etc.), Cloudinary ignores the `format` parameter.
 *   Therefore, the extension must be explicitly included in the `public_id` to prevent
 *   the file from being saved without any extension.
 */
const resourceStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const originalName = file.originalname || 'file';
    const extension = path.extname(originalName).toLowerCase().replace('.', '');
    const baseOnly = sanitizeBase(originalName); // extension-free base name
    const isImage = file.mimetype.startsWith('image/');

    let folder = 'mnchub/others';
    if (isImage) {
      folder = 'mnchub/images';
    } else if (file.mimetype === 'application/pdf') {
      folder = 'mnchub/documents';
    } else if (
      file.mimetype.includes('word') ||
      file.mimetype.includes('presentation') ||
      file.mimetype === 'text/plain'
    ) {
      folder = 'mnchub/documents';
    }

    return {
      folder,
      // raw → preserves all non-image file types exactly
      resource_type: isImage ? 'image' : 'raw',
      // format is only set for images to let Cloudinary append it automatically
      format: isImage ? (extension || undefined) : undefined,
      // public_id includes the extension ONLY for raw files
      public_id: isImage
        ? `${Date.now()}-${baseOnly}`
        : `${Date.now()}-${baseOnly}${extension ? `.${extension}` : ''}`,
      // Store original filename as a Cloudinary context tag for traceability
      context: `original_name=${originalName}`,
    };
  },
});

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'application/zip',
    'image/jpeg',
    'image/png',
    'image/jpg',
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        'Invalid file type. Only PDFs, Word docs, PowerPoint, text, zip files, and images are allowed.'
      ),
      false
    );
  }
};

const upload = multer({
  storage: resourceStorage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

export const uploadSingle = upload.single('file');
export const uploadMultiple = upload.array('images', 5);
