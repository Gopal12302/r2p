import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

const PDF_MAGIC_HEADER = '%PDF-';

export const uploadPdfMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const isPdfMime =
      file.mimetype === 'application/pdf' ||
      file.mimetype === 'application/x-pdf' ||
      file.mimetype === 'application/octet-stream';
    const hasPdfExtension = file.originalname.toLowerCase().endsWith('.pdf');

    if (!hasPdfExtension && file.mimetype !== 'application/pdf') {
      cb(
        new AppError(
          'Invalid file format. Please upload a valid PDF resume (.pdf).',
          400,
          'INVALID_FILE_TYPE',
        ),
      );
      return;
    }

    if (!isPdfMime && !hasPdfExtension) {
      cb(
        new AppError(
          'Unsupported file type. Only PDF documents are accepted.',
          400,
          'INVALID_FILE_TYPE',
        ),
      );
      return;
    }

    cb(null, true);
  },
});

/**
 * Validates that an uploaded buffer is non-empty and starts with the PDF magic header (%PDF-).
 */
export function assertValidPdfBuffer(buffer: Buffer | undefined): asserts buffer is Buffer {
  if (!buffer || buffer.length === 0) {
    throw new AppError('The uploaded file is empty.', 400, 'EMPTY_FILE');
  }

  const headerSlice = buffer.subarray(0, 1024).toString('latin1');
  if (!headerSlice.includes(PDF_MAGIC_HEADER)) {
    throw new AppError(
      'The uploaded file does not appear to be a valid PDF document.',
      400,
      'INVALID_PDF_HEADER',
    );
  }
}
