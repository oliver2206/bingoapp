import crypto from 'node:crypto';
import express from 'express';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Persistence } from './persistence.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type WinPattern =
  | 'standard'
  | 'four_corners'
  | 'postage_stamp'
  | 'small_diamond'
  | 'plus_sign'
  | 'x_pattern'
  | 'letter_t'
  | 'letter_l'
  | 'letter_m'
  | 'letter_n'
  | 'letter_h'
  | 'letter_u'
  | 'letter_z'
  | 'outer_frame'
  | 'blackout';

interface BingoCard {
  id: string;
  serial?: string;
  name: string;
  grid: (number | null)[][];
}

interface AdminAuthRecord {
  username: string;
  salt: string;
  passwordHash: string;
}

/** Small, frequently-read data. Cards live in separate chunked keys. */
interface Meta {
  calledNumbers: number[];
  winPattern: WinPattern;
  adminAuth: AdminAuthRecord | null;
  sessionSecret: string;
  cardsVersion: number;
  chunkCount: number;
}

interface CallsState {
  calledNumbers: number[];
  winPattern: WinPattern;
  cardsVersion: number;
}

interface PublicGameState extends CallsState {
  cards: BingoCard[];
}

// ---------------------------------------------------------------------------
// Constants & helpers
// ---------------------------------------------------------------------------

const COLUMN_RANGES: Record<number, { min: number; max: number }> = {
  0: { min: 1, max: 15 },
  1: { min: 16, max: 30 },
  2: { min: 31, max: 45 },
  3: { min: 46, max: 60 },
  4: { min: 61, max: 75 },
};

const VALID_PATTERNS: WinPattern[] = [
  'standard',
  'four_corners',
  'postage_stamp',
  'small_diamond',
  'plus_sign',
  'x_pattern',
  'letter_t',
  'letter_l',
  'letter_m',
  'letter_n',
  'letter_h',
  'letter_u',
  'letter_z',
  'outer_frame',
  'blackout',
];

const META_KEY = 'bingo:meta';
const chunkKey = (n: number) => `bingo:cards:${n}`;
const CHUNK_SIZE = 500;
const MAX_CARDS = 10000;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRandomGrid(): (number | null)[][] {
  const columns: number[][] = [];
  for (let col = 0; col < 5; col++) {
    const { min, max } = COLUMN_RANGES[col];
    const pool: number[] = [];
    for (let n = min; n <= max; n++) pool.push(n);
    columns.push(shuffle(pool).slice(0, 5));
  }
  return Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 5 }, (_, col) => {
      if (row === 2 && col === 2) return null;
      return columns[col][row];
    })
  );
}

function generateBulkCards(count: number, startIndex: number): BingoCard[] {
  const safeCount = Math.max(1, Math.min(MAX_CARDS, Math.floor(count)));
  const batchId = Date.now().toString(36);
  const out: BingoCard[] = [];
  for (let i = 0; i < safeCount; i++) {
    const num = startIndex + i;
    const padded = String(num).padStart(4, '0');
    out.push({
      id: `card-${batchId}-${i}`,
      serial: `SN-${padded}`,
      name: `Card #${padded}`,
      grid: generateRandomGrid(),
    });
  }
  return out;
}

const createStarterCards = (): BingoCard[] => generateBulkCards(6000, 1);

function validateCardGrid(grid: unknown): grid is (number | null)[][] {
  if (!Array.isArray(grid) || grid.length !== 5) return false;
  const seen = new Set<number>();
  for (let r = 0; r < 5; r++) {
    const row = grid[r];
    if (!Array.isArray(row) || row.length !== 5) return false;
    for (let c = 0; c < 5; c++) {
      if (r === 2 && c === 2) {
        if (row[c] !== null) return false;
        continue;
      }
      const val = row[c];
      const { min, max } = COLUMN_RANGES[c];
      if (typeof val !== 'number' || !Number.isInteger(val) || val < min || val > max) return false;
      if (seen.has(val)) return false;
      seen.add(val);
    }
  }
  return true;
}

