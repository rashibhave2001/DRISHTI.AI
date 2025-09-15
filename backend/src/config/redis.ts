import { createClient, RedisClientType } from 'redis';
import { config } from './environment';
import { logger } from '@/utils/logger';

class RedisConnection {
  private client: RedisClientType;
  private static instance: RedisConnection;
  private isConnected: boolean = false;

  private constructor() {
    // Create Redis client
    this.client = createClient({
      url: config.database.redis.url,
      password: config.database.redis.password || undefined,
      database: config.database.redis.db,
      socket: {
        connectTimeout: 5000,
        lazyConnect: true,
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            logger.error('Redis reconnection failed after 10 attempts');
            return new Error('Redis reconnection failed');
          }
          const delay = Math.min(retries * 50, 500);
          logger.warn(`Redis reconnecting in ${delay}ms (attempt ${retries})`);
          return delay;
        }
      }
    });

    // Event handlers
    this.client.on('connect', () => {
      logger.info('🔄 Redis client connecting...');
    });

    this.client.on('ready', () => {
      this.isConnected = true;
      logger.info('✅ Redis client ready and connected');
    });

    this.client.on('error', (error) => {
      this.isConnected = false;
      logger.error('❌ Redis client error:', error);
    });

    this.client.on('end', () => {
      this.isConnected = false;
      logger.warn('⚠️ Redis client connection ended');
    });

    this.client.on('reconnecting', () => {
      logger.info('🔄 Redis client reconnecting...');
    });

    // Handle process termination
    process.on('SIGINT', this.gracefulShutdown);
    process.on('SIGTERM', this.gracefulShutdown);
  }

  public static getInstance(): RedisConnection {
    if (!RedisConnection.instance) {
      RedisConnection.instance = new RedisConnection();
    }
    return RedisConnection.instance;
  }

  public async connect(): Promise<void> {
    try {
      if (this.isConnected) {
        logger.info('Redis already connected');
        return;
      }

      logger.info('Connecting to Redis...');
      await this.client.connect();
      
      // Test the connection
      await this.testConnection();

    } catch (error) {
      logger.error('Failed to connect to Redis:', error);
      throw error;
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      // Test basic operations
      const testKey = 'drishti:health:test';
      const testValue = 'connection_test';
      
      await this.client.set(testKey, testValue, { EX: 10 }); // Expire in 10 seconds
      const result = await this.client.get(testKey);
      
      if (result === testValue) {
        await this.client.del(testKey); // Clean up test key
        
        // Get Redis info
        const info = await this.client.info('server');
        const version = info.match(/redis_version:([^\r\n]+)/)?.[1] || 'unknown';
        
        logger.info('Redis connection test successful', {
          version,
          database: config.database.redis.db
        });
        return true;
      } else {
        throw new Error('Redis test operation failed');
      }
    } catch (error) {
      logger.error('Redis connection test failed:', error);
      return false;
    }
  }

  public getClient(): RedisClientType {
    if (!this.isConnected) {
      throw new Error('Redis client is not connected');
    }
    return this.client;
  }

  public isConnectionReady(): boolean {
    return this.isConnected && this.client.isReady;
  }

  // Cache utility methods
  public async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    try {
      const serializedValue = JSON.stringify(value);
      if (ttlSeconds) {
        await this.client.setEx(key, ttlSeconds, serializedValue);
      } else {
        await this.client.set(key, serializedValue);
      }
    } catch (error) {
      logger.error('Redis SET operation failed:', { key, error });
      throw error;
    }
  }

  public async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.error('Redis GET operation failed:', { key, error });
      throw error;
    }
  }

  public async del(key: string): Promise<number> {
    try {
      return await this.client.del(key);
    } catch (error) {
      logger.error('Redis DEL operation failed:', { key, error });
      throw error;
    }
  }

  public async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Redis EXISTS operation failed:', { key, error });
      throw error;
    }
  }

  public async expire(key: string, seconds: number): Promise<boolean> {
    try {
      const result = await this.client.expire(key, seconds);
      return result === 1;
    } catch (error) {
      logger.error('Redis EXPIRE operation failed:', { key, seconds, error });
      throw error;
    }
  }

  public async flushAll(): Promise<void> {
    try {
      await this.client.flushAll();
      logger.info('Redis cache cleared (FLUSHALL)');
    } catch (error) {
      logger.error('Redis FLUSHALL operation failed:', error);
      throw error;
    }
  }

  // Pattern-based operations
  public async keys(pattern: string): Promise<string[]> {
    try {
      return await this.client.keys(pattern);
    } catch (error) {
      logger.error('Redis KEYS operation failed:', { pattern, error });
      throw error;
    }
  }

  public async deletePattern(pattern: string): Promise<number> {
    try {
      const keys = await this.keys(pattern);
      if (keys.length === 0) return 0;
      return await this.client.del(keys);
    } catch (error) {
      logger.error('Redis delete pattern operation failed:', { pattern, error });
      throw error;
    }
  }

  // Health check method
  public async healthCheck(): Promise<{
    status: string;
    latency: number;
    memory: string;
    connections: number;
  }> {
    try {
      const start = Date.now();
      await this.client.ping();
      const latency = Date.now() - start;

      const info = await this.client.info('memory');
      const memoryMatch = info.match(/used_memory_human:([^\r\n]+)/);
      const memory = memoryMatch ? memoryMatch[1] : 'unknown';

      const clientsInfo = await this.client.info('clients');
      const connectionsMatch = clientsInfo.match(/connected_clients:(\d+)/);
      const connections = connectionsMatch ? parseInt(connectionsMatch[1]) : 0;

      return {
        status: this.isConnected ? 'connected' : 'disconnected',
        latency,
        memory,
        connections
      };
    } catch (error) {
      logger.error('Redis health check failed:', error);
      return {
        status: 'error',
        latency: -1,
        memory: 'unknown',
        connections: 0
      };
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.client.isOpen) {
        await this.client.quit();
        logger.info('Redis client disconnected successfully');
      }
    } catch (error) {
      logger.error('Error disconnecting Redis client:', error);
      throw error;
    }
  }

  private gracefulShutdown = async (signal: string): Promise<void> => {
    logger.info(`Received ${signal}. Gracefully shutting down Redis connection...`);
    try {
      await this.disconnect();
    } catch (error) {
      logger.error('Error during Redis graceful shutdown:', error);
    }
  };
}

// Export singleton instance
export const redisClient = RedisConnection.getInstance();

// Connection function for server startup
export async function connectRedis(): Promise<void> {
  await redisClient.connect();
}

// Export cache utility functions
export const cache = {
  set: (key: string, value: any, ttlSeconds?: number) => redisClient.set(key, value, ttlSeconds),
  get: <T>(key: string) => redisClient.get<T>(key),
  del: (key: string) => redisClient.del(key),
  exists: (key: string) => redisClient.exists(key),
  expire: (key: string, seconds: number) => redisClient.expire(key, seconds),
  flushAll: () => redisClient.flushAll(),
  keys: (pattern: string) => redisClient.keys(pattern),
  deletePattern: (pattern: string) => redisClient.deletePattern(pattern)
};