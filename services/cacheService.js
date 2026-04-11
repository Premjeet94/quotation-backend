class CacheService {
  constructor(ttlInSeconds = 300) {
    this.cache = new Map();
    this.ttl = ttlInSeconds * 1000; // Convert to ms
  }

  set(key, data) {
    const expiresAt = Date.now() + this.ttl;
    this.cache.set(key, { data, expiresAt });
  }

  get(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  invalidate(key) {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
  }
}

// Global singleton for location caching
export const locationCache = new CacheService(300); // 5 minute TTL

export default CacheService;
