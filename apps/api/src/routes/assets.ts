import { Router } from 'express';
import { uploadAsset } from '../controllers/assets.controller.js';

const router = Router();

router.post('/upload', uploadAsset);

export { router as assetRoutes };
