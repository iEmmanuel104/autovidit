import type { Request, Response, NextFunction } from 'express';
import * as tiktokService from '../services/tiktok.service.js';

export async function connect(_req: Request, res: Response, next: NextFunction) {
  try {
    const authUrl = tiktokService.getAuthUrl();
    res.json({ data: { url: authUrl } });
  } catch (err) {
    next(err);
  }
}

export async function callback(req: Request, res: Response, next: NextFunction) {
  try {
    const { code } = req.query;
    if (!code || typeof code !== 'string') {
      res.status(400).json({ message: 'Authorization code is required' });
      return;
    }

    const account = await tiktokService.handleCallback(code);
    res.json({ data: account, message: 'TikTok account connected' });
  } catch (err) {
    next(err);
  }
}

export async function uploadVideo(req: Request, res: Response, next: NextFunction) {
  try {
    const { video_id, account_id, caption, hashtags } = req.body;

    if (!video_id || !account_id) {
      res.status(400).json({ message: 'video_id and account_id are required' });
      return;
    }

    const result = await tiktokService.uploadVideo(
      video_id,
      account_id,
      caption ?? '',
      hashtags ?? [],
    );
    res.json({ data: result, message: 'Upload initiated' });
  } catch (err) {
    next(err);
  }
}

export async function listAccounts(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await tiktokService.listAccounts();
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function removeAccount(req: Request, res: Response, next: NextFunction) {
  try {
    await tiktokService.removeAccount(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
