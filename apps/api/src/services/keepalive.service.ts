import { supabase } from '../config/supabase.js';

export async function ping(): Promise<{ ok: boolean }> {
  const { error } = await supabase.from('services').select('id').limit(1);

  if (error) {
    console.error('Keepalive ping failed:', error.message);
    return { ok: false };
  }

  console.log('Keepalive ping successful');
  return { ok: true };
}
