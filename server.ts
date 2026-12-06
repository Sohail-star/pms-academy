import 'dotenv/config';
import fs from 'node:fs/promises';
import { createApp } from './server/app.ts';
import { UPLOAD_DIR, checkDatabaseHealth, shutdownDatabase } from './server/store.ts';

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  await checkDatabaseHealth();
  if (!process.env.VERCEL) {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  }

  const app = await createApp({
    mountVite: !isProd,
    serveStatic: isProd,
  });

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`PMS Academy server listening on http://0.0.0.0:${port}`);
  });

  const handleShutdown = async (signal: string) => {
    console.log(`Received ${signal}, flushing database...`);
    server.close();
    await shutdownDatabase();
    process.exit(0);
  };

  process.once('SIGINT', () => void handleShutdown('SIGINT'));
  process.once('SIGTERM', () => void handleShutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start PMS Academy server:', err);
  process.exit(1);
});
