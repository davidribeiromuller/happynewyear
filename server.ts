import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  RateLimiter,
  createSessionExpiry,
  extractBearerToken,
  getExtensionForMimeType,
  hashPassword,
  isValidAdminPasswordStrength,
  resolveSafeUploadPath,
  signSessionToken,
  validateGiftPayload,
  verifyEnvPassword,
  verifyPasswordAgainstHash,
  verifySessionToken,
} from './server/auth.ts';
import type { StoredAdminCredential } from './server/auth.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = path.resolve(process.cwd());
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const GIFT_DATA_FILE = path.resolve(DATA_DIR, 'gift-content.json');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const revokedTokens = new Set<string>();
const rateLimiter = new RateLimiter();

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function createDefaultServerGiftData() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    opening: {
      headline: 'Happy New Year',
      subtitle: '13 de julho de 2026 — 31 de dezembro de 2026',
      letterTitle: 'Happy New Year, My Love!',
      letterBody:
        'Before you open this, I just want to remind you how much you mean to me and how grateful I am for you. I put this together with so much love.',
      letterSignature: '',
      publishedUrl: '',
    },
    timeline: [],
    frozen: {
      id: 'frozen',
      title: 'THE FROZEN PROJECT',
      subtitle: 'Retrospectiva do aplicativo Frozen — da primeira ideia à forma final.',
      specialMessage: '',
      phases: [
        { id: 'fr-1', key: 'apresentacao', label: '01. Apresentação', title: 'Apresentação do projeto', content: '', media: [] },
        { id: 'fr-2', key: 'motivo', label: '02. Motivo', title: 'Motivo de sua criação', content: '', media: [] },
        { id: 'fr-3', key: 'ideias', label: '03. Primeiras ideias', title: 'Primeiras ideias e esboços', content: '', media: [] },
        { id: 'fr-4', key: 'desenvolvimento', label: '04. Desenvolvimento', title: 'Processo de desenvolvimento', content: '', media: [] },
        { id: 'fr-5', key: 'interface', label: '05. Interface', title: 'Evolução da interface', content: '', media: [] },
        { id: 'fr-6', key: 'funcionalidades', label: '06. Funcionalidades', title: 'Funcionalidades criadas', content: '', media: [] },
        { id: 'fr-7', key: 'momentos', label: '07. Momentos', title: 'Momentos importantes', content: '', media: [] },
        { id: 'fr-8', key: 'registros', label: '08. Telas e registros', title: 'Fotografias e capturas de tela', content: '', media: [] },
        { id: 'fr-9', key: 'resultado', label: '09. Resultado final', title: 'Resultado final', content: '', media: [] },
      ],
    },
    thomas: {
      id: 'thomas',
      title: "THOMAS' BIRTHDAY PROJECT",
      subtitle: 'Retrospectiva do aplicativo criado para o aniversário do Thomas.',
      specialMessage: '',
      phases: [
        { id: 'th-1', key: 'apresentacao', label: '01. Apresentação', title: 'Apresentação do aplicativo', content: '', media: [] },
        { id: 'th-2', key: 'ideia', label: '02. Ideia inicial', title: 'Ideia inicial', content: '', media: [] },
        { id: 'th-3', key: 'objetivo', label: '03. Objetivo', title: 'Objetivo do projeto', content: '', media: [] },
        { id: 'th-4', key: 'desenvolvimento', label: '04. Desenvolvimento', title: 'Desenvolvimento e construção', content: '', media: [] },
        { id: 'th-5', key: 'design', label: '05. Design', title: 'Design e identidade visual', content: '', media: [] },
        { id: 'th-6', key: 'funcionalidades', label: '06. Funcionalidades', title: 'Funcionalidades desenvolvidas', content: '', media: [] },
        { id: 'th-7', key: 'telas', label: '07. Telas', title: 'Telas do aplicativo', content: '', media: [] },
        { id: 'th-8', key: 'registros', label: '08. Registros', title: 'Fotografias e registros', content: '', media: [] },
        { id: 'th-9', key: 'resultado', label: '09. Resultado final', title: 'Resultado final', content: '', media: [] },
      ],
    },
    gallery: [],
    wrapped: {
      favoriteMomentsNote: '',
      importantDatesNote: '',
      specialSongsNote: '',
      definingExperiencesNote: '',
      yearClosingWord: '',
    },
    gifts: [
      { id: 'gift-0', digit: '2', index: 0, label: 'Primeiro número', title: 'Uma promessa para 2027', message: '', type: 'Promessa' },
      { id: 'gift-1', digit: '0', index: 1, label: 'Segundo número', title: 'Um desejo para nós', message: '', type: 'Desejo' },
      { id: 'gift-2', digit: '2', index: 2, label: 'Terceiro número', title: 'Uma experiência que queremos viver', message: '', type: 'Experiência' },
      { id: 'gift-3', digit: '7', index: 3, label: 'Quarto número', title: 'Uma mensagem guardada para 2027', message: '', type: 'Mensagem' },
    ],
    finalLetter: {
      title: 'Happy New Year, My Love!',
      date: '31 de dezembro de 2026',
      body: '',
      signature: '',
      photoSrc: '',
      photoCaption: '',
    },
    music: {
      title: '',
      artist: '',
      coverSrc: '',
      audioSrc: '',
    },
  };
}

