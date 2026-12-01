// lib/redis.ts
import Redis from 'ioredis';

const globalForRedis = globalThis as unknown as { redis?: Redis };

export const redis =
  globalForRedis.redis ??
  new Redis(process.env.REDIS_URL!, {
    lazyConnect: true,        // don't connect on import (matters during next build)
    connectTimeout: 5000,
    maxRetriesPerRequest: 2,  // default queues/retries forever, so a ping could hang
  });

if (process.env.NODE_ENV !== 'production') globalForRedis.redis = redis;