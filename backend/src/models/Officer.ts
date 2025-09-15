import { Pool } from 'pg';
import { Officer } from '@/types/auth';

export class OfficerModel {
  constructor(private db: Pool) {}

  async createOfficer(userId: string, officerData: {
    badgeNumber: string;
    department: string;
    currentLocation?: { latitude: number; longitude: number };
    onDutyStatus?: boolean;
    assignedCases?: string[];
    mcpChannelId?: string;
  }): Promise<Officer> {
    const {
      badgeNumber,
      department,
      currentLocation,
      onDutyStatus = false,
      assignedCases = [],
      mcpChannelId
    } = officerData;

    const query = `
      INSERT INTO officers (
        user_id, badge_number, department, current_location, 
        on_duty_status, assigned_cases, mcp_channel_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING user_id, badge_number, department, current_location, 
                on_duty_status, assigned_cases, mcp_channel_id, created_at, updated_at
    `;

    const values = [
      userId,
      badgeNumber,
      department,
      currentLocation ? JSON.stringify(currentLocation) : null,
      onDutyStatus,
      JSON.stringify(assignedCases),
      mcpChannelId
    ];

    await this.db.query(query, values);
    
    // Get the full user data
    const userQuery = `
      SELECT u.id, u.email, u.phone, u.password_hash, u.role, u.is_active, u.is_verified, u.created_at, u.updated_at,
             o.badge_number, o.department, o.current_location, o.on_duty_status, o.assigned_cases, o.mcp_channel_id
      FROM users u
      JOIN officers o ON u.id = o.user_id
      WHERE u.id = $1
    `;

    const userResult = await this.db.query(userQuery, [userId]);
    return this.mapRowToOfficer(userResult.rows[0]);
  }

  async findByUserId(userId: string): Promise<Officer | null> {
    const query = `
      SELECT u.id, u.email, u.phone, u.password_hash, u.role, u.is_active, u.is_verified, u.created_at, u.updated_at,
             o.badge_number, o.department, o.current_location, o.on_duty_status, o.assigned_cases, o.mcp_channel_id
      FROM users u
      JOIN officers o ON u.id = o.user_id
      WHERE u.id = $1
    `;

    const result = await this.db.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToOfficer(result.rows[0]);
  }

  async findByBadgeNumber(badgeNumber: string): Promise<Officer | null> {
    const query = `
      SELECT u.id, u.email, u.phone, u.password_hash, u.role, u.is_active, u.is_verified, u.created_at, u.updated_at,
             o.badge_number, o.department, o.current_location, o.on_duty_status, o.assigned_cases, o.mcp_channel_id
      FROM users u
      JOIN officers o ON u.id = o.user_id
      WHERE o.badge_number = $1
    `;

    const result = await this.db.query(query, [badgeNumber]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToOfficer(result.rows[0]);
  }

  async findOnDutyOfficers(department?: string): Promise<Officer[]> {
    let query = `
      SELECT u.id, u.email, u.phone, u.password_hash, u.role, u.is_active, u.is_verified, u.created_at, u.updated_at,
             o.badge_number, o.department, o.current_location, o.on_duty_status, o.assigned_cases, o.mcp_channel_id
      FROM users u
      JOIN officers o ON u.id = o.user_id
      WHERE o.on_duty_status = true
    `;

    const values: any[] = [];
    if (department) {
      query += ' AND o.department = $1';
      values.push(department);
    }

    const result = await this.db.query(query, values);
    return result.rows.map(row => this.mapRowToOfficer(row));
  }

  async updateOfficer(userId: string, updates: {
    currentLocation?: { latitude: number; longitude: number };
    onDutyStatus?: boolean;
    assignedCases?: string[];
    mcpChannelId?: string;
  }): Promise<Officer | null> {
    const allowedFields = ['current_location', 'on_duty_status', 'assigned_cases', 'mcp_channel_id'];
    const updateFields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    Object.entries(updates).forEach(([key, value]) => {
      const dbField = this.camelToSnake(key);
      if (allowedFields.includes(dbField)) {
        updateFields.push(`${dbField} = $${paramCount}`);
        
        // Handle JSON fields
        if (dbField === 'current_location' || dbField === 'assigned_cases') {
          values.push(value ? JSON.stringify(value) : null);
        } else {
          values.push(value);
        }
        paramCount++;
      }
    });

    if (updateFields.length === 0) {
      return this.findByUserId(userId);
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(userId);

    const query = `
      UPDATE officers
      SET ${updateFields.join(', ')}
      WHERE user_id = $${paramCount}
    `;

    await this.db.query(query, values);
    return this.findByUserId(userId);
  }

  async assignCase(userId: string, caseId: string): Promise<Officer | null> {
    const query = `
      UPDATE officers
      SET assigned_cases = assigned_cases || $2::jsonb, updated_at = NOW()
      WHERE user_id = $1
    `;

    await this.db.query(query, [userId, JSON.stringify([caseId])]);
    return this.findByUserId(userId);
  }

  async unassignCase(userId: string, caseId: string): Promise<Officer | null> {
    const query = `
      UPDATE officers
      SET assigned_cases = (
        SELECT jsonb_agg(case_id)
        FROM jsonb_array_elements_text(assigned_cases) AS case_id
        WHERE case_id != $2
      ), updated_at = NOW()
      WHERE user_id = $1
    `;

    await this.db.query(query, [userId, caseId]);
    return this.findByUserId(userId);
  }

  private mapRowToOfficer(row: any): Officer {
    return {
      id: row.id,
      email: row.email,
      phone: row.phone,
      passwordHash: row.password_hash,
      role: 'officer',
      isActive: row.is_active,
      isVerified: row.is_verified,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      badgeNumber: row.badge_number,
      department: row.department,
      currentLocation: row.current_location ? JSON.parse(row.current_location) : undefined,
      onDutyStatus: row.on_duty_status,
      assignedCases: row.assigned_cases ? JSON.parse(row.assigned_cases) : [],
      mcpChannelId: row.mcp_channel_id
    };
  }

  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }
}