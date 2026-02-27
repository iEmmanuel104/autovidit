import type { Request, Response, NextFunction } from 'express';
import { supabase } from '../config/supabase.js';

export async function getHealth(_req: Request, res: Response, next: NextFunction) {
  try {
    let supabaseStatus = 'connected';

    const { error } = await supabase.from('services').select('id').limit(1);
    if (error) {
      supabaseStatus = 'error';
    }

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      supabase: supabaseStatus,
    });
  } catch (err) {
    next(err);
  }
}
