import { postgresDB } from '@/config/postgresql';
import { logger } from '@/utils/logger';
import bcrypt from 'bcryptjs';

interface SeedData {
  users: any[];
  citizens: any[];
  officers: any[];
  reports: any[];
}

class DatabaseSeeder {
  private async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, 12);
  }

  private generateSeedData(): SeedData {
    const now = new Date().toISOString();
    
    // Generate user IDs
    const citizenIds = [
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440002',
      '550e8400-e29b-41d4-a716-446655440003'
    ];
    
    const officerIds = [
      '550e8400-e29b-41d4-a716-446655440011',
      '550e8400-e29b-41d4-a716-446655440012',
      '550e8400-e29b-41d4-a716-446655440013'
    ];

    const adminId = '550e8400-e29b-41d4-a716-446655440020';

    return {
      users: [
        // Citizens
        {
          id: citizenIds[0],
          email: 'citizen1@example.com',
          password_hash: '', // Will be filled in seed method
          phone: '+91-9876543210',
          role: 'citizen',
          verification_status: 'verified',
          is_active: true,
          created_at: now
        },
        {
          id: citizenIds[1],
          email: 'citizen2@example.com',
          password_hash: '',
          phone: '+91-9876543211',
          role: 'citizen',
          verification_status: 'verified',
          is_active: true,
          created_at: now
        },
        {
          id: citizenIds[2],
          email: 'citizen3@example.com',
          password_hash: '',
          phone: '+91-9876543212',
          role: 'citizen',
          verification_status: 'pending',
          is_active: true,
          created_at: now
        },
        // Officers
        {
          id: officerIds[0],
          email: 'officer1@police.gov.in',
          password_hash: '',
          phone: '+91-9876543220',
          role: 'officer',
          verification_status: 'verified',
          is_active: true,
          created_at: now
        },
        {
          id: officerIds[1],
          email: 'officer2@police.gov.in',
          password_hash: '',
          phone: '+91-9876543221',
          role: 'officer',
          verification_status: 'verified',
          is_active: true,
          created_at: now
        },
        {
          id: officerIds[2],
          email: 'supervisor1@police.gov.in',
          password_hash: '',
          phone: '+91-9876543222',
          role: 'supervisor',
          verification_status: 'verified',
          is_active: true,
          created_at: now
        },
        // Admin
        {
          id: adminId,
          email: 'admin@drishti.gov.in',
          password_hash: '',
          phone: '+91-9876543230',
          role: 'admin',
          verification_status: 'verified',
          is_active: true,
          created_at: now
        }
      ],
      citizens: [
        {
          id: citizenIds[0],
          first_name: 'Rajesh',
          last_name: 'Kumar',
          date_of_birth: '1985-06-15',
          address: '123 MG Road, Sector 14',
          city: 'Bangalore',
          state: 'Karnataka',
          postal_code: '560001',
          country: 'India',
          report_count: 0,
          reputation_score: 4.2,
          created_at: now
        },
        {
          id: citizenIds[1],
          first_name: 'Priya',
          last_name: 'Sharma',
          date_of_birth: '1990-03-22',
          address: '456 Brigade Road, Sector 8',
          city: 'Bangalore',
          state: 'Karnataka',
          postal_code: '560025',
          country: 'India',
          report_count: 0,
          reputation_score: 3.8,
          created_at: now
        },
        {
          id: citizenIds[2],
          first_name: 'Amit',
          last_name: 'Patel',
          date_of_birth: '1988-11-08',
          address: '789 Koramangala, 4th Block',
          city: 'Bangalore',
          state: 'Karnataka',
          postal_code: '560034',
          country: 'India',
          report_count: 0,
          reputation_score: 0.0,
          created_at: now
        }
      ],
      officers: [
        {
          id: officerIds[0],
          badge_number: 'KAR001',
          first_name: 'Suresh',
          last_name: 'Reddy',
          department: 'Traffic Police',
          rank: 'Constable',
          current_location: 'POINT(77.5946 12.9716)', // Bangalore coordinates
          on_duty_status: true,
          shift_start: '08:00:00',
          shift_end: '20:00:00',
          created_at: now
        },
        {
          id: officerIds[1],
          badge_number: 'KAR002',
          first_name: 'Lakshmi',
          last_name: 'Nair',
          department: 'Law and Order',
          rank: 'Sub Inspector',
          current_location: 'POINT(77.6101 12.9698)',
          on_duty_status: true,
          shift_start: '06:00:00',
          shift_end: '18:00:00',
          created_at: now
        },
        {
          id: officerIds[2],
          badge_number: 'KAR003',
          first_name: 'Vikram',
          last_name: 'Singh',
          department: 'Law and Order',
          rank: 'Inspector',
          current_location: 'POINT(77.5833 12.9667)',
          on_duty_status: false,
          shift_start: '14:00:00',
          shift_end: '02:00:00',
          created_at: now
        }
      ],
      reports: [
        {
          id: '660e8400-e29b-41d4-a716-446655440001',
          citizen_id: citizenIds[0],
          title: 'Pothole on MG Road',
          description: 'Large pothole causing traffic issues and potential vehicle damage near the metro station.',
          category: 'infrastructure',
          location: 'POINT(77.5946 12.9716)',
          address: 'MG Road, near Bangalore Metro Station',
          landmark: 'Bangalore Metro Station',
          status: 'pending',
          severity: 'medium',
          priority_score: 6,
          created_at: now
        },
        {
          id: '660e8400-e29b-41d4-a716-446655440002',
          citizen_id: citizenIds[1],
          title: 'Street Light Not Working',
          description: 'Street light has been non-functional for 3 days, creating safety concerns for pedestrians.',
          category: 'safety',
          location: 'POINT(77.6101 12.9698)',
          address: 'Brigade Road, near Commercial Street junction',
          landmark: 'Commercial Street Junction',
          status: 'pending',
          severity: 'low',
          priority_score: 3,
          created_at: now
        },
        {
          id: '660e8400-e29b-41d4-a716-446655440003',
          citizen_id: citizenIds[0],
          title: 'Illegal Parking Blocking Traffic',
          description: 'Multiple vehicles parked illegally blocking the main road during peak hours.',
          category: 'traffic',
          location: 'POINT(77.5833 12.9667)',
          address: 'Residency Road, near Mayo Hall',
          landmark: 'Mayo Hall',
          status: 'in_progress',
          severity: 'high',
          priority_score: 8,
          assigned_officer_id: officerIds[0],
          created_at: now
        }
      ]
    };
  }

  async seed(): Promise<void> {
    try {
      logger.info('Starting database seeding...');

      const seedData = this.generateSeedData();

      // Hash passwords for all users
      for (const user of seedData.users) {
        user.password_hash = await this.hashPassword('password123');
      }

      await postgresDB.transaction(async (client) => {
        // Clear existing data (in reverse order of dependencies)
        await client.query('DELETE FROM report_status_history');
        await client.query('DELETE FROM officer_assignments');
        await client.query('DELETE FROM media_files');
        await client.query('DELETE FROM reports');
        await client.query('DELETE FROM notifications');
        await client.query('DELETE FROM mcp_communications');
        await client.query('DELETE FROM area_analysis_cache');
        await client.query('DELETE FROM predictive_data_cache');
        await client.query('DELETE FROM officers');
        await client.query('DELETE FROM citizens');
        await client.query('DELETE FROM users');

        logger.info('Cleared existing data');

        // Insert users
        for (const user of seedData.users) {
          await client.query(`
            INSERT INTO users (id, email, password_hash, phone, role, verification_status, is_active, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          `, [
            user.id, user.email, user.password_hash, user.phone,
            user.role, user.verification_status, user.is_active, user.created_at
          ]);
        }
        logger.info(`Inserted ${seedData.users.length} users`);

        // Insert citizens
        for (const citizen of seedData.citizens) {
          await client.query(`
            INSERT INTO citizens (id, first_name, last_name, date_of_birth, address, city, state, postal_code, country, report_count, reputation_score, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          `, [
            citizen.id, citizen.first_name, citizen.last_name, citizen.date_of_birth,
            citizen.address, citizen.city, citizen.state, citizen.postal_code,
            citizen.country, citizen.report_count, citizen.reputation_score, citizen.created_at
          ]);
        }
        logger.info(`Inserted ${seedData.citizens.length} citizens`);

        // Insert officers
        for (const officer of seedData.officers) {
          await client.query(`
            INSERT INTO officers (id, badge_number, first_name, last_name, department, rank, current_location, on_duty_status, shift_start, shift_end, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, ST_GeomFromText($7, 4326), $8, $9, $10, $11)
          `, [
            officer.id, officer.badge_number, officer.first_name, officer.last_name,
            officer.department, officer.rank, officer.current_location,
            officer.on_duty_status, officer.shift_start, officer.shift_end, officer.created_at
          ]);
        }
        logger.info(`Inserted ${seedData.officers.length} officers`);

        // Insert reports
        for (const report of seedData.reports) {
          await client.query(`
            INSERT INTO reports (id, citizen_id, title, description, category, location, address, landmark, status, severity, priority_score, assigned_officer_id, created_at)
            VALUES ($1, $2, $3, $4, $5, ST_GeomFromText($6, 4326), $7, $8, $9, $10, $11, $12, $13)
          `, [
            report.id, report.citizen_id, report.title, report.description,
            report.category, report.location, report.address, report.landmark,
            report.status, report.severity, report.priority_score,
            report.assigned_officer_id, report.created_at
          ]);
        }
        logger.info(`Inserted ${seedData.reports.length} reports`);

        // Insert some sample area analysis cache data
        await client.query(`
          INSERT INTO area_analysis_cache (bounds, analysis_data, mood_score, issue_count, expires_at)
          VALUES (
            ST_GeomFromText('POLYGON((77.58 12.96, 77.62 12.96, 77.62 12.98, 77.58 12.98, 77.58 12.96))', 4326),
            '{"trending_issues": ["traffic", "infrastructure"], "severity_distribution": {"low": 1, "medium": 1, "high": 1}}',
            -0.2,
            3,
            NOW() + INTERVAL '1 hour'
          )
        `);
        logger.info('Inserted sample area analysis cache data');

        // Insert sample notifications
        const notifications = [
          {
            user_id: seedData.officers[0].id,
            title: 'New High Priority Case Assigned',
            message: 'You have been assigned a high priority traffic case on Residency Road.',
            type: 'assignment',
            data: JSON.stringify({ report_id: seedData.reports[2].id })
          },
          {
            user_id: seedData.citizens[0].id,
            title: 'Report Status Updated',
            message: 'Your report about illegal parking has been assigned to an officer.',
            type: 'report_update',
            data: JSON.stringify({ report_id: seedData.reports[2].id, new_status: 'in_progress' })
          }
        ];

        for (const notification of notifications) {
          await client.query(`
            INSERT INTO notifications (user_id, title, message, type, data)
            VALUES ($1, $2, $3, $4, $5)
          `, [notification.user_id, notification.title, notification.message, notification.type, notification.data]);
        }
        logger.info(`Inserted ${notifications.length} notifications`);
      });

      logger.info('✅ Database seeding completed successfully');

      // Display seed data summary
      const summary = await this.getSeedSummary();
      logger.info('Seed Data Summary:', summary);

    } catch (error) {
      logger.error('❌ Database seeding failed:', error);
      throw error;
    }
  }

  private async getSeedSummary(): Promise<any> {
    const results = await Promise.all([
      postgresDB.query('SELECT COUNT(*) as count FROM users'),
      postgresDB.query('SELECT COUNT(*) as count FROM citizens'),
      postgresDB.query('SELECT COUNT(*) as count FROM officers'),
      postgresDB.query('SELECT COUNT(*) as count FROM reports'),
      postgresDB.query('SELECT COUNT(*) as count FROM notifications')
    ]);

    return {
      users: results[0].rows[0].count,
      citizens: results[1].rows[0].count,
      officers: results[2].rows[0].count,
      reports: results[3].rows[0].count,
      notifications: results[4].rows[0].count
    };
  }

  async clearDatabase(): Promise<void> {
    try {
      logger.info('Clearing database...');
      
      await postgresDB.transaction(async (client) => {
        // Clear all tables in reverse dependency order
        const tables = [
          'report_status_history',
          'officer_assignments',
          'media_files',
          'notifications',
          'mcp_communications',
          'area_analysis_cache',
          'predictive_data_cache',
          'reports',
          'officers',
          'citizens',
          'users'
        ];

        for (const table of tables) {
          await client.query(`DELETE FROM ${table}`);
        }
      });

      logger.info('✅ Database cleared successfully');
    } catch (error) {
      logger.error('❌ Failed to clear database:', error);
      throw error;
    }
  }
}

// Run seeder if this file is executed directly
if (require.main === module) {
  const seeder = new DatabaseSeeder();
  
  const command = process.argv[2];
  
  if (command === 'clear') {
    seeder.clearDatabase()
      .then(() => {
        logger.info('Database clearing completed');
        process.exit(0);
      })
      .catch((error) => {
        logger.error('Database clearing failed:', error);
        process.exit(1);
      });
  } else {
    seeder.seed()
      .then(() => {
        logger.info('Database seeding completed');
        process.exit(0);
      })
      .catch((error) => {
        logger.error('Database seeding failed:', error);
        process.exit(1);
      });
  }
}

export { DatabaseSeeder };