// Compact card encoding so 10,000 cards stay small: [id, serial, name, 24 numbers]
type PackedCard = [string, string, string, number[]];

function packCard(c: BingoCard): PackedCard {
  const flat: number[] = [];
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 5; col++) {
      if (r === 2 && col === 2) continue;
      flat.push(c.grid[r][col] as number);
    }
  }
  return [c.id, c.serial ?? '', c.name, flat];
}

function unpackCard([id, serial, name, flat]: PackedCard): BingoCard {
  const grid: (number | null)[][] = [];
  let i = 0;
  for (let r = 0; r < 5; r++) {
    const row: (number | null)[] = [];
    for (let col = 0; col < 5; col++) {
      row.push(r === 2 && col === 2 ? null : flat[i++]);
    }
    grid.push(row);
  }
  return { id, serial, name, grid };
}

// Password hashing & token helpers
const hashPassword = (password: string, salt: string): string =>
  crypto.scryptSync(password, salt, 64).toString('hex');

function constantTimeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signToken(username: string, secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: username, iat: Date.now(), exp: Date.now() + 12 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string, secret: string): { sub: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!constantTimeStringMatch(sig, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!decoded.sub || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) return null;
    return { sub: decoded.sub };
  } catch {
    return null;
  }
}

function getEnvAdminPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE;
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : null;
}

// ---------------------------------------------------------------------------
// App factory
// ---------------------------------------------------------------------------

