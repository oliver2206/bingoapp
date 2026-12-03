import fs from 'node:fs';
import path from 'node:path';
import { Redis } from '@upstash/redis';

/**
 * Minimal async key/value interface. Values are plain strings (JSON).
 *
 * Implementations:
 *  - UpstashPersistence : Vercel / any serverless host (needs Upstash Redis env vars)
 *  - FilePersistence    : running locally in a terminal (.data/store.json)
 *  - MemoryPersistence  : fallback (data is lost on restart / cold start)
 */
export interface Persistence {
  readonly kind: 'upstash' | 'file' | 'memory';
  get(key: string): Promise<string | null>;
  mget(keys: string[]): Promise<(string | null)[]>;
  /** Write several keys at once and delete others. */
  write(set: Record<string, string>, del?: string[]): Promise<void>;
}

class UpstashPersistence implements Persistence {
  readonly kind = 'upstash' as const;
  private redis: Redis;

  constructor(url: string, token: string) {
    // Keep raw strings: we do our own JSON handling.
    this.redis = new Redis({ url, token, automaticDeserialization: false });
  }

  async get(key: string): Promise<string | null> {
    const v = await this.redis.get<string>(key);
    return v === null || v === undefined ? null : String(v);
  }

  async mget(keys: string[]): Promise<(string | null)[]> {
    if (keys.length === 0) return [];
    const vals = await this.redis.mget<(string | null)[]>(...keys);
    return vals.map((v) => (v === null || v === undefined ? null : String(v)));
  }

  async write(set: Record<string, string>, del: string[] = []): Promise<void> {
    const pipe = this.redis.pipeline();
    for (const [k, v] of Object.entries(set)) pipe.set(k, v);
    if (del.length > 0) pipe.del(...del);
    await pipe.exec();
  }
}

class MapPersistence implements Persistence {
  readonly kind: 'file' | 'memory';
  protected data = new Map<string, string>();

  constructor(kind: 'file' | 'memory') {
    this.kind = kind;
  }

  async get(key: string): Promise<string | null> {
    return this.data.get(key) ?? null;
  }

  async mget(keys: string[]): Promise<(string | null)[]> {
    return keys.map((k) => this.data.get(k) ?? null);
  }

  async write(set: Record<string, string>, del: string[] = []): Promise<void> {
    for (const [k, v] of Object.entries(set)) this.data.set(k, v);
    for (const k of del) this.data.delete(k);
    this.flush();
  }

  protected flush(): void {}
}

class FilePersistence extends MapPersistence {
  private file: string;

  constructor(dir: string) {
    super('file');
    this.file = path.resolve(dir, 'store.json');
    try {
      if (fs.existsSync(this.file)) {
        const parsed = JSON.parse(fs.readFileSync(this.file, 'utf8')) as Record<string, string>;
        for (const [k, v] of Object.entries(parsed)) this.data.set(k, v);
      }
    } catch {
      // Corrupt file: start fresh
    }
  }

  protected flush(): void {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(this.data)), 'utf8');
      fs.renameSync(tmp, this.file);
    } catch (err) {
      console.warn('Could not write local data file, continuing in memory:', err);
    }
  }
}

export function createPersistence(dataDir: string): Persistence {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (url && token) {
    return new UpstashPersistence(url, token);
  }

  if (process.env.VERCEL) {
    console.warn(
      '[bingosnap] No Upstash Redis env vars found on Vercel. ' +
        'Data is kept in memory only and WILL be lost between requests. ' +
        'Add an Upstash Redis database in Vercel → Storage.'
    );
    return new MapPersistence('memory');
  }

  return new FilePersistence(dataDir);
}
