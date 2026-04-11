import { URL } from 'url';

/**
 * Validates that a navigation URL is exactly matched to the FRONTEND_URL
 * and targets a quotation preview route. This is a critical security measure
 * against SSRF (Server Side Request Forgery).
 * 
 * @param {string} url - The URL to validate
 * @returns {boolean} - True if the URL is safe to navigate
 */
export function isWhitelisted(url) {
  try {
    const parsed = new URL(url);
    const allowed = new URL(process.env.FRONTEND_URL || 'http://localhost:5173');

    // Strict exact match for Protocol, Hostname, and Port
    const isBaseMatch = (
      parsed.protocol === allowed.protocol &&
      parsed.hostname === allowed.hostname &&
      parsed.port === allowed.port
    );

    // Normalize path to handle potential double slashes from env config
    const normalizedPath = parsed.pathname.replace(/\/+/g, '/');
    const isPathAllowed = normalizedPath.startsWith('/preview/');

    return isBaseMatch && isPathAllowed;
  } catch (error) {
    return false;
  }
}
