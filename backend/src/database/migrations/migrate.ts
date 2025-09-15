import { postgresDB } from '@/config/postgresql';
import { logger } from '@/utils/logger';
import fs from 'fs';
import path from 'path';

interface Migration {
  id: string;
  name: string;
  sql: string;
  timestamp: Date;
}

class MigrationManager {
  private migrationsTable = 'schema_migrations';

  async initialize(): Promise<void> {
    // Create migrations table if it doesn't exist
    await postgresDB.query(`
      CREATE TABLE IF NOT EXISTS ${this.migrationsTable} (
        id SERIAL PRIMARY KEY,
        migration_id VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    logger.info('Migration table initialized');
  }

  async getExecutedMigrations(): Promise<string[]> {
    const result = await postgresDB.query(`
      SELECT migration_id FROM ${this.migrationsTable} ORDER BY executed_at
    `);
    return result.rows.map((row: any) => row.migration_id);
  }

  async executeMigration(migration: Migration): Promise<void> {
    await postgresDB.transaction(async (client) => {
      // Execute migration SQL
      await client.query(migration.sql);
      
      // Record migration as executed
      await client.query(`
        INSERT INTO ${this.migrationsTable} (migration_id, name)
        VALUES ($1, $2)
      `, [migration.id, migration.name]);
      
      logger.info(`Migration executed: ${migration.id} - ${migration.name}`);
    });
  }

  async runMigrations(): Promise<void> {
    await this.initialize();
    
    const executedMigrations = await this.getExecutedMigrations();
    const migrations = this.loadMigrations();
    
    const pendingMigrations = migrations.filter(
      migration => !executedMigrations.includes(migration.id)
    );

    if (pendingMigrations.length === 0) {
      logger.info('No pending migrations');
      return;
    }

    logger.info(`Found ${pendingMigrations.length} pending migrations`);

    for (const migration of pendingMigrations) {
      try {
        await this.executeMigration(migration);
      } catch (error) {
        logger.error(`Migration failed: ${migration.id}`, error);
        throw error;
      }
    }

    logger.info('All migrations completed successfully');
  }

  private loadMigrations(): Migration[] {
    const migrationsDir = path.join(__dirname, 'sql');
    const migrations: Migration[] = [];

    if (!fs.existsSync(migrationsDir)) {
      logger.warn('Migrations directory not found, creating it...');
      fs.mkdirSync(migrationsDir, { recursive: true });
      return migrations;
    }

    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf8');
      const [timestamp, ...nameParts] = file.replace('.sql', '').split('_');
      
      migrations.push({
        id: file.replace('.sql', ''),
        name: nameParts.join('_'),
        sql,
        timestamp: new Date(
          parseInt(timestamp.substring(0, 4)),
          parseInt(timestamp.substring(4, 6)) - 1,
          parseInt(timestamp.substring(6, 8)),
          parseInt(timestamp.substring(8, 10)),
          parseInt(timestamp.substring(10, 12)),
          parseInt(timestamp.substring(12, 14))
        )
      });
    }

    return migrations;
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  const migrationManager = new MigrationManager();
  
  migrationManager.runMigrations()
    .then(() => {
      logger.info('Migration process completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Migration process failed:', error);
      process.exit(1);
    });
}

export { MigrationManager };