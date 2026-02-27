import type { Request, Response, NextFunction } from 'express';
import * as videoService from '../services/video.service.js';

export async function listVideos(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = {
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      status: req.query.status as string | undefined,
      sort_by: req.query.sort_by as string | undefined,
      sort_order: req.query.sort_order as 'asc' | 'desc' | undefined,
    };

    const result = await videoService.list(filters);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getVideo(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await videoService.getById(req.params.id);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function createVideo(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await videoService.create(req.body);
    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function updateVideo(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await videoService.update(req.params.id, req.body);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function generateVideo(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await videoService.startGeneration(req.params.id);
    res.json({ data: result, message: 'Pipeline started' });
  } catch (err) {
    next(err);
  }
}

export async function retryVideo(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await videoService.retryFailed(req.params.id);
    res.json({ data: result, message: 'Retry initiated' });
  } catch (err) {
    next(err);
  }
}
