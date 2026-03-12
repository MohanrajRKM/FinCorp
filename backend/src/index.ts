import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { initDb } from './db/connection';
import { authMiddleware, errorHandler } from './middleware';
import customerRoutes from './routes/customers';
import loanRoutes from './routes/loans';
import repaymentRoutes from './routes/repayments';
import partnerRoutes from './routes/partners';
import transactionRoutes from './routes/transactions';
import reportRoutes from './routes/reports';
import toolRoutes from './routes/tools';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3001', 'http://localhost:8081'],
  credentials: true,
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), timezone: 'Asia/Kolkata' });
});

// API Routes (public endpoints for client login/signup can go here)
app.use('/api/customers', customerRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/repayments', repaymentRoutes);
app.use('/api/partners', partnerRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/reports', reportRoutes);

// Claude Tool Endpoints
app.use('/api/tools', toolRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Not Found', path: req.path });
});

// Error handling middleware
app.use(errorHandler);

// Initialize database and start server
async function start() {
  try {
    const db = await initDb();
    console.log('✓ Database connected');
    
    app.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════════════════════════════╗
║            CoFinance Ops Agent - API Server                   ║
║                                                                ║
║  Server running at http://localhost:${PORT}                       ║
║  Environment: ${process.env.NODE_ENV || 'development'}                        ║
║  Timezone: Asia/Kolkata                                        ║
║  Database: Connected                                           ║
╚════════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

export default app;
