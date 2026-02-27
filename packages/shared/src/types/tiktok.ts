export interface TikTokAccount {
  id: string;
  tiktok_user_id: string;
  username: string;
  access_token: string;
  refresh_token: string;
  token_expires_at: string;
  uploads_today: number;
  created_at: string;
}

export interface ScheduledPost {
  id: string;
  video_id: string;
  tiktok_account_id: string;
  scheduled_at: string;
  status: 'pending' | 'uploading' | 'published' | 'failed';
  caption: string;
  hashtags: string[];
  visibility: 'public' | 'friends' | 'private';
  tiktok_post_id: string | null;
  created_at: string;
}

export interface VideoAnalytics {
  video_id: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  generation_time_seconds: number;
  services_used: string[];
  created_at: string;
}
