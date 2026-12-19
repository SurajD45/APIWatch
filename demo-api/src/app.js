import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import healthRoutes from './routes/healthRoutes.js';
import demoRoutes from './routes/demoRoutes.js';
import { trafficTracker } from './middleware/trafficTracker.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use(trafficTracker);

app.use('/health', healthRoutes);
app.use('/demo', demoRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
