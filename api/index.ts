import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from '../server/app.ts';

let appPromise: ReturnType<typeof createApp> | null = null;

function getApp() {
  if (!appPromise) {
    appPromise = createApp({
      mountVite: false,
      serveStatic: false,
    }).catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const app = await getApp();
  await new Promise<void>((resolve, reject) => {
    const done = () => {
      res.off('finish', done);
      res.off('close', done);
      res.off('error', onError);
      resolve();
    };
    const onError = (err: Error) => {
      res.off('finish', done);
      res.off('close', done);
      res.off('error', onError);
      reject(err);
    };
    res.once('finish', done);
    res.once('close', done);
    res.once('error', onError);
    app(req, res);
  });
}
