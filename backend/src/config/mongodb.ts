import mongoose from 'mongoose';
import { config } from './environment';
import { logger } from '@/utils/logger';

class MongoDBConnection {
  private static instance: MongoDBConnection;
  private isConnected: boolean = false;

  private constructor() {
    // Configure mongoose settings
    mongoose.set('strictQuery', false);
    
    // Connection event handlers
    mongoose.connection.on('connected', () => {
      this.isConnected = true;
      logger.info('✅ MongoDB connected successfully');
    });

    mongoose.connection.on('error', (error) => {
      this.isConnected = false;
      logger.error('❌ MongoDB connection error:', error);
    });

    mongoose.connection.on('disconnected', () => {
      this.isConnected = false;
      logger.warn('⚠️ MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      this.isConnected = true;
      logger.info('🔄 MongoDB reconnected');
    });

    // Handle process termination
    process.on('SIGINT', this.gracefulShutdown);
    process.on('SIGTERM', this.gracefulShutdown);
  }

  public static getInstance(): MongoDBConnection {
    if (!MongoDBConnection.instance) {
      MongoDBConnection.instance = new MongoDBConnection();
    }
    return MongoDBConnection.instance;
  }

  public async connect(): Promise<void> {
    try {
      if (this.isConnected) {
        logger.info('MongoDB already connected');
        return;
      }

      logger.info('Connecting to MongoDB...');

      const connectionOptions = {
        maxPoolSize: 10, // Maintain up to 10 socket connections
        serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
        socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
        bufferMaxEntries: 0, // Disable mongoose buffering
        bufferCommands: false, // Disable mongoose buffering
        retryWrites: true,
        w: 'majority',
        readPreference: 'primary',
        dbName: config.database.mongodb.dbName
      };

      await mongoose.connect(config.database.mongodb.uri, connectionOptions);

      // Test the connection
      await this.testConnection();

    } catch (error) {
      logger.error('Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      // Ping the database
      await mongoose.connection.db.admin().ping();
      
      // Get database stats
      const stats = await mongoose.connection.db.stats();
      logger.info('MongoDB connection test successful', {
        database: mongoose.connection.name,
        collections: stats.collections,
        dataSize: `${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`
      });

      return true;
    } catch (error) {
      logger.error('MongoDB connection test failed:', error);
      return false;
    }
  }

  public getConnection(): mongoose.Connection {
    return mongoose.connection;
  }

  public isConnectionReady(): boolean {
    return this.isConnected && mongoose.connection.readyState === 1;
  }

  public async disconnect(): Promise<void> {
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
        logger.info('MongoDB disconnected successfully');
      }
    } catch (error) {
      logger.error('Error disconnecting from MongoDB:', error);
      throw error;
    }
  }

  private gracefulShutdown = async (signal: string): Promise<void> => {
    logger.info(`Received ${signal}. Gracefully shutting down MongoDB connection...`);
    try {
      await this.disconnect();
      process.exit(0);
    } catch (error) {
      logger.error('Error during MongoDB graceful shutdown:', error);
      process.exit(1);
    }
  };

  // Health check method
  public async healthCheck(): Promise<{
    status: string;
    database: string;
    readyState: number;
    host: string;
    port: number;
  }> {
    const connection = mongoose.connection;
    return {
      status: this.isConnected ? 'connected' : 'disconnected',
      database: connection.name || 'unknown',
      readyState: connection.readyState,
      host: connection.host || 'unknown',
      port: connection.port || 0
    };
  }
}

// Export singleton instance
export const mongoDB = MongoDBConnection.getInstance();

// Connection function for server startup
export async function connectMongoDB(): Promise<void> {
  await mongoDB.connect();
}

// Export mongoose for model definitions
export { mongoose };