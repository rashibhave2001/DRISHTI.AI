import { Pool, PoolClient } from 'pg';
import { config } from './environment';
import { logger } from '@/utils/logger';

class PostgreSQLConnection {
  private pool: Pool;
  private static instance: PostgreSQLConnection;

  private constructor() {
    this.pool = new Pool({
      host: config.database.postgres.host,
      port: config.database.postgres.port,
      database: config.database.postgres.database,
      user: config.database.postgres.username,
      password: config.database.postgres.password,
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
      connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
      ssl: config.env === 'production' ? { rejectUnauthorized: false } : false
    });

    // Handle pool errors
    this.pool.on('error', (err) => {
      logger.error('Unexpected error on idle PostgreSQL client', err);
    });

    // Handle pool connection events
    this.pool.on('connect', (client) => {
      logger.debug('New PostgreSQL client connected');
    });

    this.pool.on('acquire', (client) => {
      logger.debug('PostgreSQL client acquired from pool');
    });

    this.pool.on('remove', (client) => {
      logger.debug('PostgreSQL client removed from pool');
    });
  }

  public static getInstance(): PostgreSQLConnection {
    if (!PostgreSQLConnection.instance) {
      PostgreSQLConnection.instance = new PostgreSQLConnection();
    }
    return PostgreSQLConnection.instance;
  }

  public getPool(): Pool {
    return this.pool;
  }

  public async getClient(): Promise<PoolClient> {
    return await this.pool.connect();
  }

  public async query(text: string, params?: any[]): Promise<any> {
    const start = Date.now();
    try {
      const result = await this.pool.query(text, params);
      const duration = Date.now() - start;
      logger.debug('Executed query', { text, duration, rows: result.rowCount });
      return result;
    } catch (error) {
      logger.error('Database query error', { text, error });
      throw error;
    }
  }

  public async transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.getClient();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      const result = await this.query('SELECT NOW() as current_time, version() as version');
      logger.info('PostgreSQL connection test successful', {
        currentTime: result.rows[0].current_time,
        version: result.rows[0].version.split(' ')[0]
      });
      return true;
    } catch (error) {
      logger.error('PostgreSQL connection test failed', error);
      return false;
    }
  }

  public async enablePostGIS(): Promise<void> {
    try {
      // Check if PostGIS is already enabled
      const extensionCheck = await this.query(`
        SELECT EXISTS(
          SELECT 1 FROM pg_extension WHERE extname = 'postgis'
        ) as postgis_enabled
      `);

      if (!extensionCheck.rows[0].postgis_enabled) {
        // Enable PostGIS extension
        await this.query('CREATE EXTENSION IF NOT EXISTS postgis');
        logger.info('PostGIS extension enabled successfully');
      } else {
        logger.info('PostGIS extension already enabled');
      }

      // Verify PostGIS version
      const versionResult = await this.query('SELECT PostGIS_Version() as version');
      logger.info('PostGIS version:', versionResult.rows[0].version);
    } catch (error) {
      logger.error('Failed to enable PostGIS extension', error);
      throw error;
    }
  }

  public async close(): Promise<void> {
    try {
      await this.pool.end();
      logger.info('PostgreSQL connection pool closed');
    } catch (error) {
      logger.error('Error closing PostgreSQL connection pool', error);
      throw error;
    }
  }
}

// Export singleton instance
export const postgresDB = PostgreSQLConnection.getInstance();

// Export pool for direct access
export function getPool(): Pool {
  return postgresDB.getPool();
}

// Connection function for server startup
export async function connectPostgreSQL(): Promise<void> {
  try {
    logger.info('Connecting to PostgreSQL database...');
    
    // Test connection
    const isConnected = await postgresDB.testConnection();
    if (!isConnected) {
      throw new Error('Failed to connect to PostgreSQL database');
    }

    // Enable PostGIS extension
    await postgresDB.enablePostGIS();

    logger.info('✅ PostgreSQL with PostGIS connected successfully');
  } catch (error) {
    logger.error('❌ Failed to connect to PostgreSQL:', error);
    throw error;
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  await postgresDB.close();
});

process.on('SIGTERM', async () => {
  await postgresDB.close();
});