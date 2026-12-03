/**
 * Terminal / self-hosted entry point.
 *
 *   npm run dev     → Vite dev server + API (hot reload)
 *   npm run build && npm start   → serves the built app from dist/
 *
 * On Vercel this file is NOT used – see api/index.ts.
 */
import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { createApp } from './server/app.js';
import { createPersistence } from './server/persistence.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const db = createPersistence(path.resolve(__dirname, '.data'));
  const api = createApp(db);

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    api.use(express.static(distDir));
    api.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    api.use(vite.middlewares);
  }

  api.listen(PORT, '0.0.0.0', () => {
    console.log(`Bingo Card Checker running on http://localhost:${PORT}`);
    console.log(`Storage: ${db.kind}${db.kind === 'file' ? ' (.data/store.json)' : ''}`);
    if (isProd && !path.resolve(__dirname, 'dist')) {
      console.log('Tip: run "npm run build" first.');
    }
  });
}

startServer().catch((err) => {
  console.error(err);
  process.exit(1);
});
