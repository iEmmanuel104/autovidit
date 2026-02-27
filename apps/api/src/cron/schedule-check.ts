import * as scheduleService from '../services/schedule.service.js';
import * as tiktokService from '../services/tiktok.service.js';

export async function checkDueSchedules() {
  try {
    const duePosts = await scheduleService.getDuePosts();

    if (duePosts.length === 0) return;

    console.log(`Found ${duePosts.length} due scheduled posts`);

    for (const post of duePosts) {
      try {
        // Mark as uploading
        await scheduleService.update(post.id, { status: 'uploading' });

        // Trigger upload
        await tiktokService.uploadVideo(
          post.video_id,
          post.tiktok_account_id,
          post.caption,
          post.hashtags,
        );

        // Mark as published
        await scheduleService.update(post.id, { status: 'published' });
        console.log(`Published scheduled post ${post.id}`);
      } catch (err) {
        console.error(`Failed to publish scheduled post ${post.id}:`, (err as Error).message);
        await scheduleService.update(post.id, { status: 'failed' });
      }
    }
  } catch (err) {
    console.error('Schedule check failed:', (err as Error).message);
  }
}