function readGiftDataFromDisk() {
  if (!fs.existsSync(GIFT_DATA_FILE)) {
    const initial = createDefaultServerGiftData();
    writeJsonAtomic(GIFT_DATA_FILE, initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(GIFT_DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (validateGiftPayload(parsed)) {
      return parsed;
    }
  } catch {
    // Do not wipe existing file on parse error; return default read view safely
  }
  return createDefaultServerGiftData();
}

function writeJsonAtomic(filePath: string, data: unknown) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function getEnvAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || '';
}

function readStoredAdminCredential(): StoredAdminCredential | null {
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')) as StoredAdminCredential;
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function isRequestAuthenticated(req: Request): boolean {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return false;
  return verifySessionToken(token, SESSION_SECRET, revokedTokens);
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!isRequestAuthenticated(req)) {
    res.status(401).json({
      error: 'Acesso negado. Esta ação exige autorização administrativa.',
    });
    return;
  }
  next();
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Baseline HTTP security headers (omit X-Frame-Options for preview iframe compatibility)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Strict JSON body cap for gift updates / media uploads
app.use('/api/admin', express.json({ limit: '25mb' }));
app.use('/api/gift', express.json({ limit: '1mb' }));

// ============================================================
// PUBLIC READ-ONLY ROUTES (Visitors via QR Code — NO login)
// ============================================================

app.get('/api/gift', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const content = readGiftDataFromDisk();
  res.json(content);
});

// Defense-in-depth: explicitly block any direct mutation attempts on public routes
app.all('/api/gift', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    next();
    return;
  }
  res.status(403).json({
    error: 'Modo visitante: somente leitura. Alterações exigem autorização administrativa.',
  });
});

app.get('/api/media/:filename', (req, res) => {
  const safePath = resolveSafeUploadPath(UPLOADS_DIR, req.params.filename);
  if (!safePath || !fs.existsSync(safePath)) {
    res.status(404).json({ error: 'Arquivo não encontrado.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(safePath);
});

app.all('/api/media/:filename', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    next();
    return;
  }
  res.status(403).json({
    error: 'Modo visitante: arquivos protegidos contra alteração ou exclusão.',
  });
});

// ============================================================
// ADMIN AUTHENTICATION & PROTECTED WRITE ROUTES
// (Never linked in public UI; zero credentials sent to clients)
// ============================================================

app.get('/api/admin/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const envConfigured = getEnvAdminPassword().length > 0;
  const storedCred = readStoredAdminCredential();
  const setupRequired = !envConfigured && !storedCred;
  const authenticated = isRequestAuthenticated(req);
  res.json({
    configured: envConfigured || Boolean(storedCred),
    setupRequired,
    authenticated,
  });
});

