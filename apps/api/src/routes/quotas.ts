import { Router } from 'express';
import { getSummary, checkAvailability, recommend } from '../controllers/quotas.controller.js';

const router = Router();

router.get('/summary', getSummary);
router.post('/check', checkAvailability);
router.get('/recommend/:category', recommend);

export { router as quotaRoutes };
