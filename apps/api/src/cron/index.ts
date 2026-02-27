import cron from 'node-cron';
import { resetDailyQuotas, resetMonthlyQuotas } from './quota-reset.js';
import { checkDueSchedules } from './schedule-check.js';
import { keepalivePing } from './keepalive.js';

export function initCronJobs() {
  // Reset daily quotas at midnight UTC
  cron.schedule('0 0 * * *', async () => {
    console.log('[Cron] Running daily quota reset');
    await resetDailyQuotas();
  });

  // Reset monthly quotas on 1st of each month at midnight UTC
  cron.schedule('0 0 1 * *', async () => {
    console.log('[Cron] Running monthly quota reset');
    await resetMonthlyQuotas();
  });

  // Check for due scheduled posts every minute
  cron.schedule('* * * * *', async () => {
    await checkDueSchedules();
  });

  // Keepalive ping every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    console.log('[Cron] Running keepalive ping');
    await keepalivePing();
  });

  console.log('Cron jobs initialized');
}
