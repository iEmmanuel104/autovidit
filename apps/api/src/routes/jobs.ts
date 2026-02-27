import { Router } from 'express';
import { listJobs, getJob, getPipelineJobs } from '../controllers/jobs.controller.js';

const router = Router();

router.get('/', listJobs);
router.get('/pipeline/:pipelineId', getPipelineJobs);
router.get('/:id', getJob);

export { router as jobRoutes };
