import type { Request, Response, NextFunction } from 'express';
import * as assetService from '../services/asset.service.js';

export async function uploadAsset(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.body || !req.body.file) {
      // Handle raw buffer from express when using a body parser that captures file data
      // In production, use multer or similar middleware for proper file handling
      res.status(400).json({ message: 'No file provided. Send file data in the request body.' });
      return;
    }

    const file = req.body.file;
    const data = await assetService.upload({
      originalname: file.originalname || 'upload',
      buffer: Buffer.from(file.buffer, 'base64'),
      mimetype: file.mimetype || 'application/octet-stream',
    });

    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}
