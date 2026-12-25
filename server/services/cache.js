const redis = require('redis');

class CacheService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.memoryCache = new Map();
    this.errorLogged = false;
    this.init();
  }

  async init() {

    if (process.env.NODE_ENV !== 'production' && !process.env.ENABLE_REDIS) {
      console.log('🗄️  Using in-memory cache (Redis disabled in development)');
      this.isConnected = false;
      return;
    }

    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

      this.client = redis.createClient({
        url: redisUrl,
        socket: {
          connectTimeout: 3000,
          lazyConnect: true
        }
      });

      this.client.on('error', (err) => {
        if (!this.errorLogged) {
          console.log('⚠️  Redis unavailable, using in-memory cache fallback');
          this.errorLogged = true;
        }
        this.isConnected = false;
      });

      this.client.on('connect', () => {
        console.log('✅ Redis Client Connected');
        this.isConnected = true;
        this.errorLogged = false;
      });

      this.client.on('ready', () => {
        console.log('🚀 Redis Client Ready');
        this.isConnected = true;
      });

      this.client.on('end', () => {
        if (this.isConnected) {
          console.log('📴 Redis Client Disconnected');
        }
        this.isConnected = false;
      });

      const connectPromise = this.client.connect();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Connection timeout')), 3000)
      );

      await Promise.race([connectPromise, timeoutPromise]);

    } catch (error) {
      if (!this.errorLogged) {
        console.log('🗄️  Redis connection failed, using in-memory cache');
        this.errorLogged = true;
      }
      this.isConnected = false;
      this.client = null;
    }
  }

  async get(key) {

    if (this.isConnected && this.client) {
      try {
        const value = await this.client.get(key);
        return value ? JSON.parse(value) : null;
      } catch (error) {

      }
    }

    const cached = this.memoryCache.get(key);
    if (cached && cached.expiry > Date.now()) {
      return cached.data;
    } else if (cached) {
      this.memoryCache.delete(key);
    }

    return null;
  }

  async set(key, value, ttlSeconds = 3600) {

    if (this.isConnected && this.client) {
      try {
        await this.client.setEx(key, ttlSeconds, JSON.stringify(value));
        return true;
      } catch (error) {

      }
    }

    const expiry = Date.now() + (ttlSeconds * 1000);
    this.memoryCache.set(key, { data: value, expiry });

    if (this.memoryCache.size > 1000) {
      this.cleanupMemoryCache();
    }

    return true;
  }

  async del(key) {

    if (this.isConnected && this.client) {
      try {
        await this.client.del(key);
      } catch (error) {

      }
    }

    this.memoryCache.delete(key);
    return true;
  }

  cleanupMemoryCache() {
    const now = Date.now();
    for (const [key, value] of this.memoryCache.entries()) {
      if (value.expiry <= now) {
        this.memoryCache.delete(key);
      }
    }
  }

  async exists(key) {

    if (this.isConnected && this.client) {
      try {
        const result = await this.client.exists(key);
        return result === 1;
      } catch (error) {

      }
    }

    const cached = this.memoryCache.get(key);
    return cached && cached.expiry > Date.now();
  }

  static keys = {

    trending: (category, page) => `trending:${category}:${page}`,
    popular: (category, page) => `popular:${category}:${page}`,
    categoryContent: (category, page) => `category:${category}:${page}`,
    movieDetails: (type, id) => `details:${type}:${id}`,
    search: (query, page) => `search:${query}:${page}`,
    genres: (type) => `genres:${type}`,

    userRecommendations: (userId, page) => `recommendations:${userId}:${page}`,
    userWatchlist: (userId, page) => `watchlist:${userId}:${page}`,
    userRatings: (userId, page) => `ratings:${userId}:${page}`,
    userStats: (userId) => `stats:${userId}`,

    similar: (movieId, page) => `similar:${movieId}:${page}`,
  };

  static ttl = {
    trending: 1800,
    popular: 3600,
    categoryContent: 3600,
    movieDetails: 86400,
    search: 1800,
    genres: 86400,
    userRecommendations: 1800,
    userWatchlist: 300,
    userRatings: 300,
    userStats: 600,
    similar: 3600,
  };

  async disconnect() {
    if (this.client && this.isConnected) {
      try {
        await this.client.disconnect();
        console.log('Redis client disconnected');
      } catch (error) {
        console.log('Error disconnecting Redis:', error.message);
      }
    }
  }
}

const cacheService = new CacheService();

process.on('SIGINT', async () => {
  await cacheService.disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await cacheService.disconnect();
  process.exit(0);
});

module.exports = cacheService;
