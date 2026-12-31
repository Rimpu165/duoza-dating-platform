const multer = require('multer');

const storage = multer.memoryStorage();

const imageFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    const err = new Error('Only image files (JPG, PNG, WebP) are allowed');
    err.status = 400;
    cb(err, false);
  }
};

const ALLOWED_CHAT_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/x-m4a',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const chatMediaFilter = (req, file, cb) => {
  const mime = String(file.mimetype || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_CHAT_MIMES.has(mime)) {
    cb(null, true);
  } else {
    const err = new Error(`Unsupported file type (${mime || 'unknown'}). Allowed: images, video, audio voice notes, PDF/Office/text.`);
    err.status = 400;
    cb(err, false);
  }
};

// Existing avatar upload (2MB images) — preserved untouched
const upload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
});

// Chat media upload (15MB images, videos, voice notes, documents)
const chatMediaUpload = multer({
  storage,
  fileFilter: chatMediaFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
});

upload.chatMediaUpload = chatMediaUpload;
module.exports = upload;