export function createApp(db: Persistence) {
  // ----- storage helpers ---------------------------------------------------

  let initPromise: Promise<void> | null = null;

  async function writeCards(cards: BingoCard[], meta: Meta): Promise<void> {
    const set: Record<string, string> = {};
    const chunks = Math.ceil(cards.length / CHUNK_SIZE);
    for (let i = 0; i < chunks; i++) {
      set[chunkKey(i)] = JSON.stringify(
        cards.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE).map(packCard)
      );
    }
    const stale: string[] = [];
    for (let i = chunks; i < meta.chunkCount; i++) stale.push(chunkKey(i));

    meta.chunkCount = chunks;
    meta.cardsVersion = Date.now();
    set[META_KEY] = JSON.stringify(meta);
    await db.write(set, stale);
  }

  async function ensureInitialized(): Promise<void> {
    if (!initPromise) {
      initPromise = (async () => {
        const existing = await db.get(META_KEY);
        if (existing) return;
        const meta: Meta = {
          calledNumbers: [],
          winPattern: 'standard',
          adminAuth: null,
          sessionSecret: crypto.randomBytes(32).toString('hex'),
          cardsVersion: Date.now(),
          chunkCount: 0,
        };
        await writeCards(createStarterCards(), meta);
      })().catch((err) => {
        initPromise = null; // retry on next request
        throw err;
      });
    }
    return initPromise;
  }

  async function loadMeta(): Promise<Meta> {
    await ensureInitialized();
    const raw = await db.get(META_KEY);
    if (!raw) throw new Error('Store is empty after initialization.');
    const m = JSON.parse(raw) as Partial<Meta>;
    return {
      calledNumbers: Array.isArray(m.calledNumbers) ? m.calledNumbers : [],
      winPattern: m.winPattern && VALID_PATTERNS.includes(m.winPattern) ? m.winPattern : 'standard',
      adminAuth: m.adminAuth ?? null,
      sessionSecret: m.sessionSecret ?? '',
      cardsVersion: typeof m.cardsVersion === 'number' ? m.cardsVersion : 0,
      chunkCount: typeof m.chunkCount === 'number' ? m.chunkCount : 0,
    };
  }

  async function saveMeta(meta: Meta): Promise<void> {
    await db.write({ [META_KEY]: JSON.stringify(meta) });
  }

  async function loadCards(meta: Meta): Promise<BingoCard[]> {
    const keys = Array.from({ length: meta.chunkCount }, (_, i) => chunkKey(i));
    const raws = await db.mget(keys);
    const out: BingoCard[] = [];
    for (const raw of raws) {
      if (!raw) continue;
      for (const packed of JSON.parse(raw) as PackedCard[]) out.push(unpackCard(packed));
    }
    return out;
  }

  const callsOf = (m: Meta): CallsState => ({
    calledNumbers: m.calledNumbers,
    winPattern: m.winPattern,
    cardsVersion: m.cardsVersion,
  });

  /** Apply a change to the cards, persist, and respond with the full state. */
  async function mutateCards(
    res: Response,
    change: (cards: BingoCard[], meta: Meta) => BingoCard[]
  ): Promise<void> {
    const meta = await loadMeta();
    const cards = await loadCards(meta);
    const next = change(cards, meta);
    await writeCards(next, meta);
    const state: PublicGameState = { ...callsOf(meta), cards: next };
    res.json(state);
  }

  // ----- middleware --------------------------------------------------------

  const wrap =
    (fn: (req: Request, res: Response) => Promise<void>): RequestHandler =>
    (req, res, next) => {
      fn(req, res).catch((err) => {
        console.error(err);
        if (!res.headersSent) res.status(500).json({ error: 'Server error. Please try again.' });
        else next(err);
      });
    };

  const requireAdmin: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    loadMeta()
      .then((meta) => {
        if (!verifyToken(token, meta.sessionSecret)) {
          res.status(401).json({ error: 'Invalid or expired admin session.' });
          return;
        }
        next();
      })
      .catch((err) => {
        console.error(err);
        res.status(500).json({ error: 'Server error. Please try again.' });
      });
  };

  /** Session secret: SESSION_SECRET env if set, otherwise the one persisted in the store. */
  const secretFor = (meta: Meta): string => {
    const env = process.env.SESSION_SECRET?.trim();
    return env && env.length > 0 ? env : meta.sessionSecret;
  };

  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.disable('x-powered-by');

  // ----- auth ----------------------------------------------------------------

  app.get(
    '/api/auth/status',
    wrap(async (_req, res) => {
      const meta = await loadMeta();
      const envPasscodeConfigured = getEnvAdminPasscode() !== null;
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        setupRequired: !envPasscodeConfigured && meta.adminAuth === null,
        envPasscodeConfigured,
      });
    })
  );

  app.post(
    '/api/auth/setup',
    wrap(async (req, res) => {
      const meta = await loadMeta();
      if (getEnvAdminPasscode() !== null || meta.adminAuth !== null) {
        res.status(409).json({ error: 'Admin login is already configured.' });
        return;
      }
      const { username, password } = req.body as { username?: unknown; password?: unknown };
      if (typeof username !== 'string' || username.trim().length < 2 || username.trim().length > 40) {
        res.status(400).json({ error: 'Username must be 2–40 characters.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 4 || password.length > 100) {
        res.status(400).json({ error: 'Password must be at least 4 characters.' });
        return;
      }
      const cleanUser = username.trim();
      const salt = crypto.randomBytes(16).toString('hex');
      meta.adminAuth = { username: cleanUser, salt, passwordHash: hashPassword(password, salt) };
      await saveMeta(meta);
      res.json({ token: signToken(cleanUser, secretFor(meta)), username: cleanUser });
    })
  );

  app.post(
    '/api/auth/login',
    wrap(async (req, res) => {
      const { username, password } = req.body as { username?: unknown; password?: unknown };
      if (typeof username !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Username and password are required.' });
        return;
      }
      const meta = await loadMeta();
      const cleanUser = username.trim();
      const envPasscode = getEnvAdminPasscode();

      if (envPasscode !== null) {
        const expectedUser = meta.adminAuth?.username ?? 'admin';
        if (
          !constantTimeStringMatch(cleanUser, expectedUser) ||
          !constantTimeStringMatch(password, envPasscode)
        ) {
          res.status(401).json({ error: 'Invalid admin username or password.' });
          return;
        }
        res.json({ token: signToken(cleanUser, secretFor(meta)), username: cleanUser });
        return;
      }

      if (!meta.adminAuth) {
        res.status(409).json({ error: 'Admin account has not been set up yet.' });
        return;
      }
      const attemptedHash = hashPassword(password, meta.adminAuth.salt);
      if (
        !constantTimeStringMatch(cleanUser, meta.adminAuth.username) ||
        !constantTimeStringMatch(attemptedHash, meta.adminAuth.passwordHash)
      ) {
        res.status(401).json({ error: 'Invalid admin username or password.' });
        return;
      }
      res.json({
        token: signToken(meta.adminAuth.username, secretFor(meta)),
        username: meta.adminAuth.username,
      });
    })
  );

  app.post(
    '/api/auth/credentials',
    requireAdmin,
    wrap(async (req, res) => {
      if (getEnvAdminPasscode() !== null) {
        res.status(400).json({
          error: 'Admin passcode is managed by environment secrets and cannot be changed here.',
        });
        return;
      }
      const { username, password } = req.body as { username?: unknown; password?: unknown };
      if (typeof username !== 'string' || username.trim().length < 2 || username.trim().length > 40) {
        res.status(400).json({ error: 'Username must be 2–40 characters.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 4 || password.length > 100) {
        res.status(400).json({ error: 'Password must be at least 4 characters.' });
        return;
      }
      const meta = await loadMeta();
      const cleanUser = username.trim();
      const salt = crypto.randomBytes(16).toString('hex');
      meta.adminAuth = { username: cleanUser, salt, passwordHash: hashPassword(password, salt) };
      await saveMeta(meta);
      res.json({ token: signToken(cleanUser, secretFor(meta)), username: cleanUser });
    })
  );

  // ----- public state (polled by the client) -------------------------------------

  // Tiny payload, polled every few seconds. The short CDN cache on Vercel means
  // many viewers share one response, keeping database reads low.
  app.get(
    '/api/calls',
    wrap(async (_req, res) => {
      const meta = await loadMeta();
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=2');
      res.json(callsOf(meta));
    })
  );

  app.get(
    '/api/state',
    wrap(async (_req, res) => {
      const meta = await loadMeta();
      const cards = await loadCards(meta);
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=2');
      const state: PublicGameState = { ...callsOf(meta), cards };
      res.json(state);
    })
  );

  // ----- admin: calls & pattern ------------------------------------------------------

  app.post(
    '/api/call/toggle',
    requireAdmin,
    wrap(async (req, res) => {
      const { num } = req.body as { num?: unknown };
      if (typeof num !== 'number' || !Number.isInteger(num) || num < 1 || num > 75) {
        res.status(400).json({ error: 'Number must be an integer between 1 and 75.' });
        return;
      }
      const meta = await loadMeta();
      meta.calledNumbers = meta.calledNumbers.includes(num)
        ? meta.calledNumbers.filter((n) => n !== num)
        : [...meta.calledNumbers, num];
      await saveMeta(meta);
      res.json(callsOf(meta));
    })
  );

  app.post(
    '/api/call/draw',
    requireAdmin,
    wrap(async (_req, res) => {
      const meta = await loadMeta();
      const called = new Set(meta.calledNumbers);
      const available: number[] = [];
      for (let n = 1; n <= 75; n++) if (!called.has(n)) available.push(n);
      if (available.length > 0) {
        const picked = available[Math.floor(Math.random() * available.length)];
        meta.calledNumbers = [...meta.calledNumbers, picked];
        await saveMeta(meta);
      }
      res.json(callsOf(meta));
    })
  );

  app.post(
    '/api/call/undo',
    requireAdmin,
    wrap(async (_req, res) => {
      const meta = await loadMeta();
      if (meta.calledNumbers.length > 0) {
        meta.calledNumbers = meta.calledNumbers.slice(0, -1);
        await saveMeta(meta);
      }
      res.json(callsOf(meta));
    })
  );

  app.post(
    '/api/call/clear',
    requireAdmin,
    wrap(async (_req, res) => {
      const meta = await loadMeta();
      meta.calledNumbers = [];
      await saveMeta(meta);
      res.json(callsOf(meta));
    })
  );

  app.post(
    '/api/pattern',
    requireAdmin,
    wrap(async (req, res) => {
      const { winPattern } = req.body as { winPattern?: unknown };
      if (typeof winPattern !== 'string' || !VALID_PATTERNS.includes(winPattern as WinPattern)) {
        res.status(400).json({ error: 'Invalid win pattern.' });
        return;
      }
      const meta = await loadMeta();
      meta.winPattern = winPattern as WinPattern;
      await saveMeta(meta);
      res.json(callsOf(meta));
    })
  );

  // ----- admin: cards -----------------------------------------------------------------

  // NOTE: fixed paths (/bulk, /import, /reset-starter) are registered before /:id routes.

  app.post(
    '/api/cards/bulk',
    requireAdmin,
    wrap(async (req, res) => {
      const { mode, count } = req.body as { mode?: unknown; count?: unknown };
      if (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > MAX_CARDS) {
        res.status(400).json({ error: 'Count must be between 1 and 10,000.' });
        return;
      }
      if (mode !== 'append' && mode !== 'replace') {
        res.status(400).json({ error: 'Mode must be append or replace.' });
        return;
      }
      const meta = await loadMeta();
      let next: BingoCard[];
      if (mode === 'replace') {
        next = generateBulkCards(count, 1);
      } else {
        const existing = await loadCards(meta);
        const maxAllowed = Math.max(0, MAX_CARDS - existing.length);
        if (maxAllowed === 0) {
          res.status(400).json({ error: 'Maximum of 10,000 cards reached.' });
          return;
        }
        next = [...existing, ...generateBulkCards(Math.min(count, maxAllowed), existing.length + 1)];
      }
      await writeCards(next, meta);
      res.json({ ...callsOf(meta), cards: next } satisfies PublicGameState);
    })
  );

  app.post(
    '/api/cards/import',
    requireAdmin,
    wrap(async (req, res) => {
      const { mode, cards: rawCards } = req.body as { mode?: unknown; cards?: unknown };
      if (mode !== 'append' && mode !== 'replace') {
        res.status(400).json({ error: 'Mode must be append or replace.' });
        return;
      }
      if (!Array.isArray(rawCards) || rawCards.length === 0 || rawCards.length > MAX_CARDS) {
        res.status(400).json({ error: 'Import must include between 1 and 10,000 cards.' });
        return;
      }

      const meta = await loadMeta();
      const existing = mode === 'append' ? await loadCards(meta) : [];
      const batchId = Date.now().toString(36);
      const startOffset = existing.length;
      const validCards: BingoCard[] = [];

      for (let i = 0; i < rawCards.length; i++) {
        const item = rawCards[i] as { name?: unknown; serial?: unknown; grid?: unknown };
        if (!item || !validateCardGrid(item.grid)) {
          res.status(400).json({ error: `Imported card at index ${i} has an invalid 5x5 grid.` });
          return;
        }
        const padded = String(startOffset + validCards.length + 1).padStart(4, '0');
        const cleanName =
          typeof item.name === 'string' && item.name.trim().length > 0 && item.name.trim().length <= 60
            ? item.name.trim()
            : `Card #${padded}`;
        const cleanSerial =
          typeof item.serial === 'string' &&
          item.serial.trim().length > 0 &&
          item.serial.trim().length <= 30
            ? item.serial.trim()
            : `SN-${padded}`;
        validCards.push({
          id: `pdf-${batchId}-${i}`,
          serial: cleanSerial,
          name: cleanName,
          grid: item.grid,
        });
      }

      let next: BingoCard[];
      if (mode === 'replace') {
        next = validCards;
      } else {
        const maxAllowed = Math.max(0, MAX_CARDS - existing.length);
        if (maxAllowed === 0) {
          res.status(400).json({ error: 'Maximum of 10,000 cards reached.' });
          return;
        }
        next = [...existing, ...validCards.slice(0, maxAllowed)];
      }
      await writeCards(next, meta);
      res.json({ ...callsOf(meta), cards: next } satisfies PublicGameState);
    })
  );

  app.post(
    '/api/cards/reset-starter',
    requireAdmin,
    wrap(async (_req, res) => {
      await mutateCards(res, () => createStarterCards());
    })
  );

  app.post(
    '/api/cards',
    requireAdmin,
    wrap(async (req, res) => {
      const { name, serial, grid } = req.body as { name?: unknown; serial?: unknown; grid?: unknown };
      if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 60) {
        res.status(400).json({ error: 'Card name must be 1–60 characters.' });
        return;
      }
      if (serial !== undefined && (typeof serial !== 'string' || serial.trim().length > 30)) {
        res.status(400).json({ error: 'Serial number must be 30 characters or fewer.' });
        return;
      }
      if (!validateCardGrid(grid)) {
        res.status(400).json({ error: 'Invalid 5x5 Bingo card numbers.' });
        return;
      }
      await mutateCards(res, (cards) => {
        const cleanSerial =
          typeof serial === 'string' && serial.trim().length > 0
            ? serial.trim()
            : `SN-${String(cards.length + 1).padStart(4, '0')}`;
        return [
          ...cards,
          {
            id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            serial: cleanSerial,
            name: name.trim(),
            grid,
          },
        ];
      });
    })
  );

  app.delete(
    '/api/cards',
    requireAdmin,
    wrap(async (_req, res) => {
      await mutateCards(res, () => []);
    })
  );

  app.put(
    '/api/cards/:id',
    requireAdmin,
    wrap(async (req, res) => {
      const id = req.params.id;
      const { name, serial, grid } = req.body as { name?: unknown; serial?: unknown; grid?: unknown };
      if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 60) {
        res.status(400).json({ error: 'Card name must be 1–60 characters.' });
        return;
      }
      if (
        serial !== undefined &&
        (typeof serial !== 'string' || serial.trim().length === 0 || serial.trim().length > 30)
      ) {
        res.status(400).json({ error: 'Serial number must be 1–30 characters.' });
        return;
      }
      if (!validateCardGrid(grid)) {
        res.status(400).json({ error: 'Invalid 5x5 Bingo card numbers.' });
        return;
      }
      const meta = await loadMeta();
      const cards = await loadCards(meta);
      if (!cards.some((c) => c.id === id)) {
        res.status(404).json({ error: 'Card not found.' });
        return;
      }
      const next = cards.map((c) =>
        c.id === id
          ? {
              ...c,
              name: name.trim(),
              serial: typeof serial === 'string' && serial.trim().length > 0 ? serial.trim() : c.serial,
              grid,
            }
          : c
      );
      await writeCards(next, meta);
      res.json({ ...callsOf(meta), cards: next } satisfies PublicGameState);
    })
  );

  app.post(
    '/api/cards/:id/randomize',
    requireAdmin,
    wrap(async (req, res) => {
      const id = req.params.id;
      const meta = await loadMeta();
      const cards = await loadCards(meta);
      if (!cards.some((c) => c.id === id)) {
        res.status(404).json({ error: 'Card not found.' });
        return;
      }
      const next = cards.map((c) => (c.id === id ? { ...c, grid: generateRandomGrid() } : c));
      await writeCards(next, meta);
      res.json({ ...callsOf(meta), cards: next } satisfies PublicGameState);
    })
  );

  app.post(
    '/api/cards/:id/duplicate',
    requireAdmin,
    wrap(async (req, res) => {
      const id = req.params.id;
      const meta = await loadMeta();
      const cards = await loadCards(meta);
      const target = cards.find((c) => c.id === id);
      if (!target) {
        res.status(404).json({ error: 'Card not found.' });
        return;
      }
      const copy: BingoCard = {
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        serial: `SN-${String(cards.length + 1).padStart(4, '0')}`,
        name: `${target.name} (Copy)`,
        grid: target.grid.map((row) => [...row]),
      };
      const next = [...cards, copy];
      await writeCards(next, meta);
      res.json({ ...callsOf(meta), cards: next } satisfies PublicGameState);
    })
  );

  app.delete(
    '/api/cards/:id',
    requireAdmin,
    wrap(async (req, res) => {
      const id = req.params.id;
      await mutateCards(res, (cards) => cards.filter((c) => c.id !== id));
    })
  );

  // Unknown /api routes → JSON 404 (instead of falling through to the SPA)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  return app;
}