app.post('/api/admin/setup', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const ip = getClientIp(req);
  if (rateLimiter.isBlocked(ip)) {
    res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
    return;
  }

  // Once ADMIN_PASSWORD env var is set or an admin hash already exists, setup is permanently locked
  if (getEnvAdminPassword().length > 0 || readStoredAdminCredential()) {
    res.status(403).json({
      error: 'A senha administrativa já está configurada.',
    });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!isValidAdminPasswordStrength(password)) {
    rateLimiter.recordFailure(ip);
    res.status(400).json({
      error: 'Escolha uma senha administrativa com pelo menos 8 caracteres.',
    });
    return;
  }

  const credential = hashPassword(password);
  writeJsonAtomic(ADMIN_AUTH_FILE, credential);
  rateLimiter.clear(ip);

  const expiresAt = createSessionExpiry();
  const token = signSessionToken(SESSION_SECRET, expiresAt);
  res.status(201).json({ token, expiresAt });
});

app.post('/api/admin/login', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const ip = getClientIp(req);
  if (rateLimiter.isBlocked(ip)) {
    res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const envPass = getEnvAdminPassword();
  let ok = false;

  // Configured ADMIN_PASSWORD env secret always takes precedence over claimed fallback hash
  if (envPass.length > 0) {
    ok = verifyEnvPassword(password, envPass);
  } else {
    const stored = readStoredAdminCredential();
    if (!stored) {
      res.status(409).json({
        error: 'Configure a senha administrativa inicial antes de entrar.',
      });
      return;
    }
    ok = verifyPasswordAgainstHash(password, stored);
  }

  if (!ok) {
    rateLimiter.recordFailure(ip);
    res.status(401).json({ error: 'Credencial administrativa inválida.' });
    return;
  }

  rateLimiter.clear(ip);
  const expiresAt = createSessionExpiry();
  const token = signSessionToken(SESSION_SECRET, expiresAt);
  res.json({ token, expiresAt });
});

app.post('/api/admin/logout', (req, res) => {
  const token = extractBearerToken(req.headers.authorization);
  if (token) {
    revokedTokens.add(token);
  }
  res.json({ ok: true });
});

app.put('/api/admin/gift', requireAdmin, (req, res) => {
  if (!validateGiftPayload(req.body)) {
    res.status(400).json({ error: 'Estrutura de dados inválida ou mídia não permitida.' });
    return;
  }
  const updated = {
    ...req.body,
    updatedAt: new Date().toISOString(),
  };
  writeJsonAtomic(GIFT_DATA_FILE, updated);
  res.json({ ok: true, updatedAt: updated.updatedAt });
});

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Formato de arquivo inválido.' });
    return;
  }

  const mimeType = match[1];
  const ext = getExtensionForMimeType(mimeType);
  if (!ext) {
    res.status(400).json({ error: 'Tipo de arquivo não suportado.' });
    return;
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 15 * 1024 * 1024) {
    res.status(413).json({ error: 'Arquivo deve ter entre 1 byte e 15 MB.' });
    return;
  }

  const filename = `${crypto.randomUUID()}${ext}`;
  const safePath = resolveSafeUploadPath(UPLOADS_DIR, filename);
  if (!safePath) {
    res.status(400).json({ error: 'Nome de arquivo inválido.' });
    return;
  }

  fs.writeFileSync(safePath, buffer);
  res.status(201).json({
    url: `/api/media/${filename}`,
    filename,
    kind: mimeType.startsWith('video/')
      ? 'video'
      : mimeType.startsWith('audio/')
        ? 'audio'
        : 'image',
  });
});

app.delete('/api/admin/media/:filename', requireAdmin, (req, res) => {
  const safePath = resolveSafeUploadPath(UPLOADS_DIR, req.params.filename);
  if (!safePath) {
    res.status(400).json({ error: 'Nome de arquivo inválido.' });
    return;
  }
  if (!fs.existsSync(safePath)) {
    res.status(404).json({ error: 'Arquivo não encontrado.' });
    return;
  }
  fs.unlinkSync(safePath);
  res.json({ ok: true });
});

// Block unknown /api routes cleanly with JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint não encontrado.' });
});

// ============================================================
// FRONTEND SERVING (Vite dev middleware or static dist/)
// ============================================================

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Happy New Year 2027 server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
