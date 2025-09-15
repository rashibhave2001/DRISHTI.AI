import { Pool } from 'pg';
import { User, Citizen, Officer, UserRole } from '@/types/auth';

export class UserModel {
  constructor(private db: Pool) {}

  async createUser(userData: {
    email: string;
    passwordHash: string;
    phone?: string;
    role: UserRole;
    isActive?: boolean;
    isVerified?: boolean;
  }): Promise<User> {
    const {
      email,
      passwordHash,
      phone,
      role,
      isActive = true,
      isVerified = false
    } = userData;

    const query = `
      INSERT INTO users (email, password_hash, phone, role, is_active, is_verified)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, phone, role, is_active, is_verified, created_at, updated_at
    `;

    const values = [email, passwordHash, phone, role, isActive, isVerified];
    const result = await this.db.query(query, values);
    
    return this.mapRowToUser(result.rows[0]);
  }

  async findByEmail(email: string): Promise<User | null> {
    const query = `
      SELECT id, email, phone, password_hash, role, is_active, is_verified, created_at, updated_at
      FROM users
      WHERE email = $1
    `;

    const result = await this.db.query(query, [email]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToUser(result.rows[0]);
  }

  async findById(id: string): Promise<User | null> {
    const query = `
      SELECT id, email, phone, password_hash, role, is_active, is_verified, created_at, updated_at
      FROM users
      WHERE id = $1
    `;

    const result = await this.db.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToUser(result.rows[0]);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    const allowedFields = ['email', 'phone', 'is_active', 'is_verified'];
    const updateFields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    Object.entries(updates).forEach(([key, value]) => {
      const dbField = this.camelToSnake(key);
      if (allowedFields.includes(dbField)) {
        updateFields.push(`${dbField} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    });

    if (updateFields.length === 0) {
      return this.findById(id);
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE users
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, email, phone, password_hash, role, is_active, is_verified, created_at, updated_at
    `;

    const result = await this.db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToUser(result.rows[0]);
  }

  async deleteUser(id: string): Promise<boolean> {
    const query = 'DELETE FROM users WHERE id = $1';
    const result = await this.db.query(query, [id]);
    return result.rowCount > 0;
  }

  private mapRowToUser(row: any): User {
    return {
      id: row.id,
      email: row.email,
      phone: row.phone,
      passwordHash: row.password_hash,
      role: row.role,
      isActive: row.is_active,
      isVerified: row.is_verified,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }
}