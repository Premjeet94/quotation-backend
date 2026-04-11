import puppeteer from 'puppeteer';
import { isWhitelisted } from '../utils/isWhitelisted.js';

class BrowserManager {
  constructor() {
    this.browser = null;
    this.pagesRendered = 0;
    this.RESTART_LIMIT = 50;
    this.isShuttingDown = false;
  }

  async getBrowser() {
    if (this.isShuttingDown) return null;

    if (!this.browser || !this.browser.isConnected()) {
      console.log('[PDF] Launching fresh Chromium instance...');
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=IsolateOrigins,site-per-process'
        ]
      });
      this.pagesRendered = 0;
    }
    return this.browser;
  }

  async incrementAndCheckRestart() {
    this.pagesRendered++;
    if (this.pagesRendered >= this.RESTART_LIMIT) {
      console.log(`[PDF] Restart limit (${this.RESTART_LIMIT}) reached. Closing browser for memory pruning...`);
      const oldBrowser = this.browser;
      this.browser = null; // Next request will trigger fresh launch
      if (oldBrowser) {
        await oldBrowser.close();
      }
    }
  }

  async shutdown() {
    this.isShuttingDown = true;
    if (this.browser) {
      console.log('[PDF] Closing browser for graceful shutdown...');
      await this.browser.close();
      this.browser = null;
    }
  }
}

const manager = new BrowserManager();

/**
 * Queue management for PDF rendering
 */
const queue = [];
let activeRenders = 0;
const MAX_CONCURRENCY = 5;
const MAX_QUEUE_SIZE = 50;

async function processQueue() {
  if (activeRenders >= MAX_CONCURRENCY || queue.length === 0) return;

  activeRenders++;
  const { quotationId, resolve, reject, timestamp } = queue.shift();

  try {
    const waitMs = Date.now() - timestamp;
    console.log(`[PDF] Processing ${quotationId} (waited ${waitMs}ms)`);
    
    const result = await renderPDF(quotationId);
    resolve(result);
  } catch (error) {
    console.error(`[PDF] Render failed for ${quotationId}:`, error.message);
    reject(error);
  } finally {
    activeRenders--;
    processQueue(); // Look for next item
  }
}

async function renderPDF(quotationId) {
  const RENDER_TIMEOUT = 30000;

  const renderPromise = (async () => {
    const browser = await manager.getBrowser();
    if (!browser) throw new Error('SHUTTING_DOWN');

    const page = await browser.newPage();
    const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
    const url = `${baseUrl}/preview/${quotationId}?print=true`;

    if (!isWhitelisted(url)) {
      await page.close();
      throw new Error('SSRF_FORBIDDEN');
    }

    try {
      // 1. Viewport & Print Emulation
      await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 });
      await page.emulateMediaType('print');

      // 2. Navigation with Timeout
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

      // 3. Deterministic Hydration Gate
      await page.waitForSelector('#quotation-ready', { timeout: 10000 });

      // 4. Font Readiness Gate with Fallback
      let fontWarning = false;
      try {
        await page.evaluate(() => document.fonts.ready);
      } catch (e) {
        console.warn('[PDF] Font loading timed out. Proceeding with degraded output.');
        fontWarning = true;
      }

      // 5. PDF Generation
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' }
      });

      await manager.incrementAndCheckRestart();
      return { buffer: pdfBuffer, fontWarning };

    } finally {
      await page.close();
    }
  })();

  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('RENDER_TIMEOUT')), RENDER_TIMEOUT);
  });

  return Promise.race([renderPromise, timeoutPromise]);
}

/**
 * Public API for the PDF service
 */
export const generateQuotationPDF = (quotationId) => {
  return new Promise((resolve, reject) => {
    if (manager.isShuttingDown) {
      return reject(new Error('SHUTTING_DOWN'));
    }

    if (queue.length >= MAX_QUEUE_SIZE) {
      return reject(new Error('QUEUE_FULL'));
    }

    queue.push({ 
      quotationId, 
      resolve, 
      reject,
      timestamp: Date.now()
    });
    processQueue();
  });
};

export const checkBrowserHealth = async () => {
  try {
    const browser = await manager.getBrowser();
    return browser ? browser.isConnected() : false;
  } catch {
    return false;
  }
};

export const shutdownBrowser = () => manager.shutdown();
export const getPdfStats = () => ({
  isShuttingDown: manager.isShuttingDown,
  pagesRendered: manager.pagesRendered,
  restartLimit: manager.RESTART_LIMIT,
  activeRenders,
  queueDepth: queue.length,
  maxQueueSize: MAX_QUEUE_SIZE
});
