import { app } from './app.js';
import { env } from './config/env.js';
import { initCronJobs } from './cron/index.js';

const start = async () => {
  initCronJobs();

  app.listen(env.API_PORT, () => {
    console.log(`AutoVidit API running at ${env.API_URL}`);
  });
};

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
