import express from 'express';
import { getPdfStats, checkBrowserHealth } from '../services/pdfService.js';

const router = express.Router();

/**
 * @route   GET /api/health/pdf
 * @desc    Health check for the PDF generation service
 * @access  Public
 */
router.get('/pdf', async (req, res) => {
  const stats = getPdfStats();
  const browserConnected = await checkBrowserHealth();
  
  let status = 'healthy';
  
  if (stats.isShuttingDown || !browserConnected) {
    status = 'unhealthy';
  } else if (stats.queueDepth >= 40) {
    status = stats.queueDepth >= 50 ? 'unhealthy' : 'degraded';
  }

  const response = {
    status,
    browser: {
      connected: browserConnected,
      pagesRendered: stats.pagesRendered,
      nextRestart: stats.restartLimit - stats.pagesRendered
    },
    queue: {
      pending: stats.queueDepth,
      maxSize: stats.maxQueueSize,
      active: stats.activeRenders
    }
  };

  const httpCode = status === 'unhealthy' ? 503 : 200;
  res.status(httpCode).json(response);
});

export default router;
