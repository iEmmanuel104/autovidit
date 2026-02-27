import { supabase } from '../config/supabase.js';
import type { ScheduledPost } from '../types/index.js';

interface CreateScheduleInput {
  video_id: string;
  tiktok_account_id: string;
  scheduled_at: string;
  caption: string;
  hashtags: string[];
  visibility: 'public' | 'friends' | 'private';
}

interface UpdateScheduleInput {
  scheduled_at?: string;
  caption?: string;
  hashtags?: string[];
  visibility?: 'public' | 'friends' | 'private';
  status?: 'pending' | 'uploading' | 'published' | 'failed';
}

export async function list(): Promise<ScheduledPost[]> {
  const { data, error } = await supabase
    .from('scheduled_posts')
    .select('*')
    .order('scheduled_at', { ascending: true });

  if (error) throw error;
  return data as ScheduledPost[];
}

export async function create(input: CreateScheduleInput): Promise<ScheduledPost> {
  const { data, error } = await supabase
    .from('scheduled_posts')
    .insert({
      ...input,
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw error;
  return data as ScheduledPost;
}

export async function update(id: string, input: UpdateScheduleInput): Promise<ScheduledPost> {
  const { data, error } = await supabase
    .from('scheduled_posts')
    .update(input)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data as ScheduledPost;
}

export async function remove(id: string) {
  const { error } = await supabase
    .from('scheduled_posts')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function getDuePosts(): Promise<ScheduledPost[]> {
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('scheduled_posts')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_at', now);

  if (error) throw error;
  return data as ScheduledPost[];
}
