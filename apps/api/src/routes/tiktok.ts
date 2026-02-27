import { Router } from 'express';
import {
  connect,
  callback,
  uploadVideo,
  listAccounts,
  removeAccount,
} from '../controllers/tiktok.controller.js';

const router = Router();

router.post('/auth/connect', connect);
router.get('/auth/callback', callback);
router.post('/upload', uploadVideo);
router.get('/accounts', listAccounts);
router.delete('/accounts/:id', removeAccount);

export { router as tiktokRoutes };
