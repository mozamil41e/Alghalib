import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import routes from './routes/index.js';
import { backendRoot, corsOrigins, isTest } from './config/env.js';
import { language } from './middlewares/language.middleware.js';
import { errorHandler, notFound } from './middlewares/error.middleware.js';
import ApiError from './utils/ApiError.js';

const docsDir = path.join(backendRoot, 'docs');
const frontendDist = path.join(backendRoot, '..', 'frontend', 'dist');
const WINDOW_MS = 15 * 60 * 1000;

function limiter({ limit, code, skipSuccessfulRequests = false, keyGenerator }) {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit,
    skipSuccessfulRequests,
    keyGenerator,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) => next(new ApiError(429, code)),
  });
}

/**
 * @param {object} [options]
 * @param {boolean} [options.rateLimits] حدود الطلبات (معطّلة افتراضياً في الاختبارات فقط)
 * @param {string[]} [options.origins] أصول CORS المسموحة
 * @param {string} [options.frontendDir] مجلد واجهة React المبنية
 */
export function createApp({ rateLimits = !isTest, origins = corsOrigins(), frontendDir = frontendDist } = {}) {
  const app = express();

  // عدد الوسطاء أمام التطبيق (Hostinger)، ليكون req.ip عنوان العميل لا عنوان الوسيط
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));
  else if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

  app.use(helmet());
  app.use(language);
  if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

  // CORS لواجهة التطوير فقط (Vite على 5173). الإنتاج من الأصل نفسه، وتطبيق الجوال لا يحتاجه
  app.use('/api', cors({ origin: origins, exposedHeaders: ['Content-Language'], maxAge: 600 }));
  app.use(express.json({ limit: '100kb' }));

  if (rateLimits) {
    app.use('/api', limiter({ limit: 1000, code: 'RATE_LIMITED' }));
    // الدخول: 10 محاولات فاشلة لكل (عنوان + اسم مستخدم)، و50 لكل عنوان
    app.post('/api/v1/auth/login', limiter({ limit: 50, code: 'LOGIN_RATE_LIMITED', skipSuccessfulRequests: true }));
    app.post(
      '/api/v1/auth/login',
      limiter({
        limit: 10,
        code: 'LOGIN_RATE_LIMITED',
        skipSuccessfulRequests: true,
        keyGenerator: req =>
          `${ipKeyGenerator(req.ip)}|${String(req.body?.username ?? '').trim().toLowerCase().slice(0, 50)}`,
      })
    );
    app.patch('/api/v1/auth/me/password', limiter({ limit: 10, code: 'RATE_LIMITED', skipSuccessfulRequests: true }));
  }

  app.use('/api/v1', routes);
  app.use('/api', notFound);

  // توثيق الـ API ومجموعة Postman
  app.get('/docs', (req, res) => res.sendFile(path.join(docsDir, 'api-documentation.html')));
  app.get('/docs/docs.js', (req, res) => res.sendFile(path.join(docsDir, 'docs.js')));
  app.get('/download', (req, res, next) => {
    res.download(path.join(docsDir, 'Alghalib-Postman-Collection.json'), 'Alghalib-Postman-Collection.json', err => {
      if (err) next(err);
    });
  });

  // واجهة React المبنية (npm run build)، وكل مسار GET آخر يرجع إلى index.html
  const indexHtml = path.join(frontendDir, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(
      express.static(frontendDir, {
        index: false,
        setHeaders: (res, filePath) => {
          // ملفات assets تحمل بصمة في اسمها: تُخزّن طويلاً
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.set('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      res.set('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  } else {
    app.get('/', (req, res) => {
      res.json({ success: true, message: 'Alghalib API', docs: '/docs', health: '/api/v1/health' });
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

export default createApp();
