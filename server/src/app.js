import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import healthRoutes from './routes/healthRoutes.js';
import endpointRoutes from './routes/endpointRoutes.js';
import monitoringRoutes from './routes/monitoringRoutes.js';
import telemetryRoutes from './routes/telemetryRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  })
);

// Strict payload limit on telemetry ingestion
app.use('/api/telemetry', express.json({ limit: '16kb' }), telemetryRoutes);

app.use(express.json());
app.use(morgan('dev'));

app.use('/health', healthRoutes);
app.use('/api/endpoints', endpointRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
