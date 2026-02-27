import { Router } from 'express';
import { healthRoutes } from './health.js';
import { projectRoutes } from './projects.js';
import { videoRoutes } from './videos.js';
import { jobRoutes } from './jobs.js';
import { templateRoutes } from './templates.js';
import { quotaRoutes } from './quotas.js';
import { tiktokRoutes } from './tiktok.js';
import { scheduleRoutes } from './schedule.js';
import { analyticsRoutes } from './analytics.js';
import { assetRoutes } from './assets.js';

const router = Router();

router.use('/', healthRoutes);
router.use('/projects', projectRoutes);
router.use('/videos', videoRoutes);
router.use('/jobs', jobRoutes);
router.use('/templates', templateRoutes);
router.use('/quotas', quotaRoutes);
router.use('/tiktok', tiktokRoutes);
router.use('/schedule', scheduleRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/assets', assetRoutes);

export { router as routes };
