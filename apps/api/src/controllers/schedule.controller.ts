import type { Request, Response, NextFunction } from 'express';
import * as scheduleService from '../services/schedule.service.js';

export async function listSchedules(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await scheduleService.list();
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function createSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await scheduleService.create(req.body);
    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function updateSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await scheduleService.update(req.params.id, req.body);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function deleteSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    await scheduleService.remove(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
