import { Pool } from 'pg';
import { Citizen } from '@/types/auth';

export class CitizenModel {
  constructor(private db: Pool) {}

  async createCitizen(userId: string, citizenData: {
    verificationStatus?: 'pending' | 'verified';
    reportCount?: number;
    reputation?: number;
  } = {}): Promise<Citizen> {
    const {
      verificationStatus = 'pending',
      reportCount = 0,
      reputation = 0
    } = citizenData;

    const query = `
      INSERT INTO citizens (user_id, verification_status, report_count, reputation)
      VALUES ($1, $2, $3, $4)
      RETURNING user_id, verification_status, report_count, reputation, created_at, updated_at
    `;

    const values = [userId, verificationStatus, reportCount, reputation];
    const result = await this.db.query(query, values);
    
    // Get the full user data
    const userQuery = `
      SELECT u.id, u.email, u.phone, u.password_hash, u.role, u.is_active, u.is_verified, u.created_at, u.updated_at,
             c.verification_status, c.report_count, c.reputation
      FROM users u
      JOIN citizens c ON u.id = c.user_id
      WHERE u.id = $1
    `;

    const userResult = await this.db.query(userQuery, [userId]);
    return this.mapRowToCitizen(userResult.rows[0]);
  }

  async findByUserId(userId: string): Promise<Citizen | null> {
    const query = `
      SELECT u.id, u.email, u.phone, u.password_hash, u.role, u.is_active, u.is_verified, u.created_at, u.updated_at,
             c.verification_status, c.report_count, c.reputation
      FROM users u
      JOIN citizens c ON u.id = c.user_id
      WHERE u.id = $1
    `;

    const result = await this.db.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToCitizen(result.rows[0]);
  }

  async updateCitizen(userId: string, updates: {
    verificationStatus?: 'pending' | 'verified';
    reportCount?: number;
    reputation?: number;
  }): Promise<Citizen | null> {
    const allowedFields = ['verification_status', 'report_count', 'reputation'];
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
      return this.findByUserId(userId);
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(userId);

    const query = `
      UPDATE citizens
      SET ${updateFields.join(', ')}
      WHERE user_id = $${paramCount}
    `;

    await this.db.query(query, values);
    return this.findByUserId(userId);
  }

  async incrementReportCount(userId: string): Promise<Citizen | null> {
    const query = `
      UPDATE citizens
      SET report_count = report_count + 1, updated_at = NOW()
      WHERE user_id = $1
    `;

    await this.db.query(query, [userId]);
    return this.findByUserId(userId);
  }

  async updateReputation(userId: string, reputationChange: number): Promise<Citizen | null> {
    const query = `
      UPDATE citizens
      SET reputation = GREATEST(0, reputation + $2), updated_at = NOW()
      WHERE user_id = $1
    `;

    await this.db.query(query, [userId, reputationChange]);
    return this.findByUserId(userId);
  }

  private mapRowToCitizen(row: any): Citizen {
    return {
      id: row.id,
      email: row.email,
      phone: row.phone,
      passwordHash: row.password_hash,
      role: 'citizen',
      isActive: row.is_active,
      isVerified: row.is_verified,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      verificationStatus: row.verification_status,
      reportCount: row.report_count,
      reputation: row.reputation
    };
  }

  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }
}