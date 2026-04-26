import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRouter from './routes/auth';
import roomsRouter from './routes/rooms';
import logsRouter from './routes/logs';

dotenv.config();

const app = express();
const port = process.env.PORT || 9091;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Health check
app.get('/api/v1/health', (req, res) => {
  console.log('Health check success');
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1', roomsRouter);
app.use('/api/v1', logsRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({ error: '服务器内部错误' });
});

// Start server
app.listen(port, () => {
  console.log(`=================================`);
  console.log(`Server listening at http://localhost:${port}/`);
  console.log(`Health check: http://localhost:${port}/api/v1/health`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`=================================`);
});
