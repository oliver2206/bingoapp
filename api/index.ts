/**
 * Vercel serverless entry point. All /api/* requests are routed here
 * (see vercel.json). The static frontend is served from dist/ by Vercel.
 */
import path from 'node:path';
import { createApp } from '../server/app.js';
import { createPersistence } from '../server/persistence.js';

const app = createApp(createPersistence(path.join('/tmp', 'bingo-data')));

export default app;
