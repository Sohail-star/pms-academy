import 'dotenv/config';
import fs from 'node:fs/promises';
import http from 'node:http';
import { createApp } from './server/app.ts';
import { enableLocalSqliteFallback, isPostgresConfigured } from './server/postgres.ts';
import { UPLOAD_DIR, checkDatabaseHealth, shutdownDatabase } from './server/store.ts';

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const envPort = Number(process.env.PORT);
  const port =
    defaultAppPort > 0
      ? defaultAppPort
      : isProd && envPort > 0 && envPort !== nginxPort
      ? envPort
      : 3000;

  try {
    await checkDatabaseHealth();
  } catch (err) {
    if (!process.env.VERCEL && !isProd && isPostgresConfigured()) {
      const reason = err instanceof Error ? err.message : String(err);
      console.warn(
        `PostgreSQL connection failed in local development (${reason}). Falling back to local SQLite (data/pms-academy.db).`
      );
      enableLocalSqliteFallback();
      await checkDatabaseHealth();
    } else {
      throw err;
    }
  }
  if (!process.env.VERCEL) {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  }

  const server = http.createServer();
  const app = await createApp({
    mountVite: !isProd,
    serveStatic: isProd,
    httpServer: server,
  });
  server.on('request', app);

  server.on('error', (err) => {
    console.error(`PMS Academy server failed to listen on port ${port}:`, err);
    process.exit(1);
  });
  server.listen(port, '0.0.0.0', () => {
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
