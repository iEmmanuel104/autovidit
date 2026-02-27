import type { Request, Response, NextFunction } from 'express';
import * as jobService from '../services/job.service.js';

export async function listJobs(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = {
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      status: req.query.status as string | undefined,
      type: req.query.type as string | undefined,
      sort_by: req.query.sort_by as string | undefined,
      sort_order: req.query.sort_order as 'asc' | 'desc' | undefined,
    };

    const result = await jobService.list(filters);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getJob(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await jobService.getById(req.params.id);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getPipelineJobs(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await jobService.getByPipeline(req.params.pipelineId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
