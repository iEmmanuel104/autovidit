import type { Request, Response, NextFunction } from 'express';
import * as quotaService from '../services/quota.service.js';
import type { ServiceCategory } from '../types/index.js';

export async function getSummary(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await quotaService.getSummary();
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function checkAvailability(req: Request, res: Response, next: NextFunction) {
  try {
    const { service_id } = req.body;
    if (!service_id) {
      res.status(400).json({ message: 'service_id is required' });
      return;
    }

    const result = await quotaService.checkAvailability(service_id);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

export async function recommend(req: Request, res: Response, next: NextFunction) {
  try {
    const category = req.params.category as ServiceCategory;
    const service = await quotaService.recommend(category);

    if (!service) {
      res.status(404).json({ message: 'No available service found for this category' });
      return;
    }

    res.json({ data: service });
  } catch (err) {
    next(err);
  }
}
