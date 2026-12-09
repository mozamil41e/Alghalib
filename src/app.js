import express from 'express';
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

const app = express();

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
    message:
      'Alghalib API  Version v1 is running successfully! & docs are available at /docs',
    timestamp: new Date().toISOString(),
  });
});

// Static docs
app.get('/docs', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'docs', 'api-documentation.html'));
});

// ===== API Routes =====
app.use(`/api/${process.env.API_VERSION}`, routes);

// ===== 404 + Error Handling =====
app.use(notFound);
app.use(errorHandler);

export default app;
