import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { authenticate } from './auth.js';
import { authRouter, usersRouter, studentsRouter } from './routes/users.js';
import { academicsRouter } from './routes/academics.js';
import { feesRouter } from './routes/fees.js';
import { payrollRouter } from './routes/payroll.js';
import { libraryRouter } from './routes/library.js';
import { transportRouter } from './routes/transport.js';
import { miscRouter, UPLOAD_DIR, MAX_UPLOAD_MB, PRIVATE_PREFIX, setUploadLoader } from './routes/misc.js';
import { expensesRouter } from './routes/expenses.js';
import { careerRouter, careerPublicRouter } from './routes/career.js';
import { cameraRouter, cameraDeviceRouter } from './routes/camera.js';
import { structureRouter } from './routes/structure.js';
import { communityRouter } from './routes/community.js';
import { documentsRouter } from './routes/documents.js';
import { leadsRouter, publicRouter } from './routes/leads.js';

const safeDecode = (p) => { try { return decodeURIComponent(p); } catch { return p; } };

/**
 * Builds the Express app. Options:
 *  webDir     – folder with the built website to serve (normal server only)
 *  loadUpload – async (name) => { body, contentType } | null, for uploads stored outside the local disk
 */
export function createApp({ webDir, loadUpload } = {}) {
  const app = express();
  app.use(cors()); // the mobile apps call the API from capacitor://localhost / https://localhost
  app.use(express.json({ limit: '2mb' }));
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  if (loadUpload) setUploadLoader(loadUpload);
  // Private files (expense receipts) are only available through permission-checked API routes.
  app.use('/uploads', (req, res, next) => (safeDecode(req.path).replace(/^\/+/, '').startsWith(PRIVATE_PREFIX) ? res.status(404).json({ error: 'File not found' }) : next()));
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRouter);
  app.use('/api', publicRouter); // public admission enquiry form (no login)
  app.use('/api', careerPublicRouter); // public course finder (no login), like the reference website
  app.use('/api/camera/device', cameraDeviceRouter); // camera devices sign in with their own key, not a user login
  app.use('/api', (req, res, next) => (req.path === '/settings/public' || req.path.startsWith('/public/') ? next() : authenticate(req, res, next)));
  app.use('/api/users', usersRouter);
  app.use('/api/students', studentsRouter);
  app.use('/api/fees', feesRouter);
  app.use('/api/payroll', payrollRouter);
  app.use('/api/library', libraryRouter);
  app.use('/api/transport', transportRouter);
  app.use('/api', structureRouter);
  app.use('/api', communityRouter);
  app.use('/api', documentsRouter);
  app.use('/api', leadsRouter);
  app.use('/api', expensesRouter);
  app.use('/api', careerRouter);
  app.use('/api', cameraRouter);
  app.use('/api', academicsRouter);
  app.use('/api', miscRouter);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  if (loadUpload) app.get('/uploads/:name', async (req, res) => {
    if (req.params.name.startsWith(PRIVATE_PREFIX)) return res.status(404).json({ error: 'File not found' });
    const f = await loadUpload(req.params.name);
    if (!f) return res.status(404).json({ error: 'File not found' });
    res.set('Content-Type', f.contentType || 'application/octet-stream').set('Cache-Control', 'public, max-age=604800').send(f.body);
  });

  // Serve the built website (client/dist) from the same server
  if (webDir && fs.existsSync(webDir)) {
    app.use(express.static(webDir));
    app.get(/^(?!\/(api|uploads)\/).*/, (req, res) => res.sendFile(path.join(webDir, 'index.html')));
  }

  app.use((err, req, res, next) => {
    const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 400 : 500);
    if (status >= 500) console.error(err);
    let msg = err.message;
    if (err.code === 'LIMIT_FILE_SIZE') msg = `File is too large (max ${MAX_UPLOAD_MB} MB). For videos, paste a YouTube link instead.`;
    else if (/UNIQUE constraint/.test(msg)) msg = 'A record with these details already exists';
    else if (status >= 500) msg = 'Something went wrong on the server';
    res.status(status).json({ error: msg });
  });
  return app;
}
