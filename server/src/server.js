import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import { connectDB } from './config/db.js';
import { startScheduler, stopScheduler } from './services/monitoringService.js';

const PORT = process.env.PORT || 5000;
let httpServer = null;

async function startServer() {
  try {
    await connectDB();
    httpServer = app.listen(PORT, '0.0.0.0', () => {
      console.log(`APIWatch server listening on port ${PORT}`);
      startScheduler();
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  stopScheduler();

  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }

  await mongoose.connection.close();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
