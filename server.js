import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import connectDB from './config/db.js';
import { shutdownBrowser } from './services/pdfService.js';

const PORT = process.env.PORT || 5000;

// Connect to Database
connectDB();

const server = app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Graceful Shutdown Sequence
const gracefulShutdown = async (signal) => {
  console.log(`[SERVER] Received ${signal}. Starting graceful shutdown...`);
  
  // 1. Close HTTP server (stop accepting new requests)
  server.close(async () => {
    console.log('[SERVER] HTTP server closed.');
    
    try {
      // 2. Close PDF Browser singleton
      await shutdownBrowser();
      console.log('[SERVER] PDF Browser closed.');
      
      // 3. Close DB connection
      // (Optional: connectDB might need its own close logic, but for now we'll exit)
      
      process.exit(0);
    } catch (err) {
      console.error('[SERVER] Error during shutdown:', err);
      process.exit(1);
    }
  });

  // Force exit after 30s if not finished
  setTimeout(() => {
    console.error('[SERVER] Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 30000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
