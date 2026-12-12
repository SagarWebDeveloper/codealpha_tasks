import asyncHandler from '../utils/asyncHandler.js';
import HttpError from '../utils/httpError.js';

export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new HttpError(400, 'No file uploaded');
  }

  const url = `/uploads/${req.file.filename}`;
  res.status(201).json({
    success: true,
    message: 'File uploaded',
    data: {
      url,
      name: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
    },
  });
});

export default { uploadFile };
