import { Router } from 'express';
import {
  listVideos,
  getVideo,
  createVideo,
  updateVideo,
  generateVideo,
  retryVideo,
} from '../controllers/videos.controller.js';

const router = Router();

router.get('/', listVideos);
router.get('/:id', getVideo);
router.post('/', createVideo);
router.patch('/:id', updateVideo);
router.post('/:id/generate', generateVideo);
router.post('/:id/retry', retryVideo);

export { router as videoRoutes };
