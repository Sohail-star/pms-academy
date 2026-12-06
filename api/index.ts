import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from '../server/app.ts';

const appPromise = createApp({
  mountVite: false,
  serveStatic: false,
});

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const app = await appPromise;
  app(req, res);
}
