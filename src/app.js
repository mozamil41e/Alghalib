import express from 'express';
import { rateLimit } from 'express-rate-limit';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './routes/index.js';
import { notFound } from './middlewares/not-found.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===== Rate Limiters =====
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test', // الاختبارات ترسل طلبات كثيرة من نفس العنوان
  message: {
    success: false,
    status: 'fail',
    message: 'لقد تجاوزت الحد المسموح من الطلبات. يرجى المحاولة بعد 15 دقيقة.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  skip: () => process.env.NODE_ENV === 'test', // الاختبارات ترسل محاولات فاشلة كثيرة عمداً
  message: {
    success: false,
    status: 'fail',
    message: 'محاولات تسجيل دخول كثيرة جداً. يرجى المحاولة بعد 15 دقيقة.',
  },
});

const app = express();

// ===== Trust Proxy (مهم للنشر خلف Proxy) =====
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ===== Security =====
app.use(helmet());

// ===== CORS =====
app.use(cors());

// ===== Logging =====
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ===== Body Parsers =====
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ===== Health Check =====
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: `Alghalib API ${process.env.API_VERSION || 'v1'} is running successfully! & docs are available at /docs`,
    timestamp: new Date().toISOString(),
  });
});

// ===== Static Docs =====
app.get('/docs', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'docs', 'api-documentation.html'));
});
// ===== Static Docs =====
app.get('/download', (req, res, next) => {
  const filePath = path.join(
    __dirname,
    '..',
    'docs',
    'Alghalib-Postman-Collection.json'
  );

  res.download(filePath, 'Alghalib-Postman-Collection.json', err => {
    if (err) {
      // لو الـ headers اتبعتت، متعملش حاجة — الـ error middleware هيتولى
      if (res.headersSent) {
        return next(err);
      }

      // سجل الخطأ الحقيقي (للمطورين)
      console.error('Download error:', err);

      // رد للمستخدم برسالة عامة (بدون تفاصيل)
      return res.status(500).json({
        success: false,
        message: 'حدث خطأ أثناء تحميل الملف.',
      });
    }
  });
});

// ===== Rate Limiting =====
app.use('/api', globalLimiter); // limiter عام لكل الـ API
app.use('/api/v1/auth', authLimiter); // limiter صارم لمسارات auth

// ===== API Routes =====
app.use(`/api/${process.env.API_VERSION || 'v1'}`, routes);

// ===== 404 + Error Handling =====
app.use(notFound);
app.use(errorHandler);

export default app;
