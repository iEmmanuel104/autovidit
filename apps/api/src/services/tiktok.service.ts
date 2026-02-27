import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import type { TikTokAccount } from '../types/index.js';

export function getAuthUrl(): string {
  const params = new URLSearchParams({
    client_key: env.TIKTOK_CLIENT_KEY,
    redirect_uri: env.TIKTOK_REDIRECT_URI,
    response_type: 'code',
    scope: 'user.info.basic,video.publish,video.upload',
  });

  return `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`;
}

export async function handleCallback(code: string): Promise<TikTokAccount> {
  // Exchange code for tokens
  const tokenResponse = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_key: env.TIKTOK_CLIENT_KEY,
      client_secret: env.TIKTOK_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: env.TIKTOK_REDIRECT_URI,
    }),
  });

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok || tokenData.error) {
    throw new Error(`TikTok auth failed: ${tokenData.error_description || 'Unknown error'}`);
  }

  const { access_token, refresh_token, expires_in, open_id } = tokenData;

  // Fetch user info
  const userResponse = await fetch('https://open.tiktokapis.com/v2/user/info/?fields=display_name,username', {
    headers: { Authorization: `Bearer ${access_token}` },
  });

  const userData = await userResponse.json();
  const username = userData?.data?.user?.username || open_id;

  const expiresAt = new Date(Date.now() + expires_in * 1000).toISOString();

  // Upsert account
  const { data, error } = await supabase
    .from('tiktok_accounts')
    .upsert(
      {
        tiktok_user_id: open_id,
        username,
        access_token,
        refresh_token,
        token_expires_at: expiresAt,
      },
      { onConflict: 'tiktok_user_id' },
    )
    .select()
    .single();

  if (error) throw error;
  return data as TikTokAccount;
}

export async function listAccounts(): Promise<TikTokAccount[]> {
  const { data, error } = await supabase
    .from('tiktok_accounts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as TikTokAccount[];
}

export async function removeAccount(id: string) {
  const { error } = await supabase
    .from('tiktok_accounts')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function uploadVideo(
  videoId: string,
  accountId: string,
  caption: string,
  hashtags: string[],
) {
  // Get account tokens
  const { data: account, error: accErr } = await supabase
    .from('tiktok_accounts')
    .select('*')
    .eq('id', accountId)
    .single();

  if (accErr) throw accErr;

  // Get video output URL
  const { data: video, error: vidErr } = await supabase
    .from('videos')
    .select('output_url')
    .eq('id', videoId)
    .single();

  if (vidErr) throw vidErr;
  if (!video.output_url) {
    throw Object.assign(new Error('Video has no output file'), { statusCode: 400 });
  }

  const fullCaption = `${caption} ${hashtags.map((h) => `#${h}`).join(' ')}`.trim();

  // Step 1: Initialize upload
  const initResponse = await fetch('https://open.tiktokapis.com/v2/post/publish/inbox/video/init/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${account.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      post_info: {
        title: fullCaption,
        privacy_level: 'SELF_ONLY',
        disable_duet: false,
        disable_comment: false,
        disable_stitch: false,
      },
      source_info: {
        source: 'PULL_FROM_URL',
        video_url: video.output_url,
      },
    }),
  });

  const initData = await initResponse.json();

  if (!initResponse.ok || initData.error) {
    throw new Error(`TikTok upload failed: ${initData.error?.message || 'Unknown error'}`);
  }

  // Update video with post ID
  const publishId = initData.data?.publish_id;
  if (publishId) {
    await supabase
      .from('videos')
      .update({ tiktok_post_id: publishId, status: 'published' })
      .eq('id', videoId);
  }

  return { publish_id: publishId };
}
