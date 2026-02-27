import type { Request, Response, NextFunction } from 'express';
import * as analyticsService from '../services/analytics.service.js';

export async function getOverview(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await analyticsService.getOverview();
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